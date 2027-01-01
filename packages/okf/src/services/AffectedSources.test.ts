import { NodeServices } from "@effect/platform-node";
import { expect, it } from "@effect/vitest";
import { findAffectedSources, MarkdownService } from "@repo/okf";
import { Effect, FileSystem, Layer } from "effect";

const services = Layer.merge(NodeServices.layer, MarkdownService.layer);
const fixture = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "okf-affected-" });
  yield* fs.makeDirectory(root + "/bundle/team", { recursive: true });
  const write = (name: string, text: string) =>
    fs.writeFileString(root + "/" + name, text);
  yield* write("dispatch.py", "pass");
  return { fs, root, write };
});

const note = (sources: string) =>
  "---\ntype: Note\ntags: dispatch, policies\nsources: " + sources + "\n---\n";

it.effect(
  "finds each authored citation, including a deleted rename source, in stable order",
  () =>
    Effect.gen(function* () {
      const { root, write } = yield* fixture;
      yield* write(
        "bundle/team/b.md",
        note(
          '[{resource: "../../dispatch.py#L4", id: code}, {resource: ../../dispatch.py}]',
        ),
      );
      yield* write(
        "bundle/a.md",
        note("[{resource: ../dispatch.py}, {resource: ../old.py}]"),
      );
      yield* write("other.py", "unrelated");
      yield* write("bundle/index.md", note("[{resource: ../dispatch.py}]"));
      yield* write(
        "bundle/team/log.md",
        note("[{resource: ../../dispatch.py}]"),
      );
      yield* write(
        "bundle/policy.md",
        "---\ntype: Decision\nresource: ../dispatch.py\n---\n[Implementation](../dispatch.py)",
      );
      const report = yield* findAffectedSources(root, "bundle", [
        "old.py",
        "./dispatch.py",
        "other.py",
      ]);
      expect(report.files).toEqual([
        {
          input: "old.py",
          path: "old.py",
          status: "missing",
          citations: [{ concept: "a", index: 1, resource: "../old.py" }],
        },
        {
          input: "./dispatch.py",
          path: "dispatch.py",
          status: "present",
          citations: [
            { concept: "a", index: 0, resource: "../dispatch.py" },
            {
              concept: "team/b",
              index: 0,
              resource: "../../dispatch.py#L4",
              sourceId: "code",
            },
            { concept: "team/b", index: 1, resource: "../../dispatch.py" },
          ],
        },
        {
          input: "other.py",
          path: "other.py",
          status: "present",
          citations: [],
        },
      ]);
      expect(report.gaps).toMatchObject([
        { file: "a.md", index: 1, status: "missing", resource: "../old.py" },
      ]);
    }).pipe(Effect.provide(services)),
);

it.effect(
  "reports gaps independently of matches and skips symlink files and directories",
  () =>
    Effect.gen(function* () {
      const { fs, root, write } = yield* fixture;
      yield* write(
        "bundle/a.md",
        note(
          "[{}, {resource: ../dispatch.py}, {resource: https://example.com/code}, {resource: ../../outside}, {resource: ../escape/script}]",
        ),
      );
      yield* write("bundle/b.md", note("not-an-array"));
      yield* write("bundle/c.md", "---\ntype: [\n---\n");
      yield* fs.symlink("..", root + "/escape");
      yield* fs.symlink("a.md", root + "/bundle/d.md");
      yield* fs.symlink("..", root + "/bundle/loop");
      const { files, gaps } = yield* findAffectedSources(root, "bundle", [
        "dispatch.py",
        "escape/script",
        "../outside",
        "https://example.com/code",
      ]);
      expect(files.map((f) => f.status)).toEqual([
        "present",
        "out-of-scope",
        "out-of-scope",
        "unexamined",
      ]);
      expect(files.flatMap((f) => f.citations)).toEqual([
        { concept: "a", index: 1, resource: "../dispatch.py" },
      ]);
      expect(gaps.map((g) => [g.file, g.index, g.status])).toEqual([
        ["d.md", undefined, "out-of-scope"],
        ["loop", undefined, "out-of-scope"],
        ["a.md", 0, "unexamined"],
        ["a.md", 2, "unexamined"],
        ["a.md", 3, "out-of-scope"],
        ["a.md", 4, "out-of-scope"],
        ["b.md", undefined, "unexamined"],
        ["c.md", undefined, "unexamined"],
      ]);
    }).pipe(Effect.provide(services)),
);

it.effect(
  "matches authored URI paths even when optional citation metadata is invalid",
  () =>
    Effect.gen(function* () {
      const { root, write } = yield* fixture;
      yield* write("run book.md", "guide");
      yield* write("bundle/policy.md", note("[]"));
      yield* write(
        "bundle/team/note.md",
        note(
          '[{resource: "/policy.md#review"}, {resource: "../../run%20book.md#L2", id: guide, last_modified: 2026-08-01}, {resource: ../../dispatch.py, id: 5}]',
        ),
      );
      const { files, gaps } = yield* findAffectedSources(root, "bundle", [
        "bundle/policy.md",
        "run book.md",
        "dispatch.py",
      ]);
      expect(files.map((f) => f.citations)).toEqual([
        [{ concept: "team/note", index: 0, resource: "/policy.md#review" }],
        [
          {
            concept: "team/note",
            index: 1,
            resource: "../../run%20book.md#L2",
            sourceId: "guide",
          },
        ],
        [{ concept: "team/note", index: 2, resource: "../../dispatch.py" }],
      ]);
      expect(gaps).toMatchObject([
        {
          file: "team/note.md",
          index: 1,
          status: "unexamined",
          reason: "Invalid optional source metadata",
        },
        {
          file: "team/note.md",
          index: 2,
          status: "unexamined",
          reason: "Invalid optional source metadata",
        },
      ]);
    }).pipe(Effect.provide(services)),
);
