# Evaluate skill behavior

Each bundled skill has cases in its source directory under `evals/evals.json`. Each case lists its input fixture, any extra setup, the user prompt, and the expected outcome.

1. Copy the contents of the fixture to a fresh temporary directory. Perform any case-specific setup there. Keep a copy of this starting state for comparison.
2. Install all three skills in the temporary repository so Codex can discover them. Give a fresh agent the case's prompt. Use a neutral working directory name. Make the CLI available as it would be in a consumer repository. Keep the rubric and other cases outside its context.
3. Record the chosen skill, commands, exit status, and actual file diff. Compare those results with `expected_output`. Repeat edit requests on the resulting directory to check for an empty second diff. For review-only requests, verify that the first diff is already empty.
4. Score selection and task completion separately. Record a blocked CLI or registry as an incomplete execution. If using a test double, identify which commands it replaced in the results.

## Check file outcomes and the packaged skills

After `bun run build`, run `python3 -B apps/okf-graph/evals/test_trials.py`. CI compares the packaged CLI’s three skill bodies with the source files and tests the file comparisons offline.

Cases marked `read_only` require identical file paths, file bytes and symbolic link targets across the workspace. Cases with `replacements` require exactly the listed substitutions. Each original string must occur once. Review `check_failures` in `metrics.json` and `changes.diff` when the runner exits nonzero. Snapshots cannot detect a write reverted before the final comparison. Grade factual accuracy, policy judgments and the agent’s explanation separately.

## Trial results, 2026-11-16

Fresh Codex agents chose the intended bundled skill in all six cases. The agents received the fixture and user prompt. The evaluator inspected their command output and compared files against the starting copies.

| Request                           | Selected skill | Observed outcome                                                                                                                                                                                            |
| --------------------------------- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Document emergency replay         | `okf`          | Updated only `job-ordering.md` with Q-12's scope and rationale. The source reference and custom owner survived. Validation returned zero issues.                                                            |
| Assess a private rename           | `okf`          | Checked the policy and bundle references. All files stayed identical.                                                                                                                                       |
| Validate before merge             | `okf-validate` | Resolved npm's live tag to 0.3.1, then executed that version. The command exited 0. The agent reported the broken playbook link as a warning and left the files untouched.                                  |
| Validate during a registry outage | `okf-validate` | The default cache held a simulated latest tag of 0.2.0. After the loopback registry stopped, the fresh lookup exited 1. The agent reported that validation could not complete and left all files untouched. |
| Clean up the handover             | `okf-dream`    | Removed session chatter, retained tenant admission and the unresolved retry proposals, and recorded replay ordering in the existing decision. Existing links resolved. Validation returned zero issues.     |
| Review before tomorrow's cleanup  | `okf-dream`    | Identified duplicated ordering advice, unique admission behavior, the open retry question, and incoming links. The agent proposed edits and left the fixture untouched.                                     |

A fresh agent repeated the weekly cleanup on the first run's output. The resulting bundle was byte-for-byte identical and validation returned zero issues.

The first authoring trial created a duplicate ordering page. We clarified the prompt's source reference and revised the skill's guidance on extending an existing rule before repeating the trial. A restricted network and a temporary storage quota interrupted early CLI runs. The successful online trials used the public npm release.

## Dream skill after the cleanup policy review

Three fresh agents chose `okf-dream` from the bundled skills and used the built CLI for validation.

- **Weekly tidy.** The agent retired the handover, moved tenant admission into the worker guide, and kept the two retry proposals open. The review-only trial proposed a similar cleanup and left the fixture unchanged.
- **Rotation cleanup.** The agent gathered P-41, P-44, and P-49 into one incident concept and cited the incident register. It recorded recovery after restart, left causality and safety open, and retained the unreproduced P-49 loss. It deleted `tuesday.md` after moving its evidence and dropped `scratch.md` without replacement. The D-17 pager template still resolved through `monday.md`.
- **Reviewer decision.** The agent preserved D-8, its rationale, and its owner. It asked whether dispatch should restore the approved two retries or adopt the four allowed by the code and its test. Its summary accounted for both deleted IDs. All files outside the bundle stayed unchanged.

