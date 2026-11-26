# Done With Windows 10

**Windows 10 is ending. Your PC doesn't have to.**

A free, plain-English guide for anyone with a Windows 10 computer. Answer three questions and get your own step-by-step plan: upgrade to Windows 11 if your PC can, get the free extra year of security updates, or give the PC a new life with ChromeOS Flex or Linux Mint.

**Use it here: https://lifeboatlabs.github.io/done-with-windows-10/**

![The check in action: three questions, then a plan to follow in order, with a guide for each step](.github/demo.gif)

## Why this exists

- Around a billion PCs were still running Windows 10 at the end of 2025, and hundreds of millions of them can't meet Windows 11's requirements.
- Microsoft's Extended Security Updates for home PCs now end on **12 October 2027**. After that, those PCs get no security fixes.
- Analysts have estimated that up to 240 million PCs could end up as e-waste, even though most of them still work.

Most of those computers have years left in them. The options are free, but the instructions are scattered across Microsoft, Google and Linux Mint, and they're written for technical people. This puts them in one place, in plain words.

## What it does

- **The check:** three questions about what Windows Update says and what you use the PC for. The answer is a short, ordered plan with a "how to do it" link for each step.
- **The guides:** backing up your files, getting the extra year of updates, upgrading to Windows 11, trying ChromeOS Flex, trying Linux Mint, and starting a PC from a USB stick.
- **A shareable plan:** "Copy a link to this plan" puts your three answers in the link, so you can send it to whoever is helping you.

## Privacy

There's no server, no sign-in, no cookies and no analytics. The page's Content Security Policy sets `connect-src 'none'`, so it can't send anything anywhere, and a browser test checks that it never tries. Your answers stay in the page. If you copy a plan link, the answers are in the link itself, and nowhere else.

## Facts and sources

Every instruction was checked against the official sources on 26 November 2026, and each guide links to its source:
[Microsoft's Extended Security Updates page](https://www.microsoft.com/windows/extended-security-updates),
[Microsoft's Windows 11 install page](https://support.microsoft.com/windows/install-windows-11-e0edbbfb-cfc5-4011-868b-2ce77ac7c70e),
[Google's ChromeOS Flex installation guide](https://support.google.com/chromeosflex/answer/11552352) and
[the Linux Mint installation guide](https://linuxmint-installation-guide.readthedocs.io/en/latest/).
If something has changed, please [open an issue](https://github.com/LifeboatLabs/done-with-windows-10/issues).

## What's next

1. **This website** (now): the check and the guides.
2. **A free Windows app** that checks your PC for you and backs up your files to a USB stick.
3. **The big one:** switching a PC to Linux Mint from inside Windows, without a USB stick, keeping your files and keeping Windows as a way back.

Watch the repository to hear when each one is ready.

## Running it yourself

It's a static page with no build step and no dependencies: `index.html`, `styles.css`, `core.js` (the logic) and `app.js` (the page). Serve the folder with any web server, for example `python3 -m http.server`.

## Tests

- `node tests/unit.test.js`: the plan logic, the countdown, reading the computer type, and plan links. No dependencies.
- `python3 tests/e2e.py`: the whole check in real Chrome with [Playwright](https://playwright.dev/python/), on desktop and phone sizes, including a check that the page never contacts anything outside itself.

## Who made this

[Lifeboat Labs](https://lifeboatlabs.github.io/) makes free, open-source tools for when the tech you rely on stops being supported. Our first was [Done With To Do](https://github.com/LifeboatLabs/done-with-todo), for Microsoft To Do's shutdown.

This project was built with help from Claude, an AI made by Anthropic. Every instruction was checked against the official sources above.

For new tools and updates, follow Lifeboat Labs on [X](https://x.com/Lifeboat_labs) or [Reddit](https://www.reddit.com/user/Natural_Ad5072/).

If it helped you, you can [leave a tip](https://lifeboatlabs.github.io/tip/). It's never required.

Not affiliated with Microsoft, Google or Linux Mint. MIT licensed. The typeface is [Atkinson Hyperlegible Next](https://github.com/googlefonts/atkinson-hyperlegible-next), made by the Braille Institute for readers with low vision, used under the SIL Open Font License (see `FONT-LICENSE.txt`).
