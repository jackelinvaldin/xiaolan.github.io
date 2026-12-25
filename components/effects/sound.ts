/**
 * 全站音效：用 WebAudio 现场合成，不下载任何音频文件。
 * 音色是短促的木琴拨音，落在五声音阶上，连续点击也不会刺耳。
 * 开关状态写在 <html data-sound>，默认开启、音量很轻。
 */
export type Sfx = "tap" | "nav" | "back" | "on" | "off" | "flip" | "star" | "known" | "fuzzy" | "unknown" | "sky" | "key";

export const SOUND_KEY = "zq-sound";
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let walk = 0;
let lastKey = 0;

export const soundOn = () => document.documentElement.dataset.sound !== "off";

export function setSound(on: boolean) {
  document.documentElement.dataset.sound = on ? "on" : "off";
  try {
    localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  } catch {
    /* 隐私模式下仅本次生效 */
  }
  if (on) play("on");
}

function ready() {
  if (!soundOn()) return null;
  if (!ctx) {
    if (typeof AudioContext === "undefined") return null;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0.16;
    out.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function pluck(freq: number, after = 0, length = 0.22, level = 1, slideTo?: number) {
  const audio = ready();
  if (!audio || !out) return;
  const at = audio.currentTime + after;
  const envelope = audio.createGain();
  envelope.gain.setValueAtTime(0.0001, at);
  envelope.gain.exponentialRampToValueAtTime(level, at + 0.006);
  envelope.gain.exponentialRampToValueAtTime(0.0001, at + length);
  envelope.connect(out);
  // 基音加一个很轻的四倍频，听感接近木琴
  for (const [ratio, gain] of [[1, 1], [4, 0.14]]) {
    const osc = audio.createOscillator();
    const mix = audio.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * ratio, at);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo * ratio, at + length);
    mix.gain.value = gain;
    osc.connect(mix).connect(envelope);
    osc.start(at);
    osc.stop(at + length + 0.02);
  }
}

/** 音阶上的第 n 个音，给逐字、逐句的互动用。 */
export function note(step: number, after = 0) {
  pluck(SCALE[Math.abs(step) % SCALE.length], after, 0.34);
}

export function play(name: Sfx) {
  switch (name) {
    case "tap":
      walk = (walk + 1 + Math.floor(Math.random() * 2)) % 6;
      return pluck(SCALE[walk], 0, 0.16, 0.8);
    case "nav":
      pluck(SCALE[2], 0, 0.16, 0.8);
      return pluck(SCALE[5], 0.07, 0.3, 0.9);
    case "back":
      pluck(SCALE[3], 0, 0.14, 0.7);
      return pluck(SCALE[0], 0.07, 0.24, 0.8);
    case "on":
      pluck(SCALE[3], 0, 0.12, 0.8);
      return pluck(SCALE[7], 0.06, 0.26, 0.8);
    case "off":
      return pluck(SCALE[4], 0, 0.2, 0.7, SCALE[1]);
    case "flip":
      return pluck(392, 0, 0.18, 0.8, 880);
    case "star":
      return [4, 6, 9].forEach((step, i) => pluck(SCALE[step], i * 0.05, 0.28, 0.7));
    case "known":
      pluck(SCALE[3], 0, 0.14, 0.8);
      return pluck(SCALE[8], 0.07, 0.32, 0.8);
    case "fuzzy":
      return pluck(SCALE[2], 0, 0.24, 0.8);
    case "unknown":
      return pluck(349.23, 0, 0.26, 0.8, 293.66);
    case "sky":
      return [0, 2, 4, 6].forEach((step, i) => pluck(SCALE[step], i * 0.075, 0.42, 0.6));
    case "key": {
      const now = performance.now();
      if (now - lastKey < 28) return;
      lastKey = now;
      return pluck(1250 + Math.random() * 420, 0, 0.035, 0.34, 520);
    }
  }
}
