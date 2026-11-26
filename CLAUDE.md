# Done With Windows 10: notes for Claude

A free, plain-English web page for people with Windows 10 PCs. Three questions give a personal
plan (Windows 11, the extra year of updates, ChromeOS Flex or Linux Mint), plus step-by-step guides.
Live at https://lifeboatlabs.github.io/done-with-windows-10/ (GitHub Pages, `main` branch).
Part of Lifeboat Labs (https://lifeboatlabs.github.io), same family as Done With To Do.

## Files
- `index.html`: the page, including all the guides. Its CSP has `connect-src 'none'`: the page
  never talks to anything. Keep it that way (a browser test checks).
- `core.js`: the logic (plan rules, countdown, computer detection, plan links). No browser APIs,
  so the unit tests load it in Node.
- `app.js`: the questions and the plan on the page. `styles.css`: the look, which is deliberately
  different from Done With To Do: a plan written out on squared notebook paper (ballpoint blue,
  red margin line, yellow highlighter on the deadline, red pen circle round the days left), in
  Atkinson Hyperlegible Next for older and low-vision readers. Its zero is slashed by design.

## Rules
- No build step, no dependencies, plain browser JavaScript. No inline scripts or styles (the CSP blocks them).
- When JS or CSS changes, bump `?v=N` in `index.html` and `core.VERSION` together (a unit test checks).
- Write for non-technical people: plain words, one action per step, say what to click.
- Every fact must come from an official source and each guide links to its source. When facts are
  re-checked, update the "checked on" dates in `index.html` and `README.md`.
- Never send anything to a server of ours; there isn't one.

## Facts that will change (re-check these)
- Extended Security Updates for home PCs end on 12 October 2027 (`core.ESU_END`). Microsoft has
  moved this date before (it was 13 October 2026 until June 2026).
- Linux Mint 22.3 is current; the next version (Linux Mint 27) is due around Christmas 2026 with a
  new installer, so the install step wording may need updating.
- Download links: Microsoft (Installation Assistant, PC Health Check), Google (certified models list,
  Chromebook Recovery Utility), linuxmint.com, etcher.balena.io.

## Roadmap
1. This website. 2. A Windows app that checks the PC and backs up files. 3. Switching to Linux Mint
from inside Windows without a USB stick, keeping files and Windows.

## Tests
`node tests/unit.test.js` (no dependencies) and `python3 tests/e2e.py` (Playwright, Chrome at
`/usr/bin/google-chrome` or the `CHROME` environment variable). Run both before pushing.

## Commits
Author commits as `LifeboatLabs <361480394+LifeboatLabs@users.noreply.github.com>`.
