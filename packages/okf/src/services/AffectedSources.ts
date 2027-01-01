import { ConceptFrontmatter, OkfSource } from "@repo/domain/Okf";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Order,
  Path,
  Result,
  Schema,
} from "effect";
import { MarkdownService } from "./MarkdownService";
import { openSourceScope, type SourcePath } from "./SourceScope";

/** One authored sources[index] entry. Concept IDs are bundle-relative. */
export type SourceCitation = {
  readonly concept: string;
  readonly index: number;
  readonly resource: string;
  readonly sourceId?: string;
};

/** Requested files in input order and independent gaps found across the bundle. */
export type AffectedSources = {
  readonly files: ReadonlyArray<
    SourcePath & {
      readonly input: string;
      readonly citations: ReadonlyArray<SourceCitation>;
    }
  >;
  readonly gaps: ReadonlyArray<{
    readonly file: string;
    readonly index?: number;
    readonly resource?: string;
    readonly status: "missing" | "unexamined" | "out-of-scope";
    readonly reason: string;
  }>;
};

const isConcept = Schema.is(Schema.toEncoded(ConceptFrontmatter));
const isSource = Schema.is(OkfSource);
const hasResource = Schema.is(
  Schema.Struct({ resource: OkfSource.fields.resource }),
);

/**
 * Inspect local Markdown frontmatter without loading a remote bundle or
 * reading cited evidence. Decode entries separately so one malformed source
 * does not erase a valid sibling. No match implies nothing about policy.
 * Use a stable checkout. Directory listing and file reads are separate
 * operations and cannot guard against concurrent replacement of a path.
 */
export const findAffectedSources = Effect.fn("findAffectedSources")(function* (
  repositoryRoot: string,
  bundle: string,
  files: readonly string[],
) {
  const scope = yield* openSourceScope(repositoryRoot, bundle);
  const md = yield* MarkdownService;
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const gaps: Array<AffectedSources["gaps"][number]> = [];
  const requested = yield* Effect.forEach(files, (input) =>
    scope
      .resolveFile(input)
      .pipe(Effect.map((result) => ({ input, ...result }))),
  );
  const byPath = new Map<string, SourceCitation[]>();
  for (const file of requested) {
    if ("path" in file) byPath.set(file.path, []);
  }

  // A recursive directory read may follow directory symlinks. Inspect each
  // entry's own type before descending or opening a Markdown file.
  const directories = [""];
  const pages: string[] = [];
  for (const dir of directories) {
    const entries = yield* Effect.result(
      fs.readDirectoryEntries(path.join(scope.bundlePath, dir)),
    );
    if (Result.isFailure(entries)) {
      gaps.push({
        file: dir || ".",
        status: "unexamined",
        reason: "Cannot list directory",
      });
      continue;
    }
    for (const entry of [...entries.success].sort((a, b) =>
      Order.String(a.name, b.name),
    )) {
      const file = dir ? dir + "/" + entry.name : entry.name;
      if (entry.type === "Directory") directories.push(file);
      else if (entry.type === "SymbolicLink")
        gaps.push({ file, status: "out-of-scope", reason: "Symbolic link" });
      else if (entry.type === "Unknown")
        gaps.push({
          file,
          status: "unexamined",
          reason: "Unknown directory entry",
        });
      else if (
        entry.name.endsWith(".md") &&
        entry.name !== "index.md" &&
        entry.name !== "log.md"
      ) {
        if (entry.type === "File") pages.push(file);
        else
          gaps.push({
            file,
            status: "unexamined",
            reason: "Expected a regular file",
          });
      }
    }
  }

  for (const file of pages.sort(Order.String)) {
    const parsed = yield* Effect.result(
      fs
        .readFileString(path.join(scope.bundlePath, file))
        .pipe(Effect.flatMap(md.parse)),
    );
    if (Result.isFailure(parsed)) {
      gaps.push({
        file,
        status: "unexamined",
        reason: "Cannot read or parse concept",
      });
      continue;
    }
    const data = Option.getOrUndefined(parsed.success.frontmatter);
    if (!isConcept(data)) {
      gaps.push({
        file,
        status: "unexamined",
        reason: "Invalid concept frontmatter",
      });
      continue;
    }
    if (!("sources" in data)) continue;
    if (!Arr.isArray(data.sources)) {
      gaps.push({
        file,
        status: "unexamined",
        reason: "Expected a sources array",
      });
      continue;
    }
    for (const [index, source] of data.sources.entries()) {
      if (!hasResource(source)) {
        gaps.push({
          file,
          index,
          status: "unexamined",
          reason: "Invalid source entry",
        });
        continue;
      }
      const { resource } = source;
      const id =
        "id" in source && typeof source.id === "string" ? source.id : undefined;
      if (!isSource(source)) {
        gaps.push({
          file,
          index,
          resource,
          status: "unexamined",
          reason: "Invalid optional source metadata",
        });
      }
      const result = yield* scope.resolveCitation(file, resource);
      if ("path" in result) {
        byPath.get(result.path)?.push({
          concept: file.slice(0, -3),
          index,
          resource,
          ...(id !== undefined ? { sourceId: id } : {}),
        });
      }
      if (result.status !== "present") {
        gaps.push({
          file,
          index,
          resource,
          status: result.status,
          reason:
            "reason" in result ? result.reason : "Missing file: " + result.path,
        });
      }
    }
  }
  return {
    files: requested.map((file) => ({
      ...file,
      citations: "path" in file ? (byPath.get(file.path) ?? []) : [],
    })),
    gaps,
  } satisfies AffectedSources;
});
