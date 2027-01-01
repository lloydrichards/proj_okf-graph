import { NodeServices } from "@effect/platform-node";
import { expect, it } from "@effect/vitest";
import { openSourceScope } from "@repo/okf";
import { Effect, FileSystem } from "effect";

const fixture = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const root = yield* fs.makeTempDirectoryScoped({ prefix: "okf-sources-" });
  yield* fs.makeDirectory(root + "/docs/bundle/team", { recursive: true });
  yield* fs.writeFileString(root + "/docs/dispatch.py", "pass");
  yield* fs.writeFileString(root + "/dispatch.py", "pass");
  return { root, fs };
});

it.effect(
  "resolves from the concept directory and preserves literal changed filenames",
  () =>
    Effect.gen(function* () {
      const { root } = yield* fixture;
      const scope = yield* openSourceScope(root, "docs/bundle");
      expect(
        yield* scope.resolveCitation(
          "team/note.md",
          "../../dispatch.py?rev=1#L2",
        ),
      ).toEqual({ status: "present", path: "docs/dispatch.py" });
      expect(yield* scope.resolveFile("./dispatch.py")).toEqual({
        status: "present",
        path: "dispatch.py",
      });
      expect(yield* scope.resolveFile("dispatch.py#L2")).toEqual({
        status: "missing",
        path: "dispatch.py#L2",
      });
      expect(
        yield* scope.resolveCitation("note.md", "../../old/removed.ts"),
      ).toEqual({ status: "missing", path: "old/removed.ts" });
    }).pipe(Effect.provide(NodeServices.layer)),
);

it.effect(
  "distinguishes outside, unsupported and missing paths without following symlinks",
  () =>
    Effect.gen(function* () {
      const { root, fs } = yield* fixture;
      yield* fs.symlink("..", root + "/escape");
      yield* fs.symlink("absent", root + "/dangling");
      const scope = yield* openSourceScope(root, "docs/bundle");
      for (const resource of [
        "../../../other",
        "/../dispatch.py",
        "/%2E%2E/dispatch.py",
        "../../escape/file",
        "../../escape/../dispatch.py",
        "../../dangling",
        "%2e%2e/%2e%2e/%2e%2e/private",
        "..\\outside",
      ]) {
        expect((yield* scope.resolveCitation("note.md", resource)).status).toBe(
          "out-of-scope",
        );
      }
      for (const resource of [
        "https://example.com/x",
        "//example.com/x",
        "file:///tmp/x",
        "#only",
        "bad%zz",
        "a%2Fb",
        "%5cother",
        "a%00",
        "../dispatch.py/x",
        "../",
      ]) {
        expect((yield* scope.resolveCitation("note.md", resource)).status).toBe(
          "unexamined",
        );
      }
      expect((yield* scope.resolveFile("../other")).status).toBe(
        "out-of-scope",
      );
      expect((yield* scope.resolveFile("escape/missing")).status).toBe(
        "out-of-scope",
      );
    }).pipe(Effect.provide(NodeServices.layer)),
);

it.effect(
  "rejects invalid repository or bundle roots before a bundle load",
  () =>
    Effect.gen(function* () {
      const { root, fs } = yield* fixture;
      yield* fs.symlink("..", root + "/outside");
      for (const [repo, bundle] of [
        [root, "../other"],
        [root, "outside"],
        [root, "dispatch.py"],
        [root, "missing"],
        [root, "https://example.org/tree/main"],
        [root + "/dispatch.py", "."],
        ["", "."],
        ["\\\\server\\share", "."],
        ["//server/share", "."],
      ] as const) {
        expect(yield* Effect.flip(openSourceScope(repo, bundle))).toMatchObject(
          { _tag: "SourceScopeError" },
        );
      }
    }).pipe(Effect.provide(NodeServices.layer)),
);

it.effect(
  "resolves single-slash citations at the bundle and decodes URI paths just once",
  () =>
    Effect.gen(function* () {
      const { root, fs } = yield* fixture;
      const scope = yield* openSourceScope(root, "docs/bundle");
      yield* fs.writeFileString(root + "/docs/bundle/policy.md", "policy");
      yield* fs.writeFileString(root + "/run book.md", "guide");
      expect(
        yield* scope.resolveCitation("team/note.md", "/policy.md#review"),
      ).toEqual({ status: "present", path: "docs/bundle/policy.md" });
      expect(
        yield* scope.resolveCitation("note.md", "../../run%20book.md?rev=1#L2"),
      ).toEqual({ status: "present", path: "run book.md" });
      expect(
        yield* scope.resolveCitation("note.md", "/a%2520b%23c%3Fd"),
      ).toEqual({ status: "missing", path: "docs/bundle/a%20b#c?d" });
      expect(yield* scope.resolveFile("run%20book.md")).toEqual({
        status: "missing",
        path: "run%20book.md",
      });
      if (process.platform !== "win32") {
        yield* fs.writeFileString(root + "/build:linux.txt", "build");
        const literal = yield* scope.resolveFile("build:linux.txt");
        expect(literal).toEqual({ status: "present", path: "build:linux.txt" });
        expect(
          yield* scope.resolveCitation("note.md", "../../build:linux.txt"),
        ).toEqual(literal);
      }
    }).pipe(Effect.provide(NodeServices.layer)),
);
