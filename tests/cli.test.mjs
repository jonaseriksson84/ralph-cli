import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, access } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const repoRoot = resolve(import.meta.dirname, "..");
const cliPath = join(repoRoot, "dist", "cli.mjs");

function runCli(args, cwd) {
  return spawnSync(process.execPath, [cliPath, ...args], {
    cwd,
    encoding: "utf-8",
  });
}

async function makeTempDir() {
  return mkdtemp(join(tmpdir(), "ralph-cli-test-"));
}

test("init scaffolds project files", async () => {
  const cwd = await makeTempDir();
  const result = runCli(["init", "--name", "Example App"], cwd);

  assert.equal(result.status, 0, result.stderr);
  await access(join(cwd, "prd.json"));
  await access(join(cwd, "progress.txt"));
  await access(join(cwd, "CLAUDE.md"));

  const progress = await readFile(join(cwd, "progress.txt"), "utf-8");
  assert.match(progress, /Example App/);
});

test("status prints progress for a valid PRD", async () => {
  const cwd = await makeTempDir();
  await writeFile(
    join(cwd, "prd.json"),
    JSON.stringify(
      {
        projectName: "Demo",
        requirements: [
          {
            id: "TASK-001",
            category: "Feature",
            priority: "high",
            description: "Ship it",
            details: "Implement the feature",
            stepsToVerify: ["Check output"],
            acceptanceCriteria: ["Feature works"],
            passes: true,
          },
        ],
      },
      null,
      2
    )
  );

  const result = runCli(["status"], cwd);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Demo/);
  assert.match(result.stdout, /1\/1/);
});

test("status fails on malformed PRD schema", async () => {
  const cwd = await makeTempDir();
  await writeFile(
    join(cwd, "prd.json"),
    JSON.stringify({ projectName: "Broken", requirements: "nope" })
  );

  const result = runCli(["status"], cwd);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /missing requirements|must contain/i);
});

test("run rejects invalid iteration counts before invoking Claude", async () => {
  const cwd = await makeTempDir();
  await writeFile(
    join(cwd, "prd.json"),
    JSON.stringify(
      {
        projectName: "Demo",
        requirements: [
          {
            id: "TASK-001",
            category: "Feature",
            priority: "high",
            description: "Ship it",
            details: "Implement the feature",
            stepsToVerify: ["Check output"],
            acceptanceCriteria: ["Feature works"],
            passes: false,
          },
        ],
      },
      null,
      2
    )
  );
  await writeFile(join(cwd, "progress.txt"), "# Demo\n");

  const result = runCli(["run", "0"], cwd);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /positive integer/i);
});

test("run rejects invalid max budget before invoking Claude", async () => {
  const cwd = await makeTempDir();
  await writeFile(
    join(cwd, "prd.json"),
    JSON.stringify(
      {
        projectName: "Demo",
        requirements: [
          {
            id: "TASK-001",
            category: "Feature",
            priority: "high",
            description: "Ship it",
            details: "Implement the feature",
            stepsToVerify: ["Check output"],
            acceptanceCriteria: ["Feature works"],
            passes: false,
          },
        ],
      },
      null,
      2
    )
  );
  await writeFile(join(cwd, "progress.txt"), "# Demo\n");

  const result = runCli(["run", "1", "--max-budget", "abc"], cwd);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /positive number/i);
});

test("run help includes provider flag", async () => {
  const cwd = await makeTempDir();
  const result = runCli(["run", "--help"], cwd);

  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /--provider <provider>/);
  assert.match(result.stdout, /claude or codex/i);
});
