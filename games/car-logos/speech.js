function englishVoice(voices) {
  return voices.filter(({ lang }) => /^en-(US|GB)$/i.test(lang)).sort((a, b) => score(b) - score(a))[0];
}

function score(voice) {
  const enhanced = /premium|enhanced|natural|neural/i.test(voice.name);
  return Number(voice.localService) * 4 + Number(enhanced) * 2 + Number(voice.default);
}

export function createSpeech(onFailure, browser = window) {
  const synthesis = browser.speechSynthesis;
  const supported = Boolean(synthesis && browser.SpeechSynthesisUtterance);
  let voice;
  let active;
  function chooseVoice() {
    voice = supported ? englishVoice(synthesis.getVoices()) : undefined;
  }
  function cancel() {
    if (!active) return;
    active = null;
    synthesis.cancel();
  }
  if (supported) {
    chooseVoice();
    synthesis.addEventListener("voiceschanged", chooseVoice);
  }
  return {
    supported,
    speak(brand) {
      if (!supported) return;
      cancel();
      if (!voice) chooseVoice();
      const utterance = new browser.SpeechSynthesisUtterance(brand.speechName);
      utterance.lang = voice?.lang ?? "en-US";
      utterance.rate = 0.88;
      if (voice) utterance.voice = voice;
      active = utterance;
      utterance.onend = () => { if (active === utterance) active = null; };
      utterance.onerror = ({ error }) => {
        if (active !== utterance) return;
        active = null;
        if (error !== "canceled" && error !== "interrupted") onFailure();
      };
      synthesis.speak(utterance);
    },
    cancel,
    destroy() {
      cancel();
      if (supported) synthesis.removeEventListener("voiceschanged", chooseVoice);
    },
  };
}
