---
name: okf
description: Write or update Open Knowledge Format (OKF) concepts when a repository decision, contract, or workflow changes. Use to decide what belongs in the bundle, find the existing concept that owns it, and ground the change in sources.
---

# Write durable OKF concepts

For bundle cleanup or page retirement, use `okf-dream` when available.

Read the primary evidence and likely owners together. Use the index to find candidates. Keep accepted rules, scope, exceptions, and rationale. Omit transient observations. If the answer is unchanged, leave the bundle and log alone. Report conflicts with implementation. Only a superseding decision changes policy.

Follow authored index labels and targets. Confirm ownership from the text and sources.

When asked how readers find a page, run `okf-graph bundle navigation "<bundle-path>" --json` locally if supported. The audit skips links from concept bodies to indexes. Before calling a page unreachable, follow those links and their index entries in Markdown. If the command is unavailable, trace the route manually. Without a root index, report the audit as unavailable. For route questions, leave navigation unchanged.

If a mechanical mistake keeps recurring, suggest one concrete check in the handoff and keep that suggestion out of the bundle, logs, instructions, tools and issue tracker.

For a targeted update, edit only the concept that owns the answer and any pages the change would make inaccurate. Leave unrelated cleanup for a separate request. Put the complete rule in one place and link to it from any affected instructions. Create a stable concept only when the answer needs its own home.

When adding a concept to an indexed bundle, verify that readers can reach it from the root. If needed, add one link from the relevant reachable index or owner and check the route. Preserve unrelated listings. If editing links is out of scope, report the gap. A root index remains optional.

In v0.2, cite evidence in `sources` with a concept-relative `resource`. Reuse citations and identify the supporting decision or section. Preserve custom metadata, source IDs, and footnotes. New concepts need YAML frontmatter with a nonempty `type`. Follow local logging conventions. Update `generated.at` on material edits only if the bundle already tracks it. Record verification only after checking the source.

For evidence files outside the bundle, keep the path only in `sources` and cite the decision or section in prose.

For a changed source file, use the local CLI when available. Run `okf-graph sources affected <bundle> --root <repo> --files <path> --json` with repository-relative paths. Repeat `--files` for both sides of a rename. Check direct citations and coverage gaps.

Use a stable checkout. If lookup is unavailable, inspect `sources[].resource` by file or source ID. Strip the query and fragment, then decode the path once. A single leading slash starts at the bundle root. Other local paths start at the citing concept’s directory. For example, `/staff%20policy.md#review` refers to `staff policy.md` at the bundle root. Compare with literal repository filenames. Leave URLs, `//` references, unsafe escapes, symlinks and paths outside the authorized root unexamined.

Read the changed evidence and related decisions even if the lookup finds no match. Report missing or unexamined evidence. Stay inside the authorized root and leave remote references alone. For a move alone, repair only the affected resources, preserve fragments and source IDs, then check both paths again.

Run the repository's OKF check or, with Bun available, `npx --yes okf-graph@latest validate "<bundle-path>" --json`. Report placement, evidence, findings, and open questions.
