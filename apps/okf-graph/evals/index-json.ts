// Evaluation-only prototype for #43. Keep this outside the packaged CLI.
import { BunServices } from "@effect/platform-bun";
import { GitHubTreeDefault, OkfService } from "@repo/okf";
import { Effect, Layer, Order } from "effect";
import { realpathSync } from "node:fs";

const directory = process.argv[2];
if (!directory) throw new Error("Expected a local bundle directory");
const root = realpathSync(directory);

const indexes = await Effect.runPromise(
  Effect.gen(function* () {
    const okf = yield* OkfService;
    const { bundle } = yield* okf.make(root);
    return bundle.indexFiles
      .map(({ path, version, entries }) => ({ path, version, entries }))
      .sort((a, b) => Order.String(a.path, b.path));
  }).pipe(
    Effect.provide(
      OkfService.layer.pipe(
        Layer.provide(GitHubTreeDefault),
        Layer.provide(BunServices.layer),
      ),
    ),
  ),
);

console.log(JSON.stringify({ indexes }));
