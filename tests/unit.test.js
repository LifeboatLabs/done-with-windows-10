// Run with: node tests/unit.test.js   (no dependencies)
'use strict';
const assert = require('assert');
const path = require('path');
const core = require(path.join(__dirname, '..', 'core.js'));

let passed = 0;
const failures = [];
function test(name, fn) {
  try { fn(); passed++; } catch (e) { failures.push(name + '\n    ' + (e && e.message)); }
}
const ids = plan => plan.steps.map(s => s.id);

test('days left counts whole local days to 12 October 2027', () => {
  assert.strictEqual(core.ESU_END, '2027-10-12');
  assert.strictEqual(core.daysLeft(new Date(2026, 10, 26, 9, 30)), 320);
  assert.strictEqual(core.daysLeft(new Date(2026, 10, 26, 23, 59)), 320);
  assert.strictEqual(core.daysLeft(new Date(2027, 9, 11, 12)), 1);
  assert.strictEqual(core.daysLeft(new Date(2027, 9, 12, 8)), 0);
  assert.strictEqual(core.daysLeft(new Date(2028, 0, 1)), 0);
  // Across the clocks going forward (29 March 2027 in the UK) it still counts days, not hours
  assert.strictEqual(core.daysLeft(new Date(2027, 2, 27), '2027-03-30'), 3);
});

test('which computer: client hints tell Windows 10 from 11', () => {
  assert.strictEqual(core.whichComputer({ platform: 'Windows', platformVersion: '10.0.0' }), 'windows10');
  assert.strictEqual(core.whichComputer({ platform: 'Windows', platformVersion: '1.0.0' }), 'windows10');
  assert.strictEqual(core.whichComputer({ platform: 'Windows', platformVersion: '13.0.0' }), 'windows11');
  assert.strictEqual(core.whichComputer({ platform: 'Windows', platformVersion: '19.0.0' }), 'windows11');
  assert.strictEqual(core.whichComputer({ platform: 'Windows', platformVersion: '0.3.0' }), 'windows-old');
});

