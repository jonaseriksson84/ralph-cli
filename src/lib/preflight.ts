import { spawnSync } from "node:child_process";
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

export function runPreflight(opts: { sandbox?: boolean }): void {
  checkBinary("claude", ["--version"], "Claude Code CLI");
  checkBinary("git", ["--version"], "git");

  if (opts.sandbox) {
    checkBinary("docker", ["--version"], "Docker");
  }

  log.dim("Preflight checks passed.");
}
