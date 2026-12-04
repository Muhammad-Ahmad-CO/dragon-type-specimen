/**
 * Synthesized dragon roar — Web Audio only, no audio files. A low growl:
 * detuned saw/square oscillators sliding down through a lowpass filter,
 * breath noise swept down through a bandpass, and a slow amplitude wobble
 * for the guttural rumble. Called from a click (a user gesture), so the
 * autoplay policy is satisfied. Everything is wrapped in try/catch: if
 * audio is unavailable the roar simply stays visual.
 */

let ctx: AudioContext | null = null;

export function playRoar() {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime;
    const dur = 0.9;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.0001, t);
    master.gain.exponentialRampToValueAtTime(0.45, t + 0.08);
    master.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(900, t);
    lp.frequency.exponentialRampToValueAtTime(160, t + dur);
    lp.Q.value = 2;
    master.connect(lp);
    lp.connect(ctx.destination);

    // Growl body: detuned saws + a square sub, all sliding down.
    const voices: { f: number; type: OscillatorType; g: number }[] = [
      { f: 55, type: "sawtooth", g: 0.5 },
      { f: 58.27, type: "sawtooth", g: 0.5 },
      { f: 82.4, type: "square", g: 0.22 },
    ];
    for (const v of voices) {
      const o = ctx.createOscillator();
      o.type = v.type;
      o.frequency.setValueAtTime(v.f * 1.6, t);
      o.frequency.exponentialRampToValueAtTime(v.f * 0.8, t + dur);
      const g = ctx.createGain();
      g.gain.value = v.g;
      o.connect(g);
      g.connect(master);
      o.start(t);
      o.stop(t + dur + 0.05);
    }

    // Breath noise, swept down.
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++)
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(500, t);
    bp.frequency.exponentialRampToValueAtTime(120, t + dur);
    bp.Q.value = 1.2;
    const ng = ctx.createGain();
    ng.gain.value = 0.6;
    noise.connect(bp);
    bp.connect(ng);
    ng.connect(master);
    noise.start(t);

    // Guttural wobble on the master gain.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 28;
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.15;
    lfo.connect(lfoG);
    lfoG.connect(master.gain);
    lfo.start(t);
    lfo.stop(t + dur);
  } catch {
    // Audio unavailable — the roar stays visual (mouth + shake).
  }
}
