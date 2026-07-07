import { spawnSync } from "node:child_process";
import type { Provider } from "./agent.js";
import { log } from "./logger.js";

function checkBinary(command: string, args: string[], label: string): void {
  const result = spawnSync(command, args, { stdio: "ignore" });

  if (result.error) {
    throw new Error(`${label} is required but was not found in PATH`);
  }

  if (typeof result.status === "number" && result.status !== 0) {
    throw new Error(`${label} is installed but not usable`);
  }
}

export function runPreflight(opts: {
  provider: Provider;
  sandbox?: boolean;
}): void {
  if (opts.provider === "codex") {
    checkBinary("codex", ["--version"], "Codex CLI");
  } else {
    checkBinary("claude", ["--version"], "Claude Code CLI");
  }

  checkBinary("git", ["--version"], "git");

  if (opts.provider === "claude" && opts.sandbox) {
    checkBinary("docker", ["--version"], "Docker");
  }

  log.dim("Preflight checks passed.");
}
