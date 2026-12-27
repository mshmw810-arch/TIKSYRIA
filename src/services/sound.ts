/** Tiny WebAudio synth for alert sound effects (no external assets needed). */
let ctx: AudioContext | null = null;
const ac = () => {
  if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  return ctx;
};

function tone(freq: number, start: number, dur: number, vol: number, type: OscillatorType = "sine", endFreq?: number) {
  const c = ac();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + start);
  if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, c.currentTime + start + dur);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.05);
}

export function playSound(name: string, volume = 70) {
  if (name === "none") return;
  const v = Math.max(0.0002, (volume / 100) * 0.35);
  try {
    switch (name) {
      case "chime":
        tone(880, 0, 0.5, v); tone(1320, 0.12, 0.6, v * 0.8);
        break;
      case "coins":
        [1500, 1900, 2300, 2000].forEach((f, i) => tone(f, i * 0.07, 0.18, v * 0.7, "triangle"));
        break;
      case "fanfare":
        [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.35, v, "sawtooth"));
        break;
      case "pop":
        tone(400, 0, 0.12, v, "sine", 900);
        break;
      case "whoosh":
        tone(200, 0, 0.45, v * 0.6, "triangle", 1600);
        break;
    }
  } catch {
    /* audio unavailable */
  }
}
