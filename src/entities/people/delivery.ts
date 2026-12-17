import { damp, smoothstep } from '../../util/noise';

interface Beat {
  at: number;
  open: number;
  spread: number;
  weight: number;
}

interface Phrase {
  start: number;
  end: number;
  tilt: number;
  lift: number;
  nod: number;
  point: number;
}

/** A silent reading of the actual text. Vowels part the lips, labials
 * close them, punctuation leaves time for a look or a breath. Compile
 * once as the player turns a page, never while drawing the character. */
function read(line: string, speed: number) {
  const beats: Beat[] = [];
  const phrases: Phrase[] = [];
  let clock = .06;
  for (const part of line.match(/[^.,!?;:…—]+[.,!?;:…—]*/g) ?? []) {
    const words = part.trim().match(/[a-z’']+|[0-9]+/gi);
    if (!words) continue;
    const start = clock;
    for (const word of words) {
      const lower = word.toLowerCase();
      const time = Math.max(.115, .044 * (lower.length + 1)) / speed;
      const stress = Math.min(1, .5 + .073 * lower.length + (word[0] !== lower[0] ? .12 : 0));
      let struck = false;
      for (const token of lower.matchAll(/[aeiouy]+|[bmp]|[0-9]+/g)) {
        const v = token[0][0];
        const at = clock + time * ((token.index ?? 0) + token[0].length * .5) / lower.length;
        if (/[bmp]/.test(v)) {
          beats.push({ at, open: 0, spread: 0, weight: 0 });
        } else {
          const round = /[ou]/.test(v), bright = /[eiy]/.test(v);
          beats.push({
            at, open: (round ? .75 : bright ? .5 : 1) * stress, spread: round ? -1 : bright ? .93 : .15,
            weight: struck ? stress * .42 : stress,
          });
          struck = true;
        }
      }
      clock += time + .042;
    }
    const ask = part.includes('?'), urge = part.includes('!');
    const stop = ask || urge || /[.…]/.test(part);
    phrases.push({
      start, end: clock, tilt: phrases.length % 2 ? -1 : 1,
      lift: ask ? 1 : urge ? .68 : .17,
      nod: ask ? -.69 : urge ? 1 : stop ? .63 : .32,
      point: /\b(there|that’s|that|over|east|west|follow|look|under|above|toward|across|through|behind)\b/i.test(part) ? 1 : 0,
    });
    clock += stop ? .25 : .147;
  }
  return { beats, phrases };
}

export class Delivery {
  private line = '';
  private elapsed = 0;
  private beat = 0;
  private phrase = 0;
  private score: ReturnType<typeof read> | null = null;
  open = 0;
  spread = 0;
  accent = 0;
  brow = 0;
  nod = 0;
  tilt = 0;
  gesture = 0;
  indicate = 0;
  attention = 0;

  advance(line: string, listening: boolean, id: string, dt: number) {
    if (!listening) line = '';
    if (line !== this.line) {
      this.line = line;
      this.beat = this.phrase = 0;
      this.elapsed = 0;
      const tempo = id === 'brisa' || id === 'pip' ? 1.16 : id === 'oda' || id === 'nan' ? .91 : 1;
      this.score = line ? read(line, tempo) : null;
    }
    if (!listening && this.attention === 0) return;
    const t = this.elapsed += dt;
    this.attention = damp(this.attention, Number(listening), 9, dt);
    if (!listening && this.attention < .0001) this.attention = 0;
    let open = 0, spread = 0, accent = 0, brow = 0, nod = 0, tilt = 0, gesture = 0, indicate = 0;
    if (this.score) {
      const { beats, phrases } = this.score;
      while (this.beat < beats.length && beats[this.beat].at < t - .133) this.beat++;
      let seal = 0;
      for (let i = this.beat; i < beats.length && beats[i].at < t + .132; i++) {
        const b = beats[i], d = Math.abs(b.at - t);
        const envelope = smoothstep(.129, .014, d);
        if (!b.open) { seal = Math.max(seal, smoothstep(.063, .01, d)); continue; }
        if (envelope * b.open > open) {
          open = envelope * b.open;
          spread = envelope * b.spread;
        }
        accent = Math.max(accent, b.weight * envelope);
      }
      open *= 1 - seal;
      while (this.phrase < phrases.length && phrases[this.phrase].end + .12 < t) this.phrase++;
      const p = phrases[this.phrase];
      if (p) {
        const enter = smoothstep(-.12, .23, t - p.start);
        const leave = smoothstep(-.12, .22, p.end - t);
        const hold = enter * leave;
        const emphasis = smoothstep(.32, .02, Math.abs(t - p.end + .17));
        brow = p.lift * (.56 * hold + .72 * emphasis);
        nod = p.nod * emphasis;
        tilt = p.tilt * hold;
        const beat = smoothstep(.78, .08, t - p.start);
        gesture = hold * (.24 + .67 * beat + .14 * accent);
        indicate = p.point * hold * (1 - smoothstep(.48, 1.48, t - p.start));
      }
    }
    this.open = damp(this.open, open, 34, dt);
    this.spread = damp(this.spread, spread, 28, dt);
    this.accent = damp(this.accent, accent, 16, dt);
    this.brow = damp(this.brow, brow, 10, dt);
    this.nod = damp(this.nod, nod, 12, dt);
    this.tilt = damp(this.tilt, tilt, 6.7, dt);
    this.gesture = damp(this.gesture, gesture, 8, dt);
    this.indicate = damp(this.indicate, indicate, 8.5, dt);
  }
}
