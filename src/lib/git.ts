import { spawnSync } from "node:child_process";

function runGit(args: string[]): string | null {
  const result = spawnSync("git", args, {
    encoding: "utf-8",
    stdio: ["ignore", "pipe", "ignore"],
  });

  if (result.error || result.status !== 0) {
    return null;
  }

  return result.stdout.trim();
}

export function getHeadCommit(): string | null {
  return runGit(["rev-parse", "HEAD"]);
}
