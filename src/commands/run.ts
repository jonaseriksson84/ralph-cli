import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import { runAgent, type Provider } from "../lib/agent.js";
import { loadConfig, mergeConfig } from "../lib/config.js";
import { getHeadCommit } from "../lib/git.js";
import { log } from "../lib/logger.js";
import { buildRunPrompt } from "../lib/prompts.js";
import { runPreflight } from "../lib/preflight.js";
import {
  parseStreamLine,
  extractAssistantText,
  extractResult,
  isComplete,
} from "../lib/stream-parser.js";
import {
  ensureReadableFile,
  exitWithValidationError,
  loadPrd,
  parseIterations,
  parseMaxBudget,
  validateProvider,
  validatePermissionMode,
} from "../lib/validate.js";

export interface RunOptions {
  provider?: Provider;
  sandbox?: boolean;
  model?: string;
  prd?: string;
  progress?: string;
  permissionMode?: string;
  maxBudget?: number;
}

function waitForExit(child: ReturnType<typeof runAgent>["child"]): Promise<number> {
  return new Promise((resolve) => {
    child.on("close", (code) => resolve(code ?? 1));
    child.on("error", () => resolve(1));
  });
}

async function readProgress(progressPath: string): Promise<string> {
  const absolutePath = resolve(process.cwd(), progressPath);
  return readFile(absolutePath, "utf-8");
}

function countCompleted(prd: Awaited<ReturnType<typeof loadPrd>>): number {
  return prd.requirements.filter((requirement) => requirement.passes).length;
}

function allComplete(prd: Awaited<ReturnType<typeof loadPrd>>): boolean {
  return prd.requirements.length > 0 && countCompleted(prd) === prd.requirements.length;
}

export async function runCommand(
  iterations: number,
  flags: RunOptions
): Promise<void> {
  try {
    const config = await loadConfig();
    const merged = mergeConfig(config, flags as Record<string, unknown>);

    const parsedIterations = parseIterations(iterations);
    const provider = validateProvider(merged.provider as string | undefined);
    const prdPath = (merged.prd as string) ?? "prd.json";
    const progressPath = (merged.progress as string) ?? "progress.txt";
    const permissionMode =
      validatePermissionMode((merged.permissionMode as string) ?? "bypassPermissions") ??
      "bypassPermissions";
    const sandbox = (merged.sandbox as boolean) ?? false;
    const model = merged.model as string | undefined;
    const maxBudget = parseMaxBudget(merged.maxBudget as number | undefined);

    await ensureReadableFile(prdPath, "PRD file");
    await ensureReadableFile(progressPath, "Progress file");
    runPreflight({ provider, sandbox });

    const initialPrd = await loadPrd(prdPath);
    if (allComplete(initialPrd)) {
      log.success("PRD is already complete.");
      return;
    }

    for (let i = 1; i <= parsedIterations; i++) {
      log.banner(`Ralph iteration ${i}/${parsedIterations}`);

      const beforePrd = await loadPrd(prdPath);
      const beforeCompleted = countCompleted(beforePrd);
      const beforeProgress = await readProgress(progressPath);
      const beforeHead = getHeadCommit();

      const prompt = buildRunPrompt(prdPath, progressPath);
      const handle = runAgent({
        prompt,
        provider,
        sandbox,
        model,
        permissionMode,
        maxBudget,
      });
      const child = handle.child;

      let resultText = "";

      if (handle.outputMode === "stream-json" && child.stdout) {
        const rl = createInterface({ input: child.stdout });

        for await (const line of rl) {
          const event = parseStreamLine(line);
          if (!event) continue;

          const text = extractAssistantText(event);
          if (text) {
            process.stdout.write(text);
          }

          const result = extractResult(event);
          if (result) {
            resultText = result;
          }
        }
      }

      const exitCode = await waitForExit(child);
      if (exitCode !== 0) {
        throw new Error(`Claude exited with code ${exitCode}`);
      }

      if (handle.lastMessagePath) {
        try {
          resultText = await readFile(handle.lastMessagePath, "utf-8");
        } catch {
          resultText = "";
        }
      }

      const afterPrd = await loadPrd(prdPath);
      const afterCompleted = countCompleted(afterPrd);
      const afterProgress = await readProgress(progressPath);
      const afterHead = getHeadCommit();

      if (afterCompleted < beforeCompleted) {
        throw new Error("PRD completion count regressed after Claude run");
      }

      const progressChanged = afterProgress !== beforeProgress;
      const commitChanged = beforeHead !== afterHead;
      const prdChanged = afterCompleted !== beforeCompleted;
      const completeSignal = isComplete(resultText);

      log.dim(
        `Iteration ${i} (${provider}): completed ${beforeCompleted}/${beforePrd.requirements.length} -> ${afterCompleted}/${afterPrd.requirements.length}, progress ${
          progressChanged ? "updated" : "unchanged"
        }, commit ${commitChanged ? "created" : "unchanged"}`
      );

      if (allComplete(afterPrd) || completeSignal) {
        log.success(`PRD complete after ${i} iteration(s).`);
        return;
      }

      if (!progressChanged && !commitChanged && !prdChanged) {
        throw new Error(
          "Claude run made no observable progress: PRD, progress log, and git HEAD are unchanged"
        );
      }
    }

    log.info(`Finished ${parsedIterations} iteration(s).`);
  } catch (error) {
    exitWithValidationError(error);
  }
}
