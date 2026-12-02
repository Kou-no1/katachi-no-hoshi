// A short local chime with the note sequences from the supplied game.
const CHIMES = {
  place: [[392, 0, 0.12]],
  complete: [
    [392, 0, 0.18],
    [493.88, 0.14, 0.2],
    [587.33, 0.3, 0.28],
  ],
};

export function createChime() {
  let audio: AudioContext | undefined;
  let enabled = false;
  function close() {
    if (audio) void audio.close().catch(() => {});
    audio = undefined;
    enabled = false;
  }
  return {
    get enabled() {
      return enabled;
    },
    toggle() {
      if (enabled) {
        close();
        return;
      }
      try {
        audio = new AudioContext();
        enabled = true;
        const context = audio;
        void context.resume().catch(() => {
          if (audio === context) close();
        });
      } catch {
        close();
      }
    },
    play(key: keyof typeof CHIMES) {
      if (!audio || !enabled || audio.state !== 'running') return;
      const start = audio.currentTime;
      for (const [frequency, offset, length] of CHIMES[key]) {
        const tone = audio.createOscillator();
        const envelope = audio.createGain();
        const when = start + offset;
        tone.frequency.value = frequency;
        envelope.gain.setValueAtTime(0.0001, when);
        envelope.gain.exponentialRampToValueAtTime(0.045, when + 0.018);
        envelope.gain.exponentialRampToValueAtTime(0.0001, when + length);
        tone.connect(envelope);
        envelope.connect(audio.destination);
        tone.onended = () => {
          tone.disconnect();
          envelope.disconnect();
        };
        tone.start(when);
        tone.stop(when + length);
      }
    },
    dispose: close,
  };
}
