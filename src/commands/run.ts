import { createInterface } from "node:readline";
import { runClaude } from "../lib/claude.js";
import { loadConfig, mergeConfig } from "../lib/config.js";
import { log } from "../lib/logger.js";
import { buildRunPrompt } from "../lib/prompts.js";
import {
  parseStreamLine,
  extractAssistantText,
  extractResult,
  isComplete,
} from "../lib/stream-parser.js";

export interface RunOptions {
  sandbox?: boolean;
  model?: string;
  prd?: string;
  progress?: string;
  permissionMode?: string;
  maxBudget?: number;
}

function waitForExit(child: ReturnType<typeof runClaude>): Promise<number> {
  return new Promise((resolve) => {
    child.on("close", (code) => resolve(code ?? 1));
    child.on("error", () => resolve(1));
  });
}

export async function runCommand(
  iterations: number,
  flags: RunOptions
): Promise<void> {
  const config = await loadConfig();
  const merged = mergeConfig(config, flags as Record<string, unknown>);

  const prdPath = (merged.prd as string) ?? "prd.json";
  const progressPath = (merged.progress as string) ?? "progress.txt";
  const permissionMode =
    (merged.permissionMode as string) ?? "bypassPermissions";
  const sandbox = (merged.sandbox as boolean) ?? false;
  const model = merged.model as string | undefined;
  const maxBudget = merged.maxBudget as number | undefined;

  for (let i = 1; i <= iterations; i++) {
    log.banner(`Ralph iteration ${i}/${iterations}`);

    const prompt = buildRunPrompt(prdPath, progressPath);
    const child = runClaude({
      prompt,
      sandbox,
      model,
      permissionMode,
      maxBudget,
    });

    let resultText = "";

    if (child.stdout) {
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
      log.error(`Claude exited with code ${exitCode}`);
    }

    if (isComplete(resultText)) {
      log.success(`PRD complete after ${i} iteration(s).`);
      return;
    }
  }

  log.info(`Finished ${iterations} iteration(s).`);
}