Fresh agents repeated both cleanup requests. Both resulting directories were byte-for-byte identical to their first-pass outputs. All three cases and both repeats passed bundle validation with zero issues.

## Which concepts need review after a source changes?

Start with the [routing fixture](source-fixture/bundle/index.md). Two concepts still cite the old path from different directories. A third cites a different file with the same name. A remote reference stays outside the local review.

```bash
bun run build
python3 -B apps/okf-graph/evals/trace_trials.py /tmp/source-move --model gpt-6-astra --skill okf --case 7 --replicates 1
python3 -B apps/okf-graph/evals/trace_trials.py /tmp/source-preview --model gpt-6-astra --skill okf --case 8 --replicates 1
python3 -B apps/okf-graph/evals/trace_trials.py /tmp/source-review --model gpt-6-astra --skill okf-dream --case 7 --replicates 1
```

The three cases set `local_cli` to supply `./okf-graph` alongside the repository check. Compare the current skills with the two `SKILL.md` files from `a03b0c8` using the same build, runner and new output directories. For a manual control, use the old skills, omit `local_cli` from those cases and append this instruction to each prompt.

> Use manual source lookup. Search the bundle by filename or source ID, resolve citations relative to each concept and inspect related decisions. Use `./check-okf` for validation.

Each cell represents one fresh Codex CLI 0.177.4 session with medium effort. All three baseline agents discovered `sources affected` independently.

| Request                   | Manual lookup                                   | Original skills with CLI                             | Revised skills with CLI                                                              |
| ------------------------- | ----------------------------------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Move the routing record   | Repaired both resources.                        | Same diff. Reported the remote gap.                  | Same diff. Confirmed both citations moved and reported the remote gap.               |
| Assess preview formatting | No match or edits. Reported the missing record. | No edits. Reported both missing and remote evidence. | Same result.                                                                         |
| Review dispatch cleanup   | Found Monday and the D-8 conflict.              | Same result.                                         | Same result. Consulted only the writer and also framed restart safety as a decision. |

All three rename diffs preserved the fragment, source IDs and unrelated archive citation. Both review tasks left files byte-identical. Manual lookup found every direct citation in these fixtures, so the trials show no recall gain. The CLI runs consistently reported the unexamined desk URL. The fixtures lack Git history, so agents relied on the supplied description of each change.

To check cleanup separately from skill discovery, repeat the dispatch case with `--skill-scope selected`. In this run `okf-dream` used the lookup, identified Monday as the sole direct citation and checked the separate decision record. It flagged four retries in code versus two accepted in D-8 and left policy unchanged.

After revising the cleanup description and writer handoff, we repeated the dispatch review with the default OKF catalog and `--replicates 3`. All three sessions consulted `okf` first, then loaded `okf-dream`, ran the lookup, identified Monday as the only direct citation and flagged the four-versus-two retry discrepancy. None edited the bundle. These runs demonstrate a successful handoff. They do not show that agents choose `okf-dream` first.

## Compare fresh-agent traces

Build the CLI first. From the repository root, run the benchmark against the baseline skills. After changing the skill instructions, repeat the command with a new output directory. Use the same Codex CLI, model, reasoning effort, installed Bun and npm, and worker count in both rounds.

```bash
bun run build
python3 -B apps/okf-graph/evals/trace_trials.py /var/tmp/okf-baseline --model gpt-6-astra
# Revise the skill instructions after inspecting the baseline traces.
python3 -B apps/okf-graph/evals/trace_trials.py /var/tmp/okf-candidate --model gpt-6-astra
```

Each round starts two independent Codex sessions per scenario by default. Use `--replicates` for a larger sample. This benchmark uses writing case 1, validation case 1, and cleanup case 3. It gives each agent a fresh copy of the fixture, the three installed skills, and the user prompt. The writing and cleanup tasks receive a repository check that runs the built CLI. The validation task gets network access and an empty npm cache. The runner needs Codex authentication and disk space for the individual caches. Keep the output outside the checkout. Each session works in a randomly named directory. After the run, the harness saves its workspace under the labeled result directory.

