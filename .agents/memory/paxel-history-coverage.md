---
name: Paxel history coverage
description: Full-history reporting requires both Git coverage and correctly attributed agent transcripts.
---

Verify Git commit selection separately from agent transcript availability before claiming Paxel captured the entire development history. Do not use an unrestricted all-project upload to bypass a failed repository-scoped transcript match.

**Why:** A scoped run can have complete local Git history but no matching agent sessions. A remote Cursor connection does not establish that its full historical transcripts are available on the remote box.

**How to apply:** Check transcript coverage and repository attribution first. Use no date cutoff for full-history requests and allow headroom in the commit limit: automatic checkpoints can increase the branch count, causing a previously exact cap to exclude the oldest commits. Distinguish verified local selection from a completed Paxel analysis/upload.

For MarginMix, the requested reporting workflow is Replit-only, using authentic Replit Agent JSONL and a Replit Agent ingestion or import path. Cursor transcripts are not a substitute for the Replit development history.

**Why:** The user explicitly requested these three components.

**How to apply:** Verify a real historical Replit Agent export source and a supported Paxel import format before implementing an adapter or claiming complete coverage. Never synthesize missing session history from commits or relabel another agent's sessions.

Paxel's private GitHub transcript store needs authentication available to Git or the `gh` CLI on the machine that runs Paxel. A Replit GitHub integration API connection is not automatically available to shell commands or Paxel's Git transport.

**Why:** Replit's GitHub connector proxies API requests, while Paxel's store probe and push use Git and the GitHub CLI on the remote box.

**How to apply:** Check `gh auth status --hostname github.com` and Paxel's `status` output on the target box. If it has no GitHub.com login or Git credential for the private store, request an interactive supported login there; never extract or copy connector credentials into project files.
