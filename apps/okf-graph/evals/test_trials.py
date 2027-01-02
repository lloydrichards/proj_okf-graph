"""Offline checks for the built CLI and the trial grader."""

import json
from pathlib import Path
import subprocess
import tempfile
import unittest

from trace_trials import APP, ROOT, SKILLS, check_changes, snapshot


class TrialChecks(unittest.TestCase):
    def test_packaged_skills_match_their_sources(self):
        for name in ("okf", "okf-validate", "okf-dream"):
            with self.subTest(skill=name):
                actual = subprocess.check_output(["bun", APP / "dist/index.js", "skill", "read", name])
                self.assertEqual(actual, (SKILLS / name / "SKILL.md").read_bytes())

    def test_review_catches_additions_deletions_and_edits_outside_the_bundle(self):
        before = {Path("bundle/note.md"): b"note", Path("policy.md"): b"decision"}
        after = {Path("bundle/new.md"): b"", Path("policy.md"): b"edited"}
        review = {"read_only": True}
        self.assertEqual(check_changes(review, before, before), [])
        self.assertEqual(len(check_changes(review, before, after)), 3)
        self.assertEqual(check_changes({}, before, after), [])

    def test_review_detects_identical_content_symlink_and_dangling_link(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            note = root / "note.md"
            note.write_bytes(b"text")
            (root / "other.md").write_bytes(b"text")
            before = snapshot(root)
            note.unlink()
            note.symlink_to("other.md")
            (root / "missing").symlink_to("absent")
            after = snapshot(root)
            self.assertEqual(after[Path("note.md")], "other.md")
            self.assertEqual(after[Path("missing")], "absent")
            self.assertEqual(len(check_changes({"read_only": True}, before, after)), 2)

    def test_move_requires_both_citations_and_preserves_everything_else(self):
        cases = json.loads((SKILLS / "okf/evals/evals.json").read_text())["evals"]
        move = next(case for case in cases if case["id"] == 7)
        before = snapshot(ROOT / move["files"][0])
        queue = Path("bundle/queue.md")
        opening = Path("bundle/guides/opening.md")
        after = before.copy()
        after[queue] = before[queue].replace(b"legacy/routing.md", b"records/queue.md")
        self.assertTrue(check_changes(move, before, after))
        after[opening] = before[opening].replace(b"legacy/routing.md", b"records/queue.md")
        self.assertEqual(check_changes(move, before, after), [])
        for path, lost in [(queue, b"#order"), (opening, b"id: queue"),
                           (Path("bundle/restore.md"), b"archive/routing.md")]:
            with self.subTest(lost=lost):
                damaged = {**after, path: after[path].replace(lost, b"")}
                self.assertTrue(check_changes(move, before, damaged))


if __name__ == "__main__":
    unittest.main()
