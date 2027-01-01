import { expect, it } from "@effect/vitest";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../index.ts", import.meta.url));
const root = fileURLToPath(
  new URL("../../evals/dream-fixture/", import.meta.url),
);
const run = (...args: string[]) =>
  spawnSync("bun", [cli, "sources", "affected", ...args], { encoding: "utf8" });

it("reports direct citations without treating a governing decision as a code citation", () => {
  const flags = [
    "bundle",
    "--root",
    root,
    "--files",
    "dispatch.py",
    "--files",
    "decision-record.md",
  ];
  const result = run(...flags, "--json");
  expect(result.status).toBe(0);
  expect(result.stderr).toBe("");
  expect(JSON.parse(result.stdout)).toEqual({
    files: [
      {
        input: "dispatch.py",
        path: "dispatch.py",
        status: "present",
        citations: [
          { concept: "monday", index: 1, resource: "../dispatch.py" },
        ],
      },
      {
        input: "decision-record.md",
        path: "decision-record.md",
        status: "present",
        citations: [
          {
            concept: "retry-budget",
            index: 0,
            resource: "../decision-record.md",
          },
        ],
      },
    ],
    gaps: [],
  });
  const pretty = run(...flags);
  expect(pretty.status).toBe(0);
  expect(pretty.stdout).toContain("monday.md sources[1] ../dispatch.py");
});

it("requires a repository and changed paths and rejects an escaping bundle", () => {
  expect(run("bundle", "--files", "dispatch.py").status).not.toBe(0);
  expect(run("bundle", "--root", root).status).not.toBe(0);
  const invalid = run(
    "../",
    "--root",
    root,
    "--files",
    "dispatch.py",
    "--json",
  );
  expect(invalid.status).toBe(1);
  expect(invalid.stderr).toBe("");
  expect(JSON.parse(invalid.stdout)).toMatchObject({
    error: "SourceScopeError",
    input: "../",
  });
});
