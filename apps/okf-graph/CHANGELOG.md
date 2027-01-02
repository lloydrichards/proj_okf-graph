# okf-graph

## 0.6.0

### Minor Changes

- e265af7: Trace how readers reach each concept from the root index with the experimental `okf-graph bundle navigation` command.

  Run `okf-graph bundle navigation examples/house-plants-okf --json` to see which concepts need a body link and which have no route from the root.

- 49ce5be: Find concepts that cite a changed file with the experimental `okf-graph sources affected` command.

  Run `okf-graph sources affected .okf --root . --files src/dispatch.ts --json` to see direct citations and coverage gaps.

### Patch Changes

- 400dd64: Resolve Markdown reference links defined inside lists and blockquotes and use the first matching definition when labels repeat.
- 4fb85d9: Resolve percent-encoded Markdown links and source citations consistently and keep network references out of the local graph.
- c6aa4b8: The `okf` and `okf-dream` skills trace changed files to direct citations and check related decisions separately.
- 9273a7a: The `okf` skill checks that new concepts are reachable in indexed bundles. The `okf-dream` skill checks which routes a cleanup would break. Both skills can trace encoded and bundle-relative citations manually when source lookup is unavailable.
- a716b1d: The `okf` skill suggests checks for recurring mistakes in its handoff and keeps edits focused. The `okf-dream` skill cites both sources when decisions and implementation disagree.
- a191d36: The `okf-dream` skill checks renamed sections separately from file validation and flags uncertain anchors for review.

## 0.5.0

### Minor Changes

- 6230627: Preview how removing a link or concept would affect an authored route with `graph impact`.

  ```sh
  okf-graph graph impact ./my-bundle start goal --without-concept middle
  ```

### Patch Changes

- 6a7aa09: Report filesystem inspection failures during `okf-graph skill write` preflight before writing any skill files.
- 965e71e: Keep `okf-graph validate --json` output parseable when validation fails, while preserving exit status 1 for invalid or missing bundles.
- 8244c73: Break ties between equally short `okf-graph graph path` routes by ascending concept ID so reordering links in Markdown leaves the chosen route stable.

## 0.4.0

### Minor Changes

- cb2540d: Read or install all three OKF skills with `okf-graph skill read` or `okf-graph skill write`. Pass a name to select one. To retain the previous writing-only behavior, use `skill read okf` or `skill write okf`.
- 20352dd: GitHub tree URLs now load the current commit into memory without writing a checkout to disk. Graph output identifies the exact commit used for the bundle.

## 0.3.1

### Patch Changes

- 705da61: Move the CLI to stable Effect 4 and effect-boxes 0.18, and refresh Bun and YAML dependencies.
- 99c5d09: Long concept files are fully accessible in static output and through PageUp/PageDown and Home/End in interactive mode.

## 0.3.0

### Minor Changes

- d33b57d: Add skill read and write commands for installing the OKF repository skill.

## 0.2.1

### Patch Changes

- 8d9104a: make NeighborhoodExplorer reader-first with new design and matching static view
- 9cf1e9b: add formatting for links and tables in markdown

## 0.2.0

### Minor Changes

- 8c80b9d: The CLI now supports OKF v0.2 metadata, lifecycle, trust, provenance, and timestamp validation.

### Patch Changes

- 15c2b48: Index validation now recognizes directory links that resolve to an existing index file.

## 0.1.1

### Patch Changes

- b9c9782: `graph neighbors` and `graph path` now return a non-zero exit code when a requested concept does not exist.

## 0.1.0

### Minor Changes

- 1585b54: Add a CLI for reading, validating, evaluating, and exploring Open Knowledge Format bundles.

### Patch Changes

- 7902d04: Mark evolving `eval` and `graph topologies` CLI output as experimental in help.
