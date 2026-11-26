/*
 * Done With Windows 10: the plain logic behind the page, shared with the tests.
 * No browser APIs in here, so `node tests/unit.test.js` can load it directly.
 */
(function (root) {
  'use strict';

  var core = {};

  core.VERSION = '1';

  /** Last day of Microsoft's Extended Security Updates for home PCs (extended in June 2026). */
  core.ESU_END = '2027-10-12';
  /** The day free support for Windows 10 ended. */
  core.SUPPORT_ENDED = '2025-10-14';

  core.W11 = ['ready', 'wait', 'no', 'unknown'];
  core.ESU = ['enrolled', 'enrol', 'none'];
  core.USES = ['web', 'docs', 'media', 'games', 'winonly'];

  function localDay(iso) {
    var p = iso.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  /** Whole days from `now` until `endIso` (local dates). 0 on the day itself and after it. */
  core.daysLeft = function (now, endIso) {
    var end = localDay(endIso || core.ESU_END);
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.max(0, Math.round((end - today) / 86400000));
  };

  /**
   * What kind of computer this page is open on, from what the browser tells us.
   * info: { ua, platform, platformVersion, mobile } (platform fields come from User-Agent Client Hints).
   * Returns windows10, windows11, windows (10 or 11, can't tell), windows-old, phone, mac, chromeos, linux or unknown.
   */
  core.whichComputer = function (info) {
    info = info || {};
    var ua = info.ua || '';
    if (info.mobile || /Android|iPhone|iPad|iPod/i.test(ua)) return 'phone';
    if (/Windows/i.test(info.platform || '') && info.platformVersion) {
      // Microsoft: platformVersion 13 and up is Windows 11, 1 to 10 is Windows 10, 0.x is older.
      var major = parseInt(String(info.platformVersion).split('.')[0], 10);
      if (major >= 13) return 'windows11';
      if (major >= 1) return 'windows10';
      return 'windows-old';
    }
    if (/Windows NT 10/i.test(ua)) return 'windows';
    if (/Windows/i.test(ua)) return 'windows-old';
    if (/CrOS/i.test(ua)) return 'chromeos';
    if (/Macintosh|Mac OS X/i.test(ua)) return 'mac';
    if (/Linux/i.test(ua)) return 'linux';
    return 'unknown';
  };

  /** Keep only answers we know about. Returns null if the two required answers are missing. */
  core.cleanAnswers = function (a) {
    if (!a || core.W11.indexOf(a.w11) < 0 || core.ESU.indexOf(a.esu) < 0) return null;
    var seen = {};
    var uses = (a.uses || []).filter(function (u) {
      if (core.USES.indexOf(u) < 0 || seen[u]) return false;
      seen[u] = true;
      return true;
    });
    uses.sort(function (x, y) { return core.USES.indexOf(x) - core.USES.indexOf(y); });
    return { w11: a.w11, esu: a.esu, uses: uses };
  };

  /** Answers as a short query string, so a plan can be shared as a link. */
  core.encodeAnswers = function (a) {
    a = core.cleanAnswers(a);
    if (!a) return '';
    var q = 'w11=' + a.w11 + '&esu=' + a.esu;
    if (a.uses.length) q += '&use=' + a.uses.join(',');
    return q;
  };

  /** The reverse of encodeAnswers. Accepts "?w11=..." or "w11=...". Returns null if it isn't a plan. */
  core.decodeAnswers = function (search) {
    var s = String(search || '').replace(/^\?/, '');
    if (!s) return null;
    var out = {};
    s.split('&').forEach(function (pair) {
      var i = pair.indexOf('=');
      if (i < 0) return;
      var k = pair.slice(0, i);
      var v;
      try { v = decodeURIComponent(pair.slice(i + 1).replace(/\+/g, ' ')); } catch (e) { return; }
      if (k === 'w11' || k === 'esu') out[k] = v;
      if (k === 'use') out.uses = v ? v.split(',') : [];
    });
    return core.cleanAnswers(out);
  };

  var END_TEXT = '12 October 2027';

  /**
   * Turn the three answers into a plan.
   * Returns { headline, steps: [{ id, guide, title, text }], notes: [text] }.
   * Each step's `guide` is the id of the guide section on the page.
   */
  core.makePlan = function (answers) {
    var a = core.cleanAnswers(answers);
    if (!a) return null;
    var has = function (u) { return a.uses.indexOf(u) >= 0; };
    var canUpgrade = a.w11 === 'ready' || a.w11 === 'wait';
    var steps = [];
    var notes = [];

    // 1. Stay protected now, unless they're about to move to Windows 11 anyway.
    if (!canUpgrade && a.esu === 'enrol') {
      steps.push({
        id: 'esu', guide: 'extra-year', title: 'Get the free extra year of updates',
        text: 'Click Enrol now and pick a free option. It keeps your PC safe until ' + END_TEXT + ', while you decide what to do next.'
      });
    } else if (!canUpgrade && a.esu === 'none') {
      steps.push({
        id: 'esu', guide: 'extra-year', title: 'Get the free extra year of updates',
        text: 'Your PC may not be getting security fixes at the moment. Install all the updates Windows offers, then look for Enrol now. Do this first: it only takes a few minutes.'
      });
    }

    // 2. A copy of their files before anything changes.
    steps.push({
      id: 'backup', guide: 'back-up', title: 'Back up your files',
      text: canUpgrade
        ? 'Upgrading keeps your files, but a copy on a USB stick means nothing can go wrong.'
        : 'Do this before you try anything new. All you need is a USB stick or an external drive.'
    });

    // 3. The way forward.
    var headline;
    if (a.w11 === 'ready') {
      headline = 'Good news: your PC can have Windows 11 for free.';
      steps.push({
        id: 'win11', guide: 'windows-11', title: 'Upgrade to Windows 11',
        text: 'Click Download and install in Windows Update. It’s free, and your files and programs stay where they are.'
      });
    } else if (a.w11 === 'wait') {
      headline = 'Good news: your PC can run Windows 11, and you don’t have to wait.';
      steps.push({
        id: 'win11', guide: 'windows-11', title: 'Upgrade to Windows 11 with Microsoft’s Installation Assistant',
        text: 'Your PC can run Windows 11; it just hasn’t been offered yet. Microsoft’s own tool does the same upgrade today.'
      });
    } else {
      var prefix = '';
      if (a.w11 === 'unknown') {
        steps.push({
          id: 'healthcheck', guide: 'windows-11', title: 'Find out if your PC can run Windows 11',
          text: 'Microsoft’s free PC Health Check app tells you in a minute. If it can, upgrade: it’s the easiest option. If it can’t, carry on with the next step.'
        });
        prefix = 'If it can’t: ';
      }
      var mintText = 'A free system that looks a lot like Windows and runs well on older PCs. It opens Word and Excel files. Try it from a USB stick first, and keep Windows alongside it if you like.';
      if (has('games')) mintText += ' Many Steam games work too. Check yours on ProtonDB first, because some games with anti-cheat don’t.';
      var flexText = 'Google’s free system turns your PC into something like a Chromebook: simple, quick and made for the web. Try it from a USB stick before you install anything.';

      if (has('winonly')) {
        headline = a.w11 === 'unknown'
          ? 'First, let’s find out if your PC can run Windows 11.'
          : 'Keep Windows for that one program, and stay safe while you plan.';
        steps.push({
          id: 'keep-windows', guide: 'extra-year', title: prefix + 'Keep Windows for that program, for now',
          text: 'With the extra year of updates it’s safe to use until ' + END_TEXT + '. Before then, check whether the program has a version that works in a web browser or on Linux. If it doesn’t, you’ll need a PC that can run Windows 11 for it.'
        });
        notes.push('For everything else, Linux Mint can sit alongside Windows on the same PC. You pick which one to use when it starts.');
      } else if (a.uses.length && a.uses.every(function (u) { return u === 'web'; })) {
        headline = a.w11 === 'unknown'
          ? 'First, let’s find out if your PC can run Windows 11.'
          : 'Your PC isn’t finished. ChromeOS Flex looks like the best fit.';
        steps.push({ id: 'flex', guide: 'chromeos-flex', title: prefix + 'Try ChromeOS Flex', text: flexText });
        notes.push('Linux Mint is a good choice too, if you’d like a full desktop with programs as well as the web.');
      } else {
        headline = a.w11 === 'unknown'
          ? 'First, let’s find out if your PC can run Windows 11.'
          : 'Your PC isn’t finished. Linux Mint looks like the best fit.';
        steps.push({ id: 'mint', guide: 'linux-mint', title: prefix + 'Try Linux Mint', text: mintText });
        if (!has('games')) notes.push('ChromeOS Flex is a good choice too, if you’re happy doing everything in a web browser, including documents in Google Docs or Microsoft 365 online.');
      }
    }

    if (a.esu === 'enrolled' && !canUpgrade) {
      notes.unshift('You’re getting security updates until ' + END_TEXT + ', so there’s time. Don’t leave it to the last week, though.');
    }
    if (canUpgrade && a.esu !== 'enrolled') {
      notes.push('Once you’re on Windows 11 you don’t need the extra year of Windows 10 updates. If you can’t upgrade straight away, get the extra year in the meantime.');
    }

    return { headline: headline, steps: steps, notes: notes };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = core;
  else root.DWW10 = core;
})(this);