test('which computer: falls back to the user agent', () => {
  assert.strictEqual(core.whichComputer({ ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:140.0) Gecko/20100101 Firefox/140.0' }), 'windows');
  assert.strictEqual(core.whichComputer({ ua: 'Mozilla/5.0 (Windows NT 6.1; Win64; x64)' }), 'windows-old');
  assert.strictEqual(core.whichComputer({ ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)' }), 'phone');
  assert.strictEqual(core.whichComputer({ ua: 'Mozilla/5.0 (Linux; Android 16; Pixel 9)' }), 'phone');
  assert.strictEqual(core.whichComputer({ ua: 'x', platform: 'Android', mobile: true }), 'phone');
  assert.strictEqual(core.whichComputer({ ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)' }), 'mac');
  assert.strictEqual(core.whichComputer({ ua: 'Mozilla/5.0 (X11; CrOS x86_64 16181.0.0)' }), 'chromeos');
  assert.strictEqual(core.whichComputer({ ua: 'Mozilla/5.0 (X11; Linux x86_64)' }), 'linux');
  assert.strictEqual(core.whichComputer({}), 'unknown');
});

test('answers survive a round trip through a link, and junk is dropped', () => {
  const a = { w11: 'no', esu: 'enrol', uses: ['media', 'web', 'web', 'hacking'] };
  const q = core.encodeAnswers(a);
  assert.strictEqual(q, 'w11=no&esu=enrol&use=web,media');
  assert.deepStrictEqual(core.decodeAnswers('?' + q), { w11: 'no', esu: 'enrol', uses: ['web', 'media'] });
  assert.deepStrictEqual(core.decodeAnswers('w11=ready&esu=none'), { w11: 'ready', esu: 'none', uses: [] });
  assert.strictEqual(core.decodeAnswers(''), null);
  assert.strictEqual(core.decodeAnswers('?utm_source=x'), null);
  assert.strictEqual(core.decodeAnswers('?w11=maybe&esu=enrol'), null);
  assert.strictEqual(core.decodeAnswers('?w11=no&esu=%E0%A4%A'), null);
  assert.strictEqual(core.encodeAnswers({ w11: 'no' }), '');
});

test('plan: Windows 11 ready means back up, then upgrade, and no extra-year step', () => {
  const p = core.makePlan({ w11: 'ready', esu: 'enrol', uses: ['web'] });
  assert.deepStrictEqual(ids(p), ['backup', 'win11']);
  assert.ok(/Windows 11 for free/.test(p.headline));
  assert.ok(p.notes.some(n => /don.t need the extra year/.test(n)));
});

test('plan: meets the requirements but not offered yet points to the Installation Assistant', () => {
  const p = core.makePlan({ w11: 'wait', esu: 'enrolled', uses: [] });
  assert.deepStrictEqual(ids(p), ['backup', 'win11']);
  assert.ok(/Installation Assistant/.test(p.steps[1].title));
  assert.strictEqual(p.notes.length, 0);
});

test('plan: can\'t upgrade and only uses the web gets the extra year, a backup, then ChromeOS Flex', () => {
  const p = core.makePlan({ w11: 'no', esu: 'enrol', uses: ['web'] });
  assert.deepStrictEqual(ids(p), ['esu', 'backup', 'flex']);
  assert.ok(/ChromeOS Flex/.test(p.headline));
  assert.strictEqual(p.steps[2].guide, 'chromeos-flex');
  assert.ok(p.notes.some(n => /Linux Mint/.test(n)));
});

test('plan: documents and photos point to Linux Mint, with ChromeOS Flex as the other option', () => {
  const p = core.makePlan({ w11: 'no', esu: 'enrolled', uses: ['web', 'docs', 'media'] });
  assert.deepStrictEqual(ids(p), ['backup', 'mint']);
  assert.ok(/Linux Mint/.test(p.headline));
  assert.ok(/there.s time/.test(p.notes[0]));
  assert.ok(p.notes.some(n => /ChromeOS Flex/.test(n)));
});

test('plan: games mention ProtonDB and don\'t suggest ChromeOS Flex', () => {
  const p = core.makePlan({ w11: 'no', esu: 'enrolled', uses: ['games'] });
  assert.deepStrictEqual(ids(p), ['backup', 'mint']);
  assert.ok(/ProtonDB/.test(p.steps[1].text));
  assert.ok(!p.notes.some(n => /ChromeOS Flex/.test(n)));
});

test('plan: a Windows-only program keeps Windows for now', () => {
  const p = core.makePlan({ w11: 'no', esu: 'none', uses: ['web', 'winonly'] });
  assert.deepStrictEqual(ids(p), ['esu', 'backup', 'keep-windows']);
  assert.ok(/install all the updates/i.test(p.steps[0].text));
  assert.ok(p.notes.some(n => /alongside Windows/.test(n)));
});

test('plan: not sure about Windows 11 starts with PC Health Check, then the fallback', () => {
  const p = core.makePlan({ w11: 'unknown', esu: 'enrol', uses: ['docs'] });
  assert.deepStrictEqual(ids(p), ['esu', 'backup', 'healthcheck', 'mint']);
  assert.ok(/^If it can.t: /.test(p.steps[3].title));
  assert.ok(/find out/.test(p.headline));
});

test('plan: no uses ticked still gives a full plan', () => {
  const p = core.makePlan({ w11: 'no', esu: 'none', uses: [] });
  assert.deepStrictEqual(ids(p), ['esu', 'backup', 'mint']);
  assert.ok(p.headline);
});

test('plan: every step links to a guide that exists on the page', () => {
  const fs = require('fs');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const combos = [];
  core.W11.forEach(w => core.ESU.forEach(e => [[], ['web'], ['docs'], ['games'], ['winonly'], ['web', 'media']].forEach(u => combos.push({ w11: w, esu: e, uses: u }))));
  combos.forEach(a => {
    const p = core.makePlan(a);
    assert.ok(p && p.headline && p.steps.length >= 2, JSON.stringify(a));
    p.steps.forEach(s => assert.ok(html.includes('id="' + s.guide + '"'), 'missing guide ' + s.guide));
  });
  assert.strictEqual(core.makePlan({ w11: 'no' }), null);
});

test('the page and the logic agree on the version and the dates', () => {
  const fs = require('fs');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const versions = html.match(/\?v=(\d+)/g).map(v => v.slice(3));
  assert.ok(versions.length >= 3 && versions.every(v => v === core.VERSION), 'asset versions ' + versions + ' vs core ' + core.VERSION);
  assert.ok(html.includes('12&nbsp;October&nbsp;2027'));
  assert.ok(html.includes('14&nbsp;October&nbsp;2025'));
});

console.log(passed + ' passed' + (failures.length ? ', ' + failures.length + ' failed' : ''));
failures.forEach(f => console.log('FAIL ' + f));
process.exit(failures.length ? 1 : 0);