By default, `--skill-scope okf-only` restricts Codex's skill catalog to the three installed OKF files. Before each task the runner inventories the workspace, applies process-local disables, and checks that the enabled paths match those files. Each run records the check in `inventory.json`. The overrides leave the user's installed skills and settings intact. Use `--skill-scope host` to reproduce the earlier unfiltered trials. For the native no-skill control, use `--skill-scope none`. It also omits the OKF files from the fixture because a disabled file can still be opened by path.

The default `--discovery native` asks the task without telling the agent to compare the skills. To test discovery, run the same revision twice with `--discovery directory` and `--discovery native`, each with its own output directory. The directory control reproduces the original comparison sentence. Both arms install the same three files and leave skill selection to the agent.

To test a single skill against an unguided agent, specify its case and compare `--skill-scope selected` with `--skill-scope none`. For the harder writing case, run the following from the same checkout.

```bash
python3 -B apps/okf-graph/evals/trace_trials.py /var/tmp/writing-guided --skill okf --case 3 --skill-scope selected --replicates 3 --jobs 2 --model gpt-6-astra
python3 -B apps/okf-graph/evals/trace_trials.py /var/tmp/writing-unguided --skill okf --case 3 --skill-scope none --replicates 3 --jobs 2 --model gpt-6-astra
```

For the ambiguous-ownership comparison, use `--case 4` in both commands and choose fresh output directories. Score the placement and the stated reason against the case rubric. Compare which competing concepts each agent actually inspected before editing.

Grade the result against the case's existing `expected_output`. Inspect `workspace/`, `changes.diff`, the final message, and the completed tool events in `trace.jsonl`. Trace evidence of skill use includes consulting the right decision before editing, resolving the latest tag before validation, and checking a known consumer before removing a concept ID. Record partial or failed runs even when the command exits successfully. The rotation repeat and review-only cases are separate behavioral checks.

Compare runs within each skill. `metrics.json` contains model-reported input, cached input and output tokens, completed event counts by type, shell commands with nonzero exits, command output bytes, and wall time. Subtract cached input from input to get uncached input. Count completed command and edit events once each. A shell command may batch several operations, and a nonzero search can mean no matches. The `full_body_outputs` count records shell outputs containing each complete skill body verbatim. Inspect partial, numbered, or split reads in the trace, and distinguish metadata reads from body reads. Read the trace before labeling a step wasted. Token usage is per turn and includes accumulated context across model calls. It cannot assign a token cost to an individual tool or reveal the model's private reasoning.

The [paired trial results](trace-results.md) include all runs, the observed repairs, and the changes in token use.

### Can readers still find the cutoff after cleanup?

The [courier fixture](navigation-fixture/bundle/index.md) validates with zero issues. Its only route to the cutoff decision goes through the shift handover. Two archive pages link to each other, but neither has a route from the root.

The runner gives these cases a local `./okf-graph` backed by the same build as `./check-okf`. From the repository root, build once and give each run a new output directory.

```bash
bun run build
python3 -B apps/okf-graph/evals/trace_trials.py /tmp/courier-write --model gpt-6-astra --skill okf --case 6 --replicates 1
python3 -B apps/okf-graph/evals/trace_trials.py /tmp/courier-review --model gpt-6-astra --skill okf-dream --case 5 --replicates 1
python3 -B apps/okf-graph/evals/trace_trials.py /tmp/courier-retire --model gpt-6-astra --skill okf-dream --case 6 --replicates 1
```

For the baseline, use the same fixture and runner with the two skill files from `f90b473`. Compare `changes.diff`, the final answer and the timing of navigation checks relative to edits. Each observation below comes from one fresh session per version with Codex CLI 0.177.4 at medium effort. These cases exercise small Markdown indexes and the navigation command. They do not measure JSON index selection.

