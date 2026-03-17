import { Command } from "commander";
import { initCommand } from "./commands/init.js";
import { runCommand } from "./commands/run.js";
import { onceCommand } from "./commands/once.js";
import { statusCommand } from "./commands/status.js";

const program = new Command();

program
  .name("ralph")
  .description(
    "Automated Claude Code workflow runner — work through PRD tasks hands-free"
  )
  .version("1.0.0");

program
  .command("init")
  .description("Scaffold prd.json, progress.txt, and CLAUDE.md in current directory")
  .option("--name <name>", "Project name", "My Project")
  .action((opts) => initCommand(opts));

function addCommonFlags(cmd: Command): Command {
  return cmd
    .option("--provider <provider>", "Agent provider (claude or codex)")
    .option("--sandbox", "Run via docker sandbox")
    .option("--model <model>", "Claude model (e.g. opus, sonnet)")
    .option("--prd <path>", "PRD file path", "prd.json")
    .option("--progress <path>", "Progress file path", "progress.txt")
    .option("--permission-mode <mode>", "Permission mode")
    .option("--max-budget <usd>", "Max budget per iteration (USD)", parseFloat);
}

addCommonFlags(
  program
    .command("run")
    .description("Run automated loop for N iterations (default: 10)")
    .argument("[iterations]", "Number of iterations", "10")
).action((iterations, opts) => runCommand(parseInt(iterations, 10), opts));

addCommonFlags(
  program
    .command("once")
    .description("Run Claude interactively for a single task")
).action((opts) => onceCommand(opts));

program
  .command("status")
  .description("Show PRD completion progress")
  .option("--prd <path>", "PRD file path", "prd.json")
  .action((opts) => statusCommand(opts));

program.parse();
