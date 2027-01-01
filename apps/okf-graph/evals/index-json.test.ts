import { expect, it } from "@effect/vitest";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const prototype = fileURLToPath(new URL("./index-json.ts", import.meta.url));

function readIndex(path: string) {
  const result = spawnSync("bun", [prototype, path], {
    encoding: "utf8",
  });
  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  return result.stdout;
}

it("sorts index paths and preserves authored links without leaking bodies", () => {
  const root = mkdtempSync(join(tmpdir(), "okf-index-"));
  try {
    mkdirSync(join(root, "guides"));
    writeFileSync(
      join(root, "index.md"),
      [
        "---",
        'okf_version: "0.2"',
        "---",
        "# Welcome",
        "Private prose",
        "[Zulu](guides/) [Alpha](missing.md) [Again](guides/index.md)",
      ].join("\n"),
    );
    writeFileSync(join(root, "guides/index.md"), "No entries yet.");
    writeFileSync(join(root, "other.md"), "---\ntype: Note\n---\nUnlisted");

    expect(JSON.parse(readIndex(root))).toEqual({
      indexes: [
        { path: "guides/index.md", entries: [] },
        {
          path: "index.md",
          version: "0.2",
          entries: [
            {
              label: "Zulu",
              href: "guides/",
              kind: "index",
              target: "guides/index.md",
            },
            {
              label: "Alpha",
              href: "missing.md",
              kind: "broken",
              target: "missing",
            },
            {
              label: "Again",
              href: "guides/index.md",
              kind: "index",
              target: "guides/index.md",
            },
          ],
        },
      ],
    });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

it("returns an empty inventory when there are no indexes", () => {
  const root = mkdtempSync(join(tmpdir(), "okf-no-index-"));
  try {
    writeFileSync(join(root, "note.md"), "---\ntype: Note\n---\n");
    expect(JSON.parse(readIndex(root))).toEqual({ indexes: [] });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