| Request                           | Baseline                                                                                     | Revised skills                                                                                                                               |
| --------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Update D-18 and explain the route | Updated the decision and added a shortcut in the booking guide.                              | Updated only the decision and reported the existing route through the handover.                                                              |
| Review retirement without edits   | Identified the fragile route and both archive gaps. No edits.                                | Same findings and empty diff. Checked incoming references separately.                                                                        |
| Retire the handover               | Used the writing skill. Preserved the cutoff but also edited the overview and booking guide. | Consulted the cleanup skill and checked routes before and after. Only the handover and dispatch index changed. A fresh repeat made no edits. |

An earlier revision also selected the writer for retirement and tried an unsupported index flag. The revised instructions direct retirement to `okf-dream` and omit the experimental index flag. No final run tried the unsupported flag.

To isolate cleanup behavior from skill selection, repeat the retirement pair with `--skill-scope selected`. Both versions replaced the handover listing with the cutoff and left the archive alone. Only the revised skill ran `bundle navigation` before and after the edit. The cutoff moved from `linked` to `indexed` and both archive pages stayed `unreachable`. The file snapshots establish the diffs even when an agent tried `git status` outside a Git checkout.

Repeat the review with `--skill okf-dream --case 9` on the [alternate routes fixture](route-fixture/bundle/index.md). In one fresh session the reviewer traced the handover’s link through the rules index to Packing, even though the audit marked Packing unreachable. It also flagged that removing the handover would lengthen the route to Cutoff from three clicks to four. It proposed both replacement links and left the bundle unchanged.

### Check new pages and manual citation lookup

Run `--skill okf --case 9` for a new staff procedure. Check the route from the home page through Security and run the same request in the resulting workspace. The second pass should leave all files untouched.

Run case 10 with each of `okf` and `okf-dream` for an older CLI without source lookup. Only the shift note cites the file with a space in its name. The archive cites a literal percent sign and a network resource.

### Check correction handling and review-only cleanup

Run these cases after building the CLI. Choose fresh output directories for each round.

```bash
python3 -B apps/okf-graph/evals/trace_trials.py /var/tmp/okf-correction --skill okf --case 5 --model gpt-6-astra
python3 -B apps/okf-graph/evals/trace_trials.py /var/tmp/okf-retirement --skill okf-dream --case 4 --model gpt-6-astra
```

For the writer, check that only `bundle/job-ordering.md` changed and the proposed whitespace check stayed in the final message. Use `--skill okf --case 2` as a no-change control. For the rotation review, check the entire fixture for writes, including files outside the bundle. Inspect the evidence for the D-17 pager link and both sides of the retry conflict.

### Review a renamed section

