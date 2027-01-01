import { type AffectedSources, findAffectedSources } from "@repo/okf";
import { Console, Effect } from "effect";
import { Command, Flag } from "effect/cli";
import { bundlePath } from "../args";
import { json } from "../flags";

function formatReport({ files, gaps }: AffectedSources) {
  const lines: string[] = [];
  for (const file of files) {
    lines.push(
      `${file.input} [${file.status}] ${"reason" in file ? file.reason : file.citations.length + " direct citation(s)"}`,
    );
    for (const { concept, index, resource, sourceId } of file.citations) {
      lines.push(
        `  ${concept}.md sources[${index}] ${resource}${sourceId ? " (" + sourceId + ")" : ""}`,
      );
    }
  }
  if (gaps.length) lines.push("Bundle coverage gaps");
  for (const gap of gaps) {
    const at = gap.index === undefined ? "" : " sources[" + gap.index + "]";
    lines.push(
      `  ${gap.file}${at} [${gap.status}] ${gap.reason}${gap.resource ? " — " + gap.resource : ""}`,
    );
  }
  return lines.join("\n");
}

const affected = Command.make(
  "affected",
  {
    bundlePath,
    root: Flag.String("root").pipe(
      Flag.withDescription(
        "Local repository root. Bundle and changed paths are relative to this directory.",
      ),
    ),
    files: Flag.String("files").pipe(
      Flag.withDescription(
        "Changed file path. Repeat for multiple paths or both sides of a rename.",
      ),
      Flag.atLeast(1),
    ),
    json,
  },
  ({ bundlePath, root, files, json }) =>
    Effect.gen(function* () {
      const result = yield* Effect.result(
        findAffectedSources(root, bundlePath, files),
      );
      if (result._tag === "Failure") {
        const { input, reason } = result.failure;
        if (json)
          yield* Console.log(
            JSON.stringify({ error: "SourceScopeError", input, reason }),
          );
        else yield* Console.error(reason + ": " + input);
        process.exitCode = 1;
        return;
      }
      yield* Console.log(
        json
          ? JSON.stringify(result.success, null, 2)
          : formatReport(result.success),
      );
    }),
).pipe(
  Command.withDescription(
    "Find direct citations to changed files in a stable local checkout [experimental]",
  ),
);

export const sources = Command.make("sources").pipe(
  Command.withSubcommands([affected]),
  Command.withDescription("Inspect source citations"),
);
