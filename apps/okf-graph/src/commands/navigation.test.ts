import { expect, it } from "@effect/vitest";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../index.ts", import.meta.url));
const note = (body = "") => "---\ntype: Note\n---\n\n" + body;

function navigate(files: Record<string, string>, ...flags: string[]) {
  const root = mkdtempSync(join(tmpdir(), "okf-navigation-"));
  try {
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(dirname(join(root, file)), { recursive: true });
      writeFileSync(join(root, file), content);
    }
    const result = spawnSync(
      "bun",
      [cli, "bundle", "navigation", root, ...flags],
      {
        encoding: "utf8",
        timeout: 4000,
      },
    );
    expect(result.stderr).toBe("");
    expect(result.status).toBe(0);
    return result.stdout;
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

it("prefers explicit listings, follows aliases and breaks route ties in authored order", () => {
  const files = {
    "index.md": "[Notes](notes/) [Again](notes/index.md) [Z](z.md) [A](a.md)",
    "notes/index.md":
      "[Back](../index.md) [Nested](nested.md) [Repeat](../a.md)",
    "z.md": note("[Also listed](notes/nested.md) [Next](next.md)"),
    "a.md": note("[Next](next.md)"),
    "notes/nested.md": note("[End](../end.md)"),
    "next.md": note("[End](end.md) [Cycle](z.md)"),
    "end.md": note("[Last](last.md)"),
    "last.md": note(),
  };
  expect(JSON.parse(navigate(files, "--json"))).toEqual({
    status: "available",
    total: 6,
    counts: { direct: 2, indexed: 1, linked: 3, unreachable: 0 },
    concepts: [
      { id: "a", access: "direct", route: ["index.md", "a.md"] },
      {
        id: "end",
        access: "linked",
        route: ["index.md", "notes/index.md", "notes/nested.md", "end.md"],
      },
      {
        id: "last",
        access: "linked",
        route: [
          "index.md",
          "notes/index.md",
          "notes/nested.md",
          "end.md",
          "last.md",
        ],
      },
      { id: "next", access: "linked", route: ["index.md", "z.md", "next.md"] },
      {
        id: "notes/nested",
        access: "indexed",
        route: ["index.md", "notes/index.md", "notes/nested.md"],
      },
      { id: "z", access: "direct", route: ["index.md", "z.md"] },
    ],
  });
});

it("ignores disconnected cycles, logs, citations, unlisted indexes and missing targets", () => {
  const files = {
    "index.md":
      "[Read](read.md) [Missing](missing.md) [Web](https://example.com)",
    "read.md":
      "---\ntype: Note\nsources: [{ resource: cited.md }]\n---\n\n[Index](other/index.md)",
    "cited.md": note(),
    "log.md": "[Logged](logged.md)",
    "logged.md": note(),
    "other/index.md": "[Hidden](hidden.md)",
    "other/hidden.md": note(),
    "y.md": note("[Z](z.md)"),
    "z.md": note("[Y](y.md)"),
  };
  const report = JSON.parse(navigate(files, "--json"));
  expect(report.counts).toEqual({
    direct: 1,
    indexed: 0,
    linked: 0,
    unreachable: 5,
  });
  expect(
    report.concepts.filter(
      ({ route }: { route: string[] | null }) => route === null,
    ),
  ).toEqual(
    ["cited", "logged", "other/hidden", "y", "z"].map((id) => ({
      id,
      access: "unreachable",
      route: null,
    })),
  );
  const pretty = navigate(files);
  expect(pretty).toContain("Reachable from index.md: 1/6");
  expect(pretty).toContain("read [direct] index.md → read.md");
  expect(pretty).toContain("cited [unreachable]");
});

it("distinguishes an optional missing root from an empty root", () => {
  const files = {
    "notes/index.md": "[Read](read.md)",
    "notes/read.md": note(),
  };
  expect(JSON.parse(navigate(files, "--json"))).toEqual({
    status: "no-root",
    total: 1,
  });
  expect(JSON.parse(navigate({ ...files, "index.md": "" }, "--json"))).toEqual({
    status: "available",
    total: 1,
    counts: { direct: 0, indexed: 0, linked: 0, unreachable: 1 },
    concepts: [{ id: "notes/read", access: "unreachable", route: null }],
  });
});

it("traces encoded directory and body links without decoding literal percent names twice", () => {
  const files = {
    "index.md": "[Desk](front%20desk/)",
    "front desk/index.md": "[Policy](shipping%20terms.md)",
    "front desk/shipping terms.md": note("[Example](../fee%2520table.md#base)"),
    "fee%20table.md": note(),
    "fee table.md": note(),
  };
  const report = JSON.parse(navigate(files, "--json"));
  expect(report.concepts).toContainEqual({
    id: "fee%20table",
    access: "linked",
    route: [
      "index.md",
      "front desk/index.md",
      "front desk/shipping terms.md",
      "fee%20table.md",
    ],
  });
  expect(report.concepts).toContainEqual({
    id: "fee table",
    access: "unreachable",
    route: null,
  });
});
