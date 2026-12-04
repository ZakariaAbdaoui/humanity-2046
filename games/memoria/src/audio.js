// Ambient drone + UI blips (Web Audio) and MNÉMO's voice (browser speech synthesis, French).
export function createAudio(getState) {
  let ac = null, master = null;
  const st = getState;

  function start() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC || ac) return;
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.connect(master);
      [55, 55.4, 82.4].forEach((f, i) => {
        const o = ac.createOscillator(); o.type = i === 2 ? 'sine' : 'sawtooth'; o.frequency.value = f;
        const g = ac.createGain(); g.gain.value = i === 2 ? 0.05 : 0.03; o.connect(g); g.connect(lp); o.start();
      });
      applyVolume();
    } catch (e) { /* audio not available */ }
  }
  function applyVolume() {
    if (master) master.gain.setTargetAtTime(st().sound ? st().vol / 100 * 0.6 : 0, ac.currentTime, 0.3);
  }
  function blip(f) {
    if (!ac || !st().sound) return;
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f || 880;
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(0.12 * st().vol / 100 + 0.0001, ac.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.25);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.3);
  }
  function speak(text) {
    try {
      const ss = window.speechSynthesis; if (!ss || !st().sound) return;
      ss.cancel();
      const u = new SpeechSynthesisUtterance(text); u.lang = 'fr-FR'; u.rate = 1; u.pitch = 0.85; u.volume = st().vol / 100;
      const v = ss.getVoices().find((x) => /^fr/i.test(x.lang)); if (v) u.voice = v;
      ss.speak(u);
    } catch (e) { /* speech not available */ }
  }
  function stopVoice() { try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {} }
  return { start, applyVolume, blip, speak, stopVoice };
}
