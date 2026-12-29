window.AudioFX = (function () {
  let ctx = null;
  let muted = false;
  let ambientTimer = null;

  function ensureContext() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type = "sine", volume = 0.08, delay = 0, slideTo = null) {
    const c = ensureContext();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.04);
  }

  function templeBell() {
    const c = ensureContext();
    if (!c) return;
    const base = 392; // serene G4 brass temple bell
    const partials = [
      { ratio: 1, amp: 0.12, dur: 2.8 },
      { ratio: 2.01, amp: 0.06, dur: 2.0 },
      { ratio: 2.76, amp: 0.04, dur: 1.5 },
      { ratio: 4.07, amp: 0.025, dur: 1.0 }
    ];
    const now = c.currentTime;
    partials.forEach((p) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(base * p.ratio, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(now);
      osc.stop(now + p.dur + 0.05);
    });
  }

  function coin() {
    playTone(880, 0.14, "triangle", 0.06, 0, 1175);
    playTone(1318, 0.18, "sine", 0.05, 0.06);
  }

  function coffee() {
    playTone(523, 0.15, "sine", 0.07, 0);
    playTone(659, 0.18, "sine", 0.07, 0.07);
    playTone(784, 0.25, "triangle", 0.06, 0.14);
  }

  function horn() {
    playTone(349, 0.16, "sawtooth", 0.03, 0);
    playTone(440, 0.18, "sawtooth", 0.028, 0.01);
    playTone(349, 0.2, "sawtooth", 0.03, 0.22);
    playTone(440, 0.22, "sawtooth", 0.028, 0.23);
  }

  function bump() {
    playTone(140, 0.22, "sawtooth", 0.06, 0, 62);
  }

  function tap() {
    playTone(600, 0.07, "sine", 0.04, 0, 740);
  }

  function taskDone() {
    playTone(587, 0.12, "triangle", 0.06, 0);
    playTone(880, 0.16, "triangle", 0.06, 0.07);
  }

  function chatPop() {
    playTone(480, 0.12, "sine", 0.05, 0, 640);
    playTone(720, 0.14, "sine", 0.04, 0.06);
  }

  function dayComplete() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      playTone(f, 0.55, "triangle", 0.065, idx * 0.11);
    });
  }

  function fanCheer() {
    playTone(392, 0.14, "triangle", 0.06, 0);
    playTone(523, 0.16, "triangle", 0.07, 0.08);
    playTone(659, 0.26, "triangle", 0.07, 0.16);
  }

  function startPeacefulPulse() {
    stopPeacefulPulse();
    ambientTimer = setInterval(() => {
      if (muted || !ctx || ctx.state !== "running") return;
      // Soft sunrise pentatonic sparkle (Sa-Ga-Pa-Sa)
      const notes = [261.6, 293.7, 329.6, 392.0, 440.0];
      const n = notes[Math.floor(Math.random() * notes.length)];
      playTone(n, 2.2, "sine", 0.012);
    }, 4600);
  }

  function stopPeacefulPulse() {
    if (ambientTimer) {
      clearInterval(ambientTimer);
      ambientTimer = null;
    }
  }

  function toggleMute() {
    muted = !muted;
    if (!muted) {
      ensureContext();
      tap();
    }
    return muted;
  }

  return {
    unlock: () => {
      ensureContext();
      startPeacefulPulse();
    },
    isMuted: () => muted,
    toggleMute,
    templeBell,
    coin,
    coffee,
    horn,
    bump,
    tap,
    taskDone,
    chatPop,
    dayComplete,
    fanCheer
  };
})();
