import { readFileSync, statSync } from "node:fs";
import { compareRecordedGrades } from "./noctis-strict-answer-grader.mjs";

try {
  if (process.argv.length !== 4) throw new Error("Usage: node scripts/compare-noctis-public-eval.mjs BASELINE.json CANDIDATE.json");
  const reports = process.argv.slice(2).map(file => {
    const stat = statSync(file);
    if (!stat.isFile() || stat.size > 10 * 1024 * 1024) throw new Error("Expected a local report file no larger than 10 MiB");
    return JSON.parse(readFileSync(file, "utf8"));
  });
  console.log(JSON.stringify(compareRecordedGrades(...reports), null, 2));
} catch (error) {
  // Do not print report contents or file paths from filesystem/JSON errors.
  console.error(error instanceof Error && error.message.startsWith("Usage:") ? error.message : "Comparison blocked: incompatible or invalid recorded evaluation evidence.");
  process.exitCode = 1;
}
