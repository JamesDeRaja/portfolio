/** Sounds for the opening, made on the spot so there is nothing to download. */
export interface BlockSound {
  burst: (power: number) => void;
  /** Each letter plays the next note up, so finished words end on a chord. */
  land: (letter: number, last: boolean) => void;
  charge: (on: boolean) => void;
  /** A small click, higher the further along it is (0 to 1). */
  tick: (along: number) => void;
  /** A deep hum that swells with how much is being swallowed (0 to 1). */
  rumble: (level: number) => void;
  dispose: () => void;
}

const NOTES = [0, 3, 5, 7, 10];
const LOWEST = 146.8;

export function createBlockSound(): BlockSound | null {
  if (typeof AudioContext === "undefined") return null;
  const audio = new AudioContext();
  void audio.resume();
  const out = audio.createDynamicsCompressor();
  const volume = audio.createGain();
  volume.gain.value = 0.55;
  out.connect(volume).connect(audio.destination);

  const noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const fade = (loud: number, seconds: number, start = audio.currentTime) => {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(loud, start + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    gain.connect(out);
    return gain;
  };
  const tone = (type: OscillatorType, from: number, to: number, loud: number, seconds: number) => {
    const now = audio.currentTime;
    const source = audio.createOscillator();
    source.type = type;
    source.frequency.setValueAtTime(from, now);
    source.frequency.exponentialRampToValueAtTime(to, now + seconds * 0.7);
    source.connect(fade(loud, seconds));
    source.start(now);
    source.stop(now + seconds);
  };
  const hiss = (from: number, to: number, loud: number, seconds: number) => {
    const now = audio.currentTime;
    const source = audio.createBufferSource();
    source.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(from, now);
    filter.frequency.exponentialRampToValueAtTime(to, now + seconds);
    source.connect(filter).connect(fade(loud, seconds));
    source.start(now, Math.random() * 0.2, seconds);
  };
  const pitch = (step: number) =>
    LOWEST * 2 ** ((NOTES[step % NOTES.length] + 12 * Math.floor(step / NOTES.length)) / 12);

  let rising: { source: OscillatorNode; gain: GainNode } | null = null;
  const charge = (on: boolean) => {
    const now = audio.currentTime;
    if (on && !rising) {
      const source = audio.createOscillator();
      const gain = audio.createGain();
      source.type = "sawtooth";
      source.frequency.setValueAtTime(50, now);
      source.frequency.exponentialRampToValueAtTime(320, now + 1.4);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.09, now + 0.9);
      source.connect(gain).connect(out);
      source.start(now);
      rising = { source, gain };
    } else if (!on && rising) {
      rising.gain.gain.cancelScheduledValues(now);
      rising.gain.gain.setTargetAtTime(0.0001, now, 0.03);
      rising.source.stop(now + 0.2);
      rising = null;
    }
  };

  let deep: { source: OscillatorNode; growl: OscillatorNode; gain: GainNode } | null = null;
  const rumble = (level: number) => {
    if (!deep) {
      if (!level) return;
      const source = audio.createOscillator();
      const growl = audio.createOscillator();
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();
      growl.type = "sawtooth";
      filter.type = "lowpass";
      filter.frequency.value = 210;
      gain.gain.value = 0;
      source.connect(gain);
      growl.connect(filter).connect(gain);
      gain.connect(out);
      source.start();
      growl.start();
      deep = { source, growl, gain };
    }
    const now = audio.currentTime;
    deep.gain.gain.setTargetAtTime(level * 0.34, now, 0.12);
    deep.source.frequency.setTargetAtTime(78 - level * 42, now, 0.2);
    deep.growl.frequency.setTargetAtTime(41 + level * 34, now, 0.2);
  };

  return {
    rumble,
    burst(power) {
      charge(false);
      tone("sine", 150, 34, Math.min(1, 0.8 * power), 0.7);
      hiss(6000, 180, 0.5 * power, 0.65);
    },
    land(letter, last) {
      tone("sine", 170, 52, last ? 0.8 : 0.45, last ? 0.4 : 0.16);
      hiss(2600, 300, 0.2, 0.07);
      tone("triangle", pitch(letter), pitch(letter), 0.26, 0.5);
      if (last) for (const step of [0, 2, 4]) tone("triangle", pitch(letter + step), pitch(letter + step), 0.16, 1.4);
    },
    charge,
    tick(along) {
      const pitchNow = 520 + along * 900;
      tone("triangle", pitchNow, pitchNow * 0.8, 0.09, 0.05);
      hiss(5200, 1800, 0.05, 0.03);
    },
    dispose() {
      void audio.close();
    },
  };
}
