import { Data, Effect, FileSystem, Path, Result } from "effect";

/** A repository-relative file, or a reason the reference cannot be matched. */
export type SourcePath =
  | { readonly status: "present" | "missing"; readonly path: string }
  | { readonly status: "out-of-scope" | "unexamined"; readonly reason: string };

/** The caller must supply a local root and a bundle directory inside it. */
export class SourceScopeError extends Data.TaggedError("SourceScopeError")<{
  readonly input: string;
  readonly reason: string;
}> {}

const remote = /^(?:[a-z][a-z0-9+.-]*:|git@|\/\/)/i;
const outside = (reason: string) =>
  ({ status: "out-of-scope", reason }) as const;
const unknown = (reason: string) => ({ status: "unexamined", reason }) as const;

/**
 * Resolve a local bundle relative to an explicit repository directory.
 * Walk below the chosen root without following symlinks. Only inspect metadata,
 * including for deleted files whose original paths still identify citations.
 */
export const openSourceScope = Effect.fn("openSourceScope")(function* (
  repositoryRoot: string,
  bundle: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const invalidRoot = new SourceScopeError({
    input: repositoryRoot,
    reason: "Expected a local repository directory",
  });
  if (
    !repositoryRoot.trim() ||
    /^[\\/]{2}/.test(repositoryRoot) ||
    (remote.test(repositoryRoot) &&
      !(path.sep === "\\" && /^[a-z]:[\\/]/i.test(repositoryRoot))) ||
    repositoryRoot.includes("\0")
  ) {
    return yield* invalidRoot;
  }
  const root = yield* fs
    .realPath(repositoryRoot)
    .pipe(Effect.mapError(() => invalidRoot));
  if (
    (yield* fs.stat(root).pipe(Effect.mapError(() => invalidRoot))).type !==
    "Directory"
  ) {
    return yield* invalidRoot;
  }

  const inspect = Effect.fnUntraced(function* (
    input: string,
    directory = false,
    boundaryDepth = 0,
  ): Effect.fn.Return<SourcePath> {
    if (!input.trim() || input.includes("\0")) return unknown("Invalid path");
    // A changed filename can contain a colon, e.g. build:linux.txt.
    if (
      (directory && remote.test(input)) ||
      /^[a-z][a-z0-9+.-]*:\/\//i.test(input)
    )
      return unknown("Non-local resource");
    if (input.startsWith("/") || input.includes("\\"))
      return outside("Expected a relative path");
    // Check each prefix before reducing "..". A symlink followed by ".."
    // must never masquerade as a normal path in its parent directory.
    const parts: string[] = [];
    const segments = input.split("/");
    let missing = false;
    for (const [index, part] of segments.entries()) {
      if (part === "" || part === ".") continue;
      if (part === "..") {
        if (parts.length === boundaryDepth)
          return outside(
            boundaryDepth ? "Outside bundle" : "Outside repository",
          );
        parts.pop();
        if (missing)
          return unknown("Missing directory before parent traversal");
        continue;
      }
      parts.push(part);
      if (missing) continue;
      const info = yield* Effect.result(fs.lstat(path.join(root, ...parts)));
      if (Result.isFailure(info)) {
        if (info.failure.reason._tag !== "NotFound")
          return unknown("Cannot inspect path");
        missing = true;
        continue;
      }
      if (info.success.type === "SymbolicLink") return outside("Symbolic link");
      const wantDirectory = directory || index < segments.length - 1;
      if (info.success.type !== (wantDirectory ? "Directory" : "File")) {
        return unknown(
          wantDirectory ? "Expected a directory" : "Expected a regular file",
        );
      }
    }
    if (!directory && (!parts.length || /(?:^|\/)\.{0,2}$/.test(input)))
      return unknown("Expected a regular file");
    return {
      status: missing ? "missing" : "present",
      path: parts.join("/") || ".",
    };
  });

  const location = yield* inspect(bundle, true);
  if (location.status !== "present") {
    return yield* new SourceScopeError({
      input: bundle,
      reason:
        "reason" in location ? location.reason : "Bundle directory not found",
    });
  }

  return {
    bundlePath: path.join(root, location.path),
    /** Changed filenames are literal and relative to the repository root. */
    resolveFile: (file: string) => inspect(file),
    /** Resolve a Markdown concept's sources[].resource, retaining the original elsewhere. */
    resolveCitation: (conceptPath: string, resource: string) => {
      const file = resource.split(/[?#]/u, 1)[0];
      if (!file?.trim()) return Effect.succeed(unknown("No file in resource"));
      if (remote.test(file))
        return Effect.succeed(unknown("Non-local resource"));
      // Strip the fragment and query before decoding. Encoded separators
      // must not turn one URI segment into multiple filesystem components.
      if (/%(?:2f|5c|00)/i.test(file))
        return Effect.succeed(unknown("Invalid encoded path"));
      const decoded = Result.try(() => decodeURIComponent(file));
      if (Result.isFailure(decoded))
        return Effect.succeed(unknown("Invalid percent encoding"));
      const resourcePath = decoded.success;
      if (resourcePath.startsWith("/")) {
        return inspect(
          location.path + resourcePath,
          false,
          location.path === "." ? 0 : location.path.split("/").length,
        );
      }
      const parent = conceptPath.slice(0, conceptPath.lastIndexOf("/") + 1);
      return inspect(location.path + "/" + parent + resourcePath);
    },
  } as const;
});