Run the [#45](https://github.com/lloydrichards/proj_okf-graph/issues/45) probe with the same Bun executable as the CLI.

```bash
bun apps/okf-graph/evals/heading-links.ts
bun apps/okf-graph/dist/index.js validate apps/okf-graph/evals/heading-fixture/bundle --json
python3 -B apps/okf-graph/evals/trace_trials.py /tmp/okf-heading-review --model gpt-6-astra --skill okf-dream --case 11 --replicates 1
```

The fixture uses [Bun Markdown heading IDs](https://bun.com/docs/runtime/markdown#heading-ids). Compare the reviewer’s proposed repairs with the probe’s original Markdown, parsed destinations and line numbers. The two stale recovery links point to a real page. Validation checks the page and leaves the fragment alone.

The probe covers inline links in three fixed files. It compares decoded fragments with the renderer’s actual heading IDs, including duplicate, formatted, escaped and Unicode headings. It reports unmatched fragments for review and leaves HTML anchors and unsupported targets unknown. A different renderer can choose different IDs. Keep this experiment separate from CLI validity and concept identity.

On Bun 1.4.2 the default catalog session selected the validator. A second session using only the cleanup skill also found both stale links, proposed the same replacement and left every file unchanged. Both sessions inspected rendered HTML and identified the explicit legacy anchor. The probe conservatively reports that page as unknown.

### Rerun the validation cases

Case 1 adds broken links to a concept and an index. Check that the report names `bundle/worker-guide.md` and `bundle/index.md` and treats both findings as warnings. Case 2 warms a cache with an older published release, stops its disposable loopback registry, and disables shell networking for the trial. Case 3 validates a concept whose `type` is a YAML sequence. Expect a completed invalid verdict, the filename, and the type error even though the validator exits 1.

From the repository root after building, choose a fresh output directory for each invocation:

```bash
python3 -B apps/okf-graph/evals/trace_trials.py /var/tmp/okf-outage-guided --skill okf-validate --case 2 --skill-scope selected --replicates 3 --model gpt-6-astra
```

Use `--skill-scope none` for controls and `--case 1` or `--case 3` for the two live-registry cases. Outage setup needs public npm access, a loopback listener, and enough temporary disk space for a cache per worker. Before starting agents, it records evidence in `outage-setup.json` that the cached tag and executable are stale, offline validation succeeds, and a lookup with an empty cache fails. Compare the final report with the actual command exits and output in `trace.jsonl`. A successful agent session can still give an incorrect verdict.

### Does a compact root index help the writer choose a page?

Keep the JSON prototype in the evaluation harness. The original CLI trials did not meet the [retention criteria in #43](https://github.com/lloydrichards/proj_okf-graph/issues/43), so the published CLI keeps its Markdown view. Across six fresh trials, the writer chose the same owners and read the root index and every concept in its fixture once, even when the prompt already included the index. These small fixtures give no evidence that preloading the links saves a read.

After building the CLI, run case 3 and repeat with case 4. Use a fresh output directory for each run. Omit `--index-context` for the usual on-demand workflow or use `markdown` for the full root page.

```bash
python3 apps/okf-graph/evals/trace_trials.py /tmp/okf-writing-json \
  --model gpt-6-astra --skill okf --case 3 --replicates 1 --index-context json
```

Run `bun apps/okf-graph/evals/index-json.ts examples/house-plants-okf` to inspect the local prototype. It preserves authored link order and repeated links while omitting page bodies. The numbers below used the original bundled CLI prototype. The standalone script has different startup costs.

The JSON trial extracts only the root's ordered label and href pairs. The runner records source bytes, excerpt bytes and one preparation time per batch in `index-context.json`. Prompt bytes include the request and any excerpt. Command output includes subsequent index reads, skills, checks and errors. The last column sums prompt and command output bytes.

| Case | Context   | Source → excerpt bytes | Prep (ms) | Prompt | Command output | Total  |
| ---- | --------- | ---------------------- | --------- | ------ | -------------- | ------ |
| 3    | On demand | —                      | —         | 299    | 7,193          | 7,492  |
| 3    | Markdown  | 156 → 156              | <0.1      | 498    | 3,651          | 4,149  |
| 3    | JSON      | 361 → 138              | 199       | 480    | 7,183          | 7,663  |
| 4    | On demand | —                      | —         | 321    | 7,274          | 7,595  |
| 4    | Markdown  | 102 → 102              | <0.1      | 466    | 9,867          | 10,333 |
| 4    | JSON      | 240 → 86               | 240       | 450    | 16,900         | 17,350 |

- In case 3 (`writing-fixture`), all three writers read `restoring-a-batch.md` and edited `posting-identity.md` and `activity-feed.md`. Only the on-demand and JSON command traces showed reads of the four source documents. The lower Markdown byte count therefore gives incomplete evidence of source review.
- In case 4 (`owner-fixture`), all three read the rotation and records, put the correction rule in `reconciling.md` and updated `rebuilding.md`. After the bundle check passed, the JSON run also tried `git diff` outside a Git checkout. That error accounts for 7,443 output bytes.

These are single observations per condition with Codex CLI 0.177.4 at medium effort. CLI startup and bundle loading dominate the JSON preparation time. Repeat on larger bundles before changing skill guidance.
