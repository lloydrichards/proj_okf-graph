---
name: okf
description: Write or update Open Knowledge Format (OKF) concepts when a repository decision, contract, or workflow changes. Use to decide what belongs in the bundle, find the existing concept that owns it, and ground the change in sources.
---

# Write durable OKF concepts

For bundle cleanup or page retirement, use `okf-dream` when available.

Read the primary evidence and likely owners together. Use the index to find candidates. Keep accepted rules, scope, exceptions, and rationale. Omit transient observations. If the answer is unchanged, leave the bundle and log alone. Report conflicts with implementation. Only a superseding decision changes policy.

If a mechanical mistake keeps recurring, suggest one concrete check in the handoff and keep that suggestion out of the bundle, logs, instructions, tools and issue tracker.

For a targeted update, edit only the concept that owns the answer and any pages the change would make inaccurate. Leave unrelated cleanup for a separate request. Put the complete rule in one place and link to it from any affected instructions. Create a stable concept only when the answer needs its own home.

In v0.2, cite evidence in `sources` with a concept-relative `resource`. Reuse citations and identify the supporting decision or section. Preserve custom metadata, source IDs, and footnotes. New concepts need YAML frontmatter with a nonempty `type`. Follow local logging conventions. Update `generated.at` on material edits only if the bundle already tracks it. Record verification only after checking the source.

For evidence files outside the bundle, keep the path only in `sources` and cite the decision or section in prose.

For a changed source file, use the local CLI when available. Run `okf-graph sources affected <bundle> --root <repo> --files <path> --json` with repository-relative paths. Repeat `--files` for both sides of a rename. Check direct citations and coverage gaps. If unsupported, search by filename or source ID and resolve each resource from its concept directory.

Read the changed evidence and related decisions even if the lookup finds no match. Report missing or unexamined evidence. Stay inside the authorized root and leave remote references alone. For a move alone, repair only the affected resources, preserve fragments and source IDs, then check both paths again.

Run the repository's OKF check or, with Bun available, `npx --yes okf-graph@latest validate "<bundle-path>" --json`. Report placement, evidence, findings, and open questions.
