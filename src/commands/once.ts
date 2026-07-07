import { runClaudeInteractive } from "../lib/claude.js";
import { loadConfig, mergeConfig } from "../lib/config.js";
import { log } from "../lib/logger.js";
import { buildOncePrompt } from "../lib/prompts.js";
import { runPreflight } from "../lib/preflight.js";
import {
  ensureReadableFile,
  exitWithValidationError,
  parseMaxBudget,
  validatePermissionMode,
} from "../lib/validate.js";

export interface OnceOptions {
  sandbox?: boolean;
  model?: string;
  prd?: string;
  progress?: string;
  permissionMode?: string;
  maxBudget?: number;
}

export async function onceCommand(flags: OnceOptions): Promise<void> {
  try {
    const config = await loadConfig();
    const merged = mergeConfig(config, flags as Record<string, unknown>);

    const prdPath = (merged.prd as string) ?? "prd.json";
    const progressPath = (merged.progress as string) ?? "progress.txt";
    const permissionMode =
      validatePermissionMode((merged.permissionMode as string) ?? "acceptEdits") ??
      "acceptEdits";
    const sandbox = (merged.sandbox as boolean) ?? false;
    const model = merged.model as string | undefined;
    const maxBudget = parseMaxBudget(merged.maxBudget as number | undefined);

    await ensureReadableFile(prdPath, "PRD file");
    await ensureReadableFile(progressPath, "Progress file");
    runPreflight({ sandbox });

    log.banner("Ralph — single task mode");

    const prompt = buildOncePrompt(prdPath, progressPath);
    const child = runClaudeInteractive({
      prompt,
      sandbox,
      model,
      permissionMode,
      maxBudget,
    });

    const exitCode = await new Promise<number>((resolve) => {
      child.on("close", (code) => resolve(code ?? 1));
      child.on("error", () => resolve(1));
    });

    if (exitCode !== 0) {
      log.error(`Claude exited with code ${exitCode}`);
      process.exit(exitCode);
    }

    log.success("Task complete.");
  } catch (error) {
    exitWithValidationError(error);
  }
}
