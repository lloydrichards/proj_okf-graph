import {
  analyzeIndexNavigation,
  type IndexNavigation,
  OkfService,
} from "@repo/okf";
import { Console, Effect } from "effect";
import { Command } from "effect/cli";
import { bundlePath } from "../args";
import { json } from "../flags";

function formatNavigation(report: IndexNavigation) {
  if (report.status === "no-root") {
    return "Navigation unavailable. The bundle has no root index.md.";
  }
  const { counts, total } = report;
  return [
    `Reachable from index.md: ${total - counts.unreachable}/${total}`,
    `Direct: ${counts.direct} · Nested index: ${counts.indexed} · Body links only: ${counts.linked} · Unreachable: ${counts.unreachable}`,
    ...report.concepts.map(({ id, access, route }) =>
      route === null
        ? `${id} [unreachable]`
        : `${id} [${access}] ${route.join(" → ")}`,
    ),
  ].join("\n");
}

export const navigation = Command.make(
  "navigation",
  { bundlePath, json },
  ({ bundlePath, json }) =>
    Effect.gen(function* () {
      const okf = yield* OkfService;
      const { bundle } = yield* okf.make(bundlePath);
      const report = analyzeIndexNavigation(bundle);
      yield* Console.log(
        json ? JSON.stringify(report, null, 2) : formatNavigation(report),
      );
    }),
).pipe(
  Command.withDescription(
    "Trace reading routes from the root index [experimental]",
  ),
);
