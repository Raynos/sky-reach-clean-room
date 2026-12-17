// Live portrait review from the rendered view and visible HUD.
// node tools/playtest/hud-review.mjs http://127.0.0.1:5394/ /tmp/hud-review [seconds]
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { appendFile, mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { setTimeout as wait } from 'node:timers/promises';
import { browserUrlAsync, closeSession, connect } from '../media/cdp.mjs';

const [address, folder, duration = '300'] = process.argv.slice(2);
const url = new URL(address);
const seconds = Number(duration);
assert(url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && url.port, 'Use a private loopback build');
assert(!url.search && !url.hash && !url.username && !url.password, 'Open the ordinary title URL');
assert(folder && Number.isFinite(seconds) && seconds > 0, 'Supply a fresh evidence directory and optionally a duration in seconds');

const output = resolve(folder);
await mkdir(output, { recursive: true });
await writeFile(join(output, 'review.json'), JSON.stringify({ url: url.href, seconds, width: 402, height: 874, dpr: 2 }, null, 2) + '\n', { flag: 'wx' });
for (const key of ['AGENT_BROWSER_RESTORE', 'AGENT_BROWSER_RESTORE_SAVE', 'AGENT_BROWSER_INIT_SCRIPTS', 'AGENT_BROWSER_SESSION_NAME']) delete process.env[key];
process.env.AGENT_BROWSER_PROFILE = await mkdtemp(join(output, 'profile-'));
process.env.AGENT_BROWSER_IDLE_TIMEOUT_MS = String((seconds + 900) * 1000);

const session = `sky-hud-${randomUUID()}`;
const W = 402, H = 874;
let page, reader, cutoff, began, expired = false, frame = 0;
const started = performance.now();

async function record(detail) {
  const now = performance.now();
  const row = { elapsedMs: Math.round(now - started), playMs: began === undefined ? null : Math.round(now - began), ...detail };
  await appendFile(join(output, 'touch.ndjson'), JSON.stringify(row) + '\n');
}

async function screen(label = 'screen') {
  const file = join(output, `${String(++frame).padStart(3, '0')}-${label}.jpg`);
  const capturedMs = began === undefined ? null : Math.round(performance.now() - began);
  await writeFile(file, await page.shot(W, H, .75, 88));
  const hud = await page.eval(`Array.from(document.querySelectorAll('.tt-btn, .tracker, .hapcard, .waypoint, .prompt, .dialog, .banner.show, .note.show, .hint.show'))
    .filter(e => e.offsetWidth && e.offsetHeight && !e.closest('.hidden') && getComputedStyle(e).visibility === 'visible')
    .map(e => ({ class: e.className, text: e.innerText.trim(), rect: e.getBoundingClientRect().toJSON() }))`);
  await record({ action: label, file, capturedMs, hud });
  console.log(file);
  for (const { text } of hud) if (text) console.log(text.replace(/\s+/g, ' '));
}

async function touch(type, x, y) {
  const touchPoints = type === 'touchEnd' ? [] : [{ x: Math.round(x), y: Math.round(y), id: 1 }];
  await record({ action: type, touchPoints });
  await page.send('Input.dispatchTouchEvent', { type, touchPoints });
}

function within(ms) {
  const remaining = began === undefined ? Infinity : began + seconds * 1000 - performance.now();
  return wait(Math.max(0, Math.min(ms, remaining)));
}

async function press(x, y, ms) {
  await touch('touchStart', x, y);
  await within(ms);
  await touch('touchEnd');
}

async function drag(x, y, dx, dy, ms) {
  await touch('touchStart', x, y);
  for (let i = 1; i <= 4 && !expired; i++) {
    await touch('touchMove', x + dx * i / 4, y + dy * i / 4);
    await within(16);
  }
  await within(ms);
  await touch('touchEnd');
}

function visibleButton(selector, index = 0, beginning = false) {
  return page.eval(`(() => {
    const nodes = Array.from(document.querySelectorAll(${JSON.stringify(selector)}));
    const visible = nodes.flatMap(e => {
      const rect = e.getBoundingClientRect();
      const text = e.innerText.trim();
      if (!rect.width || !rect.height || e.closest('.hidden')) return [];
      if (${beginning} && !/^(new|begin|start)/i.test(text)) return [];
      const x = rect.x + rect.width / 2, y = rect.y + rect.height / 2;
      return e.contains(document.elementFromPoint(x, y)) ? [{ x, y, text }] : [];
    });
    return visible[${index}] ?? null;
  })()`);
}

function help() {
  console.log('begin | screen | tap x y [ms] | button selector [index] | walk dx dy ms | look dx dy ms | repeat x y count [interval] | wait ms | quit');
}

try {
  page = await connect(await browserUrlAsync(session));
  await page.viewport(W, H, 2);
  await page.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await page.open(url.href);
  reader = createInterface({ input: process.stdin, output: process.stdout, terminal: false });
  help();
  await screen('title');
  for await (const line of reader) {
    if (expired) break;
    const [action, ...args] = line.trim().split(/\s+/);
    if (action === 'quit') break;
    const [a, b, c, d] = args.map(Number);
    if (action === 'begin') {
      if (began !== undefined) continue;
      const button = await visibleButton('.tt-btn', 0, true);
      if (!button) { console.log('Wait for the visible Begin button.'); continue; }
      began = performance.now();
      cutoff = setTimeout(() => { expired = true; reader.close(); }, seconds * 1000);
      await record({ action, text: button.text });
      await press(button.x, button.y, 65);
    } else if (action === 'tap') {
      if (![a, b].every(Number.isFinite)) continue;
      await press(a, b, c || 65);
    } else if (action === 'button') {
      const index = Number(args[1] ?? 0);
      if (!args[0] || !Number.isInteger(index) || index < 0) continue;
      const button = await visibleButton(args[0], index);
      if (button) await press(button.x, button.y, 65);
      await record({ action, selector: args[0], button });
    } else if (action === 'walk' || action === 'look') {
      if (![a, b, c].every(Number.isFinite)) continue;
      await drag(action === 'walk' ? 92 : 295, action === 'walk' ? H - 128 : 357, a, b, c);
    } else if (action === 'repeat') {
      if (![a, b, c].every(Number.isFinite)) continue;
      for (let i = 0; i < c && !expired; i++) { await press(a, b, 65); await within(d || 230); }
    } else if (action === 'wait') {
      if (!Number.isFinite(a)) continue;
      await within(a);
    } else if (action !== 'screen') {
      help();
      continue;
    }
    if (action !== 'screen') await record({ action: 'command', command: line });
    if (expired) break;
    await within(140);
    if (!expired) await screen();
  }
  await screen(expired ? 'cutoff' : 'stopped');
} finally {
  clearTimeout(cutoff);
  reader?.close();
  page?.close();
  await closeSession(session);
}
