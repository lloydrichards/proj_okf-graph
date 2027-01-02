---
name: okf-validator
description: Review an OKF bundle for editorial quality, metadata coverage and useful navigation after checking the CLI verdict. For validation-only requests, including broken links, use okf-validate.
---

# Review an OKF bundle

Keep the bundle unchanged. Use [okf-validate](../okf-validate/SKILL.md) for validation-only requests. Add the checks below when the caller wants an editorial or graph review.

## Establish the CLI verdict

Use the requested version or the repository’s check. When reviewing this checkout, run the local CLI from the repository root.

```bash
bun start -- validate "<bundle-path>" --json
```

Report the command, bundle, version if known, validity and issues grouped by severity. A completed check can return `valid: false` and exit nonzero. If there is no verdict, report the check as incomplete and explain why. A failure while loading files can prevent later link checks.

A concept with only a nonempty type passes the minimum metadata check.

```markdown
---
type: Guide
---

Read the [playbook](./playbook.md).
```

If this is `guide.md` and the playbook is missing, the result can still be valid.

```json
{
  "bundle": "bundle",
  "valid": true,
  "issues": [
    {
      "id": "guide->playbook",
      "source": "graph",
      "reason": "Broken internal link from guide to playbook",
      "severity": "warning"
    }
  ]
}
```

- A graph issue uses concept IDs. For this warning, inspect `bundle/guide.md`. For an index warning such as `index.md->playbook`, the source already includes the filename. File-level errors also use filenames.
- Missing or malformed concept frontmatter and a missing or empty `type` are errors. Title, description and timestamp are optional. A malformed timestamp string can produce a warning.
- An index is optional. The root `index.md` can declare `okf_version: "0.2"` in YAML. Unsupported root keys and any nested index frontmatter are errors. An index can link to a directory with an index or to its explicit `index.md`.
- The optional `log.md` can have frontmatter. Use ISO dates such as `## 2026-09-01` for level-two headings.
- Keep concept links pointed at concepts. Cite outside evidence in concept-relative `sources[].resource`. A resolved file link alone says nothing about whether a heading exists or the evidence supports a claim.

See the [conformance tests](../../../packages/okf/src/conformance/OkfConformance.test.ts) and [validation command](../../../apps/okf-graph/src/commands/validate.ts) when a result is surprising.

## Review quality separately

Start with the root index if present. Read relevant entries, then inspect the affected concepts and sources. For a coverage request, count concept files across the requested scope, excluding every `index.md` and `log.md`. Parse YAML with a YAML parser. Report the numerator, denominator and any unreadable files. Avoid extrapolating from a sample.

- Flag empty or placeholder descriptions and summaries that just repeat the title. Check inconsistent type names against local usage before suggesting a correction. Preserve custom metadata.
- Trace an actual reading task from an index or a known entry page. Check whether a reader can find the destination through nested indexes or a focused concept. Explain which route is missing.
- For section links, check the actual heading in the intended renderer. The graph resolves the page only. Keep an uncertain fragment separate from a missing page and from CLI findings.
- Inspect a realistic neighborhood before recommending changes to a hub. Move broad lists into indexes where useful. Keep causal, diagnostic and dependency links in concepts. Reciprocal links need a reason in each direction.

```bash
bun start -- graph neighbors "<bundle-path>" "<concept-id>" --json
bun start -- eval "<bundle-path>" --json
```

The experimental `eval` report can surface duplicate titles or bodies and isolated concepts. A bibliography can be useful and reachable from the index even when it has no concept edges. Inspect the page before proposing a merge, split or deletion.

Finish with the CLI result, then list editorial suggestions separately. Give each suggestion a file, the reader impact and a specific improvement. Keep the original CLI severities and validity unchanged.
