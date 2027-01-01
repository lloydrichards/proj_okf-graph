import { OkfService } from "@repo/okf";
import { Console, Effect, Order, Terminal } from "effect";
import { Command } from "effect/cli";
import { Box } from "effect-boxes";
import { bundlePath } from "../args";
import { json } from "../flags";
import { MarkdownBox } from "../component/ui/Markdown";

export const index = Command.make(
  "index",
  { bundlePath, json },
  ({ bundlePath, json }) =>
    Effect.gen(function* () {
      const okf = yield* OkfService;
      const { bundle } = yield* okf.make(bundlePath);
      if (json) {
        const indexes = bundle.indexFiles
          .map(({ path, version, entries }) => ({ path, version, entries }))
          .sort((a, b) => Order.String(a.path, b.path));
        return yield* Console.log(JSON.stringify({ indexes }));
      }

      const terminal = yield* Terminal.Terminal;
      const terminalWidth = yield* terminal.columns;
      const width = terminalWidth > 20 ? terminalWidth : 120;

      yield* Effect.forEach(
        bundle.indexFiles,
        Effect.fnUntraced(function* (file) {
          const content = yield* Box.renderPretty(
            Box.vcat(
              [
                Box.hsep(
                  [Box.text(file.path), Box.text(file.version ?? "")],
                  1,
                  Box.left,
                ),
                MarkdownBox(file.document, width),
              ],
              Box.left,
            ),
          );
          yield* Console.log(content);
        }),
      );
    }),
).pipe(
  Command.withDescription("Read the bundle indexes (experimental JSON output)"),
);

export const bundle = Command.make("bundle", { bundlePath }, ({ bundlePath }) =>
  Effect.gen(function* () {
    const okf = yield* OkfService;

    const { bundle } = yield* okf.make(bundlePath);

    const content = yield* Box.renderPretty(
      Box.vcat(
        [
          Box.hsep(
            [Box.text("Bundle Path:"), Box.text(bundle.root)],
            1,
            Box.left,
          ),
        ],
        Box.left,
      ),
    );
    yield* Console.log(content);
  }),
).pipe(
  Command.withSubcommands([index]),
  Command.withDescription("Commands for working with OKF bundles"),
);
