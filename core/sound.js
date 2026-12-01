export function createSoundPlayer(isEnabled) {
  let context;

  function tone(frequency, duration, delay = 0, type = "sine", volume = 0.07) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!isEnabled() || !Audio) return;
    context ??= new Audio();
    if (context.state === "suspended") context.resume().catch(() => {});
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const startsAt = context.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, startsAt);
    gain.gain.setValueAtTime(volume, startsAt);
    gain.gain.exponentialRampToValueAtTime(0.001, startsAt + duration);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(startsAt);
    oscillator.stop(startsAt + duration);
  }

  return {
    play(name) {
      if (name === "star") {
        tone(660, 0.13, 0, "sine", 0.08);
        tone(880, 0.16, 0.08, "sine", 0.06);
      } else if (name === "win") {
        [523, 659, 784, 1047].forEach((note, index) => tone(note, 0.35, index * 0.12, "triangle", 0.08));
      } else {
        tone(440, 0.09, 0, "sine", 0.045);
      }
    },
    speak(message, language) {
      if (!isEnabled() || !("speechSynthesis" in window)) return;
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(message);
      if (language) utterance.lang = language;
      utterance.rate = 0.9;
      utterance.pitch = 1.15;
      window.speechSynthesis.speak(utterance);
    },
  };
}
