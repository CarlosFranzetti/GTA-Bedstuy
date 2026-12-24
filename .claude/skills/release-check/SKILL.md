---
name: release-check
description: Run the lead's full pre-deploy check of GTA Bed-Stuy on one commit (typecheck, hosted and single-file builds with the 12 MB limit, the desktop-app web check, four boots, every test folder) on a frozen copy, and record the commit as checked so the deploy guard lets it go live. Use before any deploying push, or when the owner asks whether the tree is safe to deploy.
---

# Release check

1. Make sure the work to check is committed (work-in-progress message is fine).
2. Run it in the background; it takes 20 to 40 minutes on this box and must not share the machine with heavy lane jobs:

   ```bash
   scripts/dev/release-check.sh            # checks HEAD
   scripts/dev/release-check.sh <commit>   # checks another commit
   ```

   It works on a detached worktree under `/tmp/release-check-<sha>` (or `$RELEASE_OUT`), so lanes may keep editing.
3. Read the printed summary. "RESULT: CLEAN" means every step exited 0 and the single file is under 12,000,000 bytes;
   the commit is then written to `$(git rev-parse --git-common-dir)/release-ok`, which `.claude/hooks/guard-push.sh`
   requires before a deploying push of `master`.
4. Report to the owner what the summary says, folder by folder, and what it does not cover: anything heard, a real phone,
   medium and high tiers, hands on keys. Never report frames per second.

A later commit that changes only documents (`*.md`, `docs/`) is still covered by the check of its ancestor.
