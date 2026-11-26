/*
 * Done With Windows 10: the page. Three questions, one plan, no server.
 * Answers only ever live in this page and, if someone copies the plan link, in that link.
 */
(function () {
  'use strict';

  var core = window.DWW10;
  var STEPS = ['q-w11', 'q-esu', 'q-use'];
  var current = 0;

  function $(id) { return document.getElementById(id); }

  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  // ------------------------------------------------------------ the countdown

  function renderCountdown() {
    var n = core.daysLeft(new Date());
    var el = $('days-left');
    if (n > 0) {
      el.textContent = plural(n, 'day');
    } else {
      $('deadline-title').textContent = 'Security updates for Windows 10 home PCs ended on 12 October 2027';
      $('deadline-text').textContent = 'Windows 10 PCs no longer get security fixes. Moving to Windows 11, ChromeOS Flex or Linux Mint keeps your PC safe to use.';
    }
  }

  // ------------------------------------------------------------ which computer is this?

  var COMPUTER_NOTES = {
    windows10: 'It looks like this computer has Windows 10, so you’re in the right place.',
    windows11: 'It looks like this computer already has Windows 11. If you’re asking about a different PC, answer for that one.',
    'windows-old': 'It looks like this computer has a version of Windows older than Windows 10. This guide is about Windows 10, but ChromeOS Flex and Linux Mint work on many older PCs too.',
    phone: 'You’re on a phone or tablet. That’s fine: answer the questions about the Windows 10 PC.',
    mac: 'Answer the questions about the Windows 10 PC you’re asking about.',
    chromeos: 'Answer the questions about the Windows 10 PC you’re asking about.',
    linux: 'Answer the questions about the Windows 10 PC you’re asking about.'
  };

  function showComputerNote(kind) {
    var text = COMPUTER_NOTES[kind];
    var el = $('computer-note');
    if (text) { el.textContent = text; el.hidden = false; }
  }

  function detectComputer() {
    var ua = navigator.userAgent || '';
    var uad = navigator.userAgentData;
    if (uad && typeof uad.getHighEntropyValues === 'function') {
      uad.getHighEntropyValues(['platformVersion']).then(function (v) {
        showComputerNote(core.whichComputer({ ua: ua, platform: uad.platform, platformVersion: v.platformVersion, mobile: uad.mobile }));
      }, function () {
        showComputerNote(core.whichComputer({ ua: ua }));
      });
    } else {
      showComputerNote(core.whichComputer({ ua: ua }));
    }
  }

  // ------------------------------------------------------------ the questions

  function showStep(i, focus) {
    current = i;
    STEPS.forEach(function (id, n) { $(id).hidden = n !== i; });
    $('check-progress').textContent = 'Question ' + (i + 1) + ' of ' + STEPS.length;
    $('check-error').textContent = '';
    if (focus) $(STEPS[i]).querySelector('legend').focus();
  }

  function checked(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }

  function readAnswers() {
    var uses = Array.prototype.map.call(document.querySelectorAll('input[name="use"]:checked'), function (el) { return el.value; });
    return { w11: checked('w11'), esu: checked('esu'), uses: uses };
  }

  function fillAnswers(a) {
    Array.prototype.forEach.call(document.querySelectorAll('#check-form input'), function (el) {
      if (el.name === 'w11') el.checked = el.value === a.w11;
      if (el.name === 'esu') el.checked = el.value === a.esu;
      if (el.name === 'use') el.checked = a.uses.indexOf(el.value) >= 0;
    });
  }

  function next() {
    var name = current === 0 ? 'w11' : current === 1 ? 'esu' : '';
    if (name && !checked(name)) {
      $('check-error').textContent = 'Choose one answer to carry on.';
      return;
    }
    if (current < STEPS.length - 1) showStep(current + 1, true);
    else finish();
  }

  function back() {
    if (current > 0) showStep(current - 1, true);
  }

  // ------------------------------------------------------------ the plan

  function renderPlan(a) {
    var plan = core.makePlan(a);
    if (!plan) return false;
    $('plan-title').textContent = plan.headline;
    var list = $('plan-steps');
    list.textContent = '';
    plan.steps.forEach(function (s) {
      var li = document.createElement('li');
      li.setAttribute('data-step', s.id);
      var h = document.createElement('h3');
      h.textContent = s.title;
      var p = document.createElement('p');
      p.textContent = s.text;
      var link = document.createElement('a');
      link.href = '#' + s.guide;
      link.textContent = 'How to do it';
      li.appendChild(h);
      li.appendChild(p);
      li.appendChild(link);
      list.appendChild(li);
    });
    var notes = $('plan-notes');
    notes.textContent = '';
    plan.notes.forEach(function (n) {
      var li = document.createElement('li');
      li.textContent = n;
      notes.appendChild(li);
    });
    notes.hidden = !plan.notes.length;
    $('plan-copy-status').textContent = '';
    $('check-form').hidden = true;
    $('check-progress').hidden = true;
    $('plan').hidden = false;
    return true;
  }

  function finish() {
    var a = core.cleanAnswers(readAnswers());
    if (!a) { $('check-error').textContent = 'Something went wrong. Please start again.'; return; }
    renderPlan(a);
    try { history.replaceState(null, '', '?' + core.encodeAnswers(a) + '#plan'); } catch (e) { /* file:// or sandboxed */ }
    $('plan').focus();
  }

  function restart() {
    fillAnswers({ w11: '', esu: '', uses: [] });
    $('plan').hidden = true;
    $('check-form').hidden = false;
    $('check-progress').hidden = false;
    try { history.replaceState(null, '', location.pathname + '#check'); } catch (e) { /* ignore */ }
    showStep(0, true);
  }

  function copyLink() {
    var url = location.href;
    var status = $('plan-copy-status');
    var done = function () { status.textContent = 'Link copied. Send it to anyone who’s helping you.'; };
    var manual = function () {
      var box = $('plan-link');
      box.value = url;
      box.hidden = false;
      box.focus();
      box.select();
      status.textContent = 'Copy this link to share your plan.';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, manual);
    else manual();
  }

  // ------------------------------------------------------------ start

  function init() {
    renderCountdown();
    detectComputer();

    $('check-form').addEventListener('submit', function (e) { e.preventDefault(); next(); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-back]'), function (b) {
      b.addEventListener('click', back);
    });
    $('plan-copy').addEventListener('click', copyLink);
    $('plan-restart').addEventListener('click', restart);

    var shared = core.decodeAnswers(location.search);
    if (shared) {
      fillAnswers(shared);
      renderPlan(shared);
      if (location.hash === '#plan') $('plan').scrollIntoView();
    } else {
      showStep(0, false);
    }
    document.documentElement.classList.add('js');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
