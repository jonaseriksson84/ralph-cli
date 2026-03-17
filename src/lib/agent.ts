import { mkdtempSync } from "node:fs";
import { spawn, type ChildProcess, type SpawnOptions } from "node:child_process";
import { join } from "node:path";
import { tmpdir } from "node:os";

export type Provider = "claude" | "codex";

export interface AgentOptions {
  prompt: string;
  provider: Provider;
  sandbox?: boolean;
  model?: string;
  permissionMode?: string;
  maxBudget?: number;
}

export interface RunAgentHandle {
  child: ChildProcess;
  outputMode: "stream-json" | "last-message-file";
  lastMessagePath?: string;
}

function buildClaudeArgs(opts: AgentOptions, piped: boolean): string[] {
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

function buildCodexExecArgs(opts: AgentOptions, lastMessagePath: string): string[] {
  const args = ["exec"];

  if (opts.model) {
    args.push("--model", opts.model);
  }

  if (opts.sandbox) {
    args.push("--sandbox", "workspace-write");
  }

  args.push("--output-last-message", lastMessagePath);
  args.push(opts.prompt);
  return args;
}

function buildCodexInteractiveArgs(opts: AgentOptions): string[] {
  const args: string[] = [];

  if (opts.model) {
    args.push("--model", opts.model);
  }

  if (opts.sandbox) {
    args.push("--sandbox", "workspace-write");
  }

  args.push(opts.prompt);
  return args;
}

function buildCommand(
  opts: AgentOptions,
  mode: "run" | "interactive"
): { cmd: string; args: string[]; outputMode: RunAgentHandle["outputMode"]; lastMessagePath?: string } {
  if (opts.provider === "codex") {
    if (mode === "run") {
      const tempDir = mkdtempSync(join(tmpdir(), "ralph-codex-"));
      const lastMessagePath = join(tempDir, "last-message.txt");
      return {
        cmd: "codex",
        args: buildCodexExecArgs(opts, lastMessagePath),
        outputMode: "last-message-file",
        lastMessagePath,
      };
    }

    return {
      cmd: "codex",
      args: buildCodexInteractiveArgs(opts),
      outputMode: "last-message-file",
    };
  }

  const claudeArgs = buildClaudeArgs(opts, mode === "run");
  if (opts.sandbox) {
    return {
      cmd: "docker",
      args: ["sandbox", "run", "claude", ".", "--", ...claudeArgs],
      outputMode: "stream-json",
    };
  }

  return { cmd: "claude", args: claudeArgs, outputMode: "stream-json" };
}

export function runAgent(opts: AgentOptions): RunAgentHandle {
  const command = buildCommand(opts, "run");
  const spawnOpts: SpawnOptions = {
    stdio:
      command.outputMode === "stream-json"
        ? ["ignore", "pipe", "inherit"]
        : "inherit",
    env: { ...process.env },
  };

  return {
    child: spawn(command.cmd, command.args, spawnOpts),
    outputMode: command.outputMode,
    lastMessagePath: command.lastMessagePath,
  };
}

export function runAgentInteractive(opts: AgentOptions): ChildProcess {
  const command = buildCommand(opts, "interactive");
  return spawn(command.cmd, command.args, {
    stdio: "inherit",
    env: { ...process.env },
  });
}
