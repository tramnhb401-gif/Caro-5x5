// shortcut: Dùng Web Audio API cho âm thanh ASMR phím cơ trên Web (0 dependency); nếu cần phát tiếng trên Android/iOS native thì nâng cấp sang expo-audio.

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

/** Tạo tiếng "thock" ASMR phím cơ PBT êm tai mỗi lần nhấn ô */
export function playKeycapAsmr(isAi = false): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const pitchJitter = 0.94 + Math.random() * 0.12;
  const baseFreq = (isAi ? 210 : 250) * pitchJitter;

  // 1. Thân tiếng "thock" trầm ấm (keycap chạm đáy)
  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(68, now + 0.055);

  oscGain.gain.setValueAtTime(0.001, now);
  oscGain.gain.linearRampToValueAtTime(0.28, now + 0.004);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);

  // 2. Tiếng "tách" nhẹ đặc trưng của switch cơ (filtered noise ngắn 18ms)
  const sampleCount = Math.floor(ctx.sampleRate * 0.018);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.35));
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2200 * pitchJitter, now);
  filter.Q.setValueAtTime(1.8, now);

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.22, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
}
