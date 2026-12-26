---
name: verify-phosphene
description: Verify Phosphene’s generated style guide and consumer updates. Use when changing design tokens, preview controls, adapters, or CLI installation and sync behavior.
---

# Verify Phosphene

From the project root, run `nix develop -c npm test` first. This checks generated files against the current sources. For an intentional token change, review the diff and follow the [build workflow](../../../README.md#change-a-decision-once). Running preview first regenerates files and can hide stale output.

## Preview and installation

For preview interactions, shared token changes or Obsidian installation, run this example from the project root. It needs Chromium on PATH (or an absolute `CHROMIUM` path) and npm access to cached or downloadable `playwright-core@1.61.1`. The helper installs the browser driver only in scratch space.

```sh
nix develop -c env TMPDIR=/tmp node .agents/skills/verify-phosphene/verify.mjs
```

Inspect the printed evidence directory. Keep `run.txt` and the relevant before and after PNGs together. Require a zero exit, the final PASS line and the following observations.

- The browser URL and response hash match the fresh scratch build. Clicking Website, Waybar, Ghostty, GTK, Session and Obsidian selects exactly one corresponding visible sample. Inspect the changed surface for clipping and unexpected visual differences.
- In the scratch copy the note changes from black to void. The selected tab and breadcrumb follow it while the surrounding sidebar and strip stay fixed. The example pins the approved colors. Revisit those expectations only for an intentional change to this baseline.
- The real CLI reports drift, installs the new theme, then reports a clean diff. The helper compares the vault files and backup directly. A simulated local edit must survive a rejected install.

The helper removes its temporary checkout, npm dependency and vault on exit. Evidence remains under /tmp outside the Nix shell. On a failure inspect the last action and rerun from the root after fixing the cause. Report evidence paths and any unverified states.

## Other targets

For website, Ghostty, GTK or Waybar output, follow the [consumer checks](../../../README.md#consumers) for the affected target. Use a disposable consumer for write tests. A clean diff verifies file equality only. Check the actual host separately for rendering changes, including editor and reading modes in Obsidian, browser routes and cards on the consumer website, ANSI colors, cursor and selection in Ghostty at the configured opacity, the selected filename in Thunar and slider states in Volume Control for GTK, or the loaded stylesheet and evaluated config on Waybar. Keep live installation separate from verification.

For lock and login screens, use the [isolated session checks](../../../README.md#session). Verify the packaged theme and stylesheet separately from the static browser example.
