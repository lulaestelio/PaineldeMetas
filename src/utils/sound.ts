let audioCtx: AudioContext | null = null;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export function unlockAudio(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }

  try {
    // Play a 1-sample silent buffer to unlock audio in strict browsers/iframes
    const buffer = ctx.createBuffer(1, 1, 22050);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    source.start(0);
  } catch {
    // Ignore if browser rejects before gesture
  }
}

function scheduleAlarmPattern(ctx: AudioContext): void {
  const now = ctx.currentTime + 0.02;
  // Classic digital alarm clock 4-beep burst: pi-pi-pi-pi
  const beeps = [0, 0.14, 0.28, 0.42];

  beeps.forEach((offset) => {
    const start = now + offset;
    const duration = 0.095;

    // Primary crisp square/triangle blend for clear alarm-clock audibility
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'square';
    osc1.frequency.setValueAtTime(1046.5, start); // C6

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(2093.0, start); // C7 harmonic

    // Envelope with clear volume without clipping
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.28, start + 0.01);
    gain.gain.setValueAtTime(0.28, start + duration - 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(start);
    osc2.start(start);
    osc1.stop(start + duration + 0.01);
    osc2.stop(start + duration + 0.01);
  });
}

export function playAlarmBurst(): void {
  const ctx = ensureAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx
      .resume()
      .then(() => {
        scheduleAlarmPattern(ctx);
      })
      .catch(() => {});
    return;
  }

  scheduleAlarmPattern(ctx);
}
