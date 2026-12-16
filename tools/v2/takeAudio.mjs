import fs from 'node:fs';

const FPS = 30;
const SAMPLE_RATE = 48000;
const SAMPLES_PER_FRAME = SAMPLE_RATE / FPS;

// Serialized into the page. Render the game's own Web Audio graph between
// simulation frames so continuous beds and AudioParam automation keep time.
function installTakeAudio(totalFrames, fps, sampleRate) {
  const media = window.__media;
  if (!media) throw new Error('Offline take audio requires the media clock.');
  media.t0 = performance.now();
  media.freeze();

  const samplesPerFrame = sampleRate / fps;
  const ctx = new OfflineAudioContext(2, (totalFrames + 2) * samplesPerFrame, sampleRate);
  const suspend = ctx.suspend.bind(ctx);
  const resume = ctx.resume.bind(ctx);
  // The take owns the offline scheduler. The game can use the original
  // node factories and treat the context as available at each boundary.
  Object.defineProperties(ctx, {
    state: { get: () => 'running' },
    suspend: { value: () => Promise.resolve() },
    resume: { value: () => Promise.resolve() },
  });
  let unlocked = false;
  window.AudioContext = function () {
    unlocked = true;
    return ctx;
  };

  let rendering;
  let rendered;
  window.__takeAudio = {
    frame: 0,
    async advance() {
      this.frame++;
      // Web Audio pauses at a render quantum. Export the clips at the exact video frame offsets.
      const paused = suspend(this.frame / fps);
      if (!rendering) rendering = ctx.startRendering();
      else await resume();
      await paused;
    },
    async finish() {
      if (!unlocked) throw new Error('The take never unlocked game audio. Use a recorded input or click.');
      await resume();
      rendered = await rendering;
    },
    pcm(start, length) {
      const pcm = new Uint8Array(length * 4);
      const view = new DataView(pcm.buffer);
      const left = rendered.getChannelData(0);
      const right = rendered.getChannelData(1);
      const int16 = (sample) => Math.round(Math.max(-1, Math.min(1, sample)) * 32767);
      for (let i = 0; i < length; i++) {
        view.setInt16(i * 4, int16(left[start + i]), true);
        view.setInt16(i * 4 + 2, int16(right[start + i]), true);
      }
      return btoa(String.fromCharCode(...pcm));
    },
  };
}

export function takeAudioInit(totalFrames) {
  return `(${installTakeAudio.toString()})(${totalFrames}, ${FPS}, ${SAMPLE_RATE});`;
}

export async function writeTakeAudio(page, path, clips) {
  await page.eval('__takeAudio.finish()');
  const samples = clips.reduce((sum, { frames }) => sum + frames * SAMPLES_PER_FRAME, 0);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + samples * 4, 4);
  header.write('WAVEfmt ', 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(samples * 4, 40);

  const wav = fs.openSync(path, 'w');
  try {
    fs.writeSync(wav, header);
    for (const { start, frames } of clips) {
      const end = (start + frames) * SAMPLES_PER_FRAME;
      for (let sample = start * SAMPLES_PER_FRAME; sample < end; sample += 8192) {
        const count = Math.min(8192, end - sample);
        const chunk = await page.eval(`__takeAudio.pcm(${sample}, ${count})`);
        fs.writeSync(wav, Buffer.from(chunk, 'base64'));
      }
    }
  } finally {
    fs.closeSync(wav);
  }
}
