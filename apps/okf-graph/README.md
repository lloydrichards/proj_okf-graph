# OKF Graph

Explore and validate [Open Knowledge Format (OKF)](https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md) bundles from your terminal.

[![npm version](https://img.shields.io/npm/v/okf-graph)](https://www.npmjs.com/package/okf-graph)

`okf-graph` turns the Markdown links in an OKF bundle into a directed graph. Use it to find broken links, inspect individual concepts, explore relationships, and understand the structure of a knowledge bundle.

![Validate and explore an OKF bundle with okf-graph](./media/okf-graph-demo.gif)

## Quick start

Install [Bun](https://bun.sh) first. The examples use `npx` to run the latest published version without installing it globally.

```bash
npx okf-graph@latest graph neighbors \
  https://github.com/lloydrichards/proj_okf-graph/tree/main/examples/house-plants-okf \
  propagation/leaf-cuttings
```

An OKF bundle, like the included [`house-plants-okf`](./examples/house-plants-okf), is a directory of Markdown concept files with YAML frontmatter. Links between those files express relationships as a directed graph.

## Explore a bundle

```bash
# Use the example bundle for the commands below
BUNDLE="https://github.com/lloydrichards/proj_okf-graph/tree/main/examples/house-plants-okf"

# Read a concept and explore its local graph interactively
npx okf-graph@latest concept "$BUNDLE" foundations/houseplant --interactive

# Print a concept's neighbors directly
npx okf-graph@latest graph neighbors "$BUNDLE" foundations/houseplant

# Validate the structure and links in your own bundle
npx okf-graph@latest validate path/to/your-bundle
```

`foundations/houseplant` is a concept ID: the path to its Markdown file inside the bundle, without the `.md` extension. Run `npx okf-graph@latest --help` to discover commands, then `npx okf-graph@latest <command> --help` for options such as machine-readable JSON output.

## Install globally

Install the command if you use it regularly:

```bash
npm install --global okf-graph
okf-graph --help
```

GitHub tree URLs resolve the ref on each run and load the bundle into memory without creating a local checkout. For private repositories or authenticated API limits, set `GH_TOKEN` or `GITHUB_TOKEN` to a token with repository contents read access. Local directory inputs read the filesystem directly. Git URLs in the form `<repo>#<ref>:<path>` use the existing checkout cache.

## Find concepts that cite changed files

```bash
okf-graph sources affected bundle --root apps/okf-graph/evals/dream-fixture \
  --files dispatch.py --files decision-record.md --json
```

The Monday handover cites `dispatch.py`. The retry decision cites `decision-record.md`. Inspect both before deciding whether a change in code affects the accepted policy.

This experimental lookup requires a local repository directory. Supply the bundle and each changed filename relative to `--root`. Repeat `--files` for both sides of a rename. A citation starting with a single `/` resolves from the bundle root. Other local citations resolve from the concept directory. The lookup strips queries and fragments, decodes percent escapes once and preserves the original resource in each match. Changed filenames are literal.

Use a stable checkout. The lookup skips symlinks below the repository root, but a concurrent checkout or edit can replace a path between discovery and reading. Avoid running it while another process can change the tree. It never fetches remote resources.

The `files` array follows input order. Each direct match includes a concept ID, zero-based `sources` index, original resource and optional source ID. `gaps` lists incomplete coverage across the whole bundle. A usable citation with invalid optional metadata appears in both the matches and the gaps. Check the gaps even when no citations match.

| Status         | Meaning                                                                        |
| -------------- | ------------------------------------------------------------------------------ |
| `present`      | A local file exists.                                                           |
| `missing`      | A deleted or missing file can still match its former path.                     |
| `out-of-scope` | A path crosses the boundary, uses a symlink or names an absolute changed file. |
| `unexamined`   | The lookup could not inspect a path, page or citation, including remote URLs.  |

Omit `--json` for text. Missing matches and coverage gaps are successful reports. An invalid root or bundle directory exits with an error.

## Choose an OKF skill

| Skill          | When to use it                                                                        |
| -------------- | ------------------------------------------------------------------------------------- |
| `okf`          | Write or update a concept when a contract, decision, or other durable fact changes.   |
| `okf-validate` | Check a bundle with the latest published CLI and report findings.                     |
| `okf-dream`    | Consolidate overlapping concepts and development notes after a period of active work. |

To read or install the full set:

```bash
npx okf-graph@latest skill read
npx okf-graph@latest skill write --path ./my-repo
```

To select a single skill, pass its name:

```bash
npx okf-graph@latest skill read okf-validate
npx okf-graph@latest skill write okf-dream --path ./my-repo
```

Omit the name to read or install all three skills in the order shown above. Bulk read prints the Markdown documents separated by a blank line. Supply a name to select only that skill, for example `skill read okf` for the writing skill.

Each skill installs at `.agents/skills/<name>/SKILL.md` under the current directory or the repository selected by `--path`. If any selected skill file already exists, installation stops before writing. Pass `--force` to replace existing copies of the selected skills.

### Review a handover before retiring it

Ask `okf-dream` for a review only. To check the Monday handover in this repository’s [rotation example](./apps/okf-graph/evals/dream-fixture), run these optional commands from the repository root.

```bash
FIXTURE=apps/okf-graph/evals/dream-fixture
bun start -- graph neighbors "$FIXTURE/bundle" monday --json
git grep -nF 'monday.md' -- "$FIXTURE"
bun start -- eval "$FIXTURE/bundle" --json
bun start -- validate "$FIXTURE/bundle" --json
```

Check `incomingRelationships` for concept links and citations. Only the scratchpad links to Monday in the graph. The search also finds the bundle index and the [D-17 pager template](./apps/okf-graph/evals/dream-fixture/pager-template.md) outside the bundle. Keep a useful target for the pager or describe how to migrate it.

The experimental `eval` command flags the retry budget as isolated even though the index lists it. Check the evidence before proposing a change. The [accepted decision](./apps/okf-graph/evals/dream-fixture/decision-record.md) allows two retries and the [implementation](./apps/okf-graph/evals/dream-fixture/dispatch.py) allows four. Flag the discrepancy for a decision. Validation describes the current files only.

## Learn more

- [okf-graph on npm](https://www.npmjs.com/package/okf-graph)
- [Open Knowledge Format specification](https://github.com/GoogleCloudPlatform/open-knowledge-format/blob/main/SPEC.md)
- [Open Knowledge Format on GitHub](https://github.com/GoogleCloudPlatform/open-knowledge-format)
- [edu_effect-okf](https://github.com/lloydrichards/edu_effect-okf), the learning project that preceded this CLI

## Development

Clone the repository, install dependencies with Bun, and run the CLI from the repository root:

```bash
bun install
bun start -- --help
bun start -- graph path examples/house-plants-okf foundations/houseplant care/watering
bun test
```

The repository includes [`examples/house-plants-okf`](./examples/house-plants-okf), a sample bundle for local exploration.

## Trace reading routes from the root index

```bash
okf-graph bundle navigation examples/house-plants-okf
okf-graph bundle navigation examples/house-plants-okf --json
```

This experimental audit shows one route per reachable concept. For example, a reader can find `care/chilling-injury.md` through `index.md`, `foundations/index.md` and the body of `foundations/acclimation.md`.

| Access        | How the reader finds the concept                                       |
| ------------- | ---------------------------------------------------------------------- |
| `direct`      | The root index links to it.                                            |
| `indexed`     | Following links to nested indexes leads to a listing.                  |
| `linked`      | The reader must follow at least one concept body link after a listing. |
| `unreachable` | The audit found no supported route. The JSON route is `null`.          |

Listings take priority. The audit first follows the fewest index links, then explores body links from all listings, preferring fewer body links. Authored order breaks ties. Directory links in indexes can lead to another index. Only links to other concepts count in concept bodies. Trace body links to indexes manually before treating a page as unreachable. Citations, log entries and directory membership add no routes.

JSON sorts concepts by ID and reports counts for each group. Route steps are bundle-relative filenames. A missing root returns `status: "no-root"` and the total concept count. An empty root makes every concept unreachable. Both are successful audits and leave validation and graph results unchanged.

## Explore other OKF bundles

The official Open Knowledge Format repository includes several OKF v0.2 bundles covering different domains and graph shapes:

- [GA4](https://github.com/GoogleCloudPlatform/open-knowledge-format/tree/main/bundles/ga4) — Google Analytics e-commerce data, events, and metrics.
- [Stack Overflow](https://github.com/GoogleCloudPlatform/open-knowledge-format/tree/main/bundles/stackoverflow) — a larger, densely connected public dataset.
- [Bitcoin](https://github.com/GoogleCloudPlatform/open-knowledge-format/tree/main/bundles/crypto_bitcoin) — blocks, transactions, inputs, and outputs.
- [Acme Retail](https://github.com/GoogleCloudPlatform/open-knowledge-format/tree/main/bundles/acme_retail) — metrics, policies, attested computations, and bundle history.

Pass any bundle URL directly to `okf-graph`:

```bash
npx okf-graph@latest validate \
  https://github.com/GoogleCloudPlatform/open-knowledge-format/tree/main/bundles/acme_retail
```

## License

[MIT](LICENSE)
