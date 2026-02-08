import { spawn, type SpawnOptions, type ChildProcess } from "node:child_process";

export interface ClaudeOptions {
  prompt: string;
  sandbox?: boolean;
  model?: string;
  permissionMode?: string;
  maxBudget?: number;
}

function buildArgs(opts: ClaudeOptions, piped: boolean): string[] {
  const args: string[] = [];

  if (piped) {
    args.push("--print", "--output-format", "stream-json");
  }

  if (opts.permissionMode) {
    args.push("--permission-mode", opts.permissionMode);
  }

  if (opts.model) {
    args.push("--model", opts.model);
  }

  if (opts.maxBudget) {
    args.push("--max-budget", String(opts.maxBudget));
  }

  args.push("--verbose");
  args.push(opts.prompt);

  return args;
}

function buildCommand(
  opts: ClaudeOptions,
  piped: boolean
): { cmd: string; args: string[] } {
  const claudeArgs = buildArgs(opts, piped);

  if (opts.sandbox) {
    return {
      cmd: "docker",
      args: ["sandbox", "run", "claude", ".", "--", ...claudeArgs],
    };
  }

  return { cmd: "claude", args: claudeArgs };
}

/** Spawn Claude with piped stdout for programmatic stream parsing (run mode). */
export function runClaude(opts: ClaudeOptions): ChildProcess {
  const { cmd, args } = buildCommand(opts, true);

  const spawnOpts: SpawnOptions = {
    stdio: ["ignore", "pipe", "inherit"],
    env: { ...process.env },
  };

  return spawn(cmd, args, spawnOpts);
}

/** Spawn Claude with inherited stdio for interactive session (once mode). */
export function runClaudeInteractive(opts: ClaudeOptions): ChildProcess {
  const { cmd, args } = buildCommand(opts, false);

  const spawnOpts: SpawnOptions = {
    stdio: "inherit",
    env: { ...process.env },
  };

  return spawn(cmd, args, spawnOpts);
}
