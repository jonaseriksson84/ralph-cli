import { runAgentInteractive, type Provider } from "../lib/agent.js";
import { loadConfig, mergeConfig } from "../lib/config.js";
import { log } from "../lib/logger.js";
import { buildOncePrompt } from "../lib/prompts.js";
import { runPreflight } from "../lib/preflight.js";
import {
  ensureReadableFile,
  exitWithValidationError,
  parseMaxBudget,
  validateProvider,
  validatePermissionMode,
} from "../lib/validate.js";

export interface OnceOptions {
  provider?: Provider;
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

    const provider = validateProvider(merged.provider as string | undefined);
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
    runPreflight({ provider, sandbox });

    if (provider === "codex" && permissionMode !== "acceptEdits") {
      log.warn("Codex provider ignores --permission-mode in this version of Ralph.");
    }

    if (provider === "codex" && maxBudget !== undefined) {
      log.warn("Codex provider ignores --max-budget in this version of Ralph.");
    }

    log.banner(`Ralph — single task mode (${provider})`);

    const prompt = buildOncePrompt(prdPath, progressPath);
    const child = runAgentInteractive({
      prompt,
      provider,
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
