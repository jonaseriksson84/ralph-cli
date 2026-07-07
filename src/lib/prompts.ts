export function buildRunPrompt(prdPath: string, progressPath: string): string {
  return [
    `@${prdPath} @${progressPath}`,
    "1. Decide which task to work on next.",
    "This should be the one YOU decide has the highest priority,",
    "- not necessarily the first in the list.",
    "2. Check any feedback loops, such as types and tests.",
    `3. Append your progress to ${progressPath}, update ${prdPath} to passes: true if done.`,
    "4. Make a git commit of that feature.",
    "ONLY WORK ON A SINGLE FEATURE.",
    "If, while implementing the feature, you notice that all work",
    "is complete, output <promise>COMPLETE</promise>.",
  ].join(" ");
}

export function buildOncePrompt(
  prdPath: string,
  progressPath: string
): string {
  return [
    `@${prdPath} @${progressPath}`,
    "1. Read the PRD and progress file.",
    "2. Find the next incomplete task and implement it.",
    "3. Commit your changes.",
    `4. Update ${progressPath} with what you did and keep ${prdPath} current.`,
    "ONLY DO ONE TASK AT A TIME.",
  ].join(" ");
}
