---
name: okf-dream
description: Review and clean up Open Knowledge Format (OKF) bundles after source files change. Use for changed-source cleanup reviews, retiring pages, preserving reading routes, consolidating handovers and reorganizing overlapping concepts. Supports review-only and unattended cleanup runs.
---

# Consolidate accumulated OKF knowledge

Prepare a reviewable diff within the requested scope. The caller controls delivery. For a review-only request, propose edits and leave the files untouched.

## Find the durable answers

Start at the index. Gather the affected concepts, their sources, and references to IDs you may retire. Organize the material around questions a future reader needs answered. Drop session narration. Preserve unique conditions, rationale, attribution, and uncertainty, including unreproduced observations worth investigating.

For a navigation review or before structural edits, run `okf-graph bundle navigation "<bundle-path>" --json` locally. Compare root and nested listings with pages reachable only through body links. Check incoming references separately because the audit shows one route per concept. Unreachable pages can still hold useful content. A missing root makes the audit unavailable.

The audit skips links from concept bodies to indexes. Before classifying an affected page as a pre-existing gap, trace those links and the index entries they lead to in Markdown. If the command is unsupported, follow the links manually.

Synthesize only what the evidence supports. Repeated recovery after an intervention establishes an observation across those incidents. Cause, safety, and operating policy each need their own evidence. If implementation and tests contradict an accepted decision, document current behavior, preserve the decision, and flag the difference. Change decision history only when a later accepted decision supersedes it.

When reviewing changed files, use the local `okf-graph sources affected <bundle> --root <repo> --files <path> --json` with repository-relative paths. Repeat `--files` for each path, including both names after a move.

Use a stable checkout. If lookup is unavailable, inspect `sources[].resource` by file or source ID. Strip the query and fragment, then decode the path once. A single leading slash starts at the bundle root. Other local paths start at the citing concept’s directory. For example, `/staff%20policy.md#review` refers to `staff policy.md` at the bundle root. Compare with literal repository filenames. Leave URLs, `//` references, unsafe escapes, symlinks and paths outside the authorized root unexamined.

Separate direct citations from related decisions. Inspect the changed evidence, index and governing records even when no citation matches. Report coverage gaps and keep remote or out-of-scope resources unexamined. A code change alone cannot supersede accepted policy.

## Reorganize and verify

Merge, split, move, create, rename, or delete concepts as needed. Delete a page outright when nothing durable remains. Repair the index, incoming links, and heading references. A passing file check does not verify a fragment. Check renamed sections in the intended renderer and flag uncertain anchors for review. For a known external consumer, keep a pointer to the replacement concept or flag the migration it needs. An index provides navigation and cannot serve as the target concept for that pointer.

Use relative Markdown links between bundle concepts. Cite evidence outside the bundle in frontmatter `sources[].resource`, relative to the concept file. A relative Markdown link to that same evidence creates an unresolved graph edge. Rebase moved references and preserve source IDs, footnotes, custom metadata, and the scope of verification claims.

Before retiring a page, preserve a route to each useful destination it leads to. After structural edits, compare routes and access categories with the original. Restore lost routes. Repair or flag meaningful detours and lost listings even when the page stays reachable. Report pre-existing gaps separately. For review only, describe the proposed routes without claiming to have verified the edits.

Review the changed answers and links. Run the repository's OKF check on the resulting bundle, or use `npx --yes okf-graph@latest validate "<bundle-path>" --json` with Bun available. Inspect warnings and fix regressions. If the evidence already has a concise, accurate home, leave pages, logs, and timestamps alone.

## Hand off the diff

Group structural changes into one summary. Account for retired IDs and where their useful content went, including IDs dropped without replacement. Report validation findings. Ask individual questions only for judgments that would change what readers believe or do. For a conflict, cite the sources on both sides and state the choice it requires. Keep an evidence gap as uncertainty unless someone actually needs a decision about it. Complete independent cleanup while questions remain open.
