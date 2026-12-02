// أصوات اللعبة بالكامل من WebAudio، من غير ملفات صوت
export function createSound() {
  let ctx = null
  let master = null
  let muted = false
  let timer = null
  let nextTime = 0
  let step = 0

  const MELODY = [440, 0, 523, 440, 392, 0, 330, 392, 440, 0, 523, 587, 523, 440, 392, 330]
  const BASS = [110, 0, 0, 0, 110, 0, 0, 0, 87.3, 0, 0, 0, 98, 0, 0, 0]
  const STEP = 0.14

  const tone = (f1, f2, dur, type = 'square', vol = 0.06, delay = 0) => {
    if (!ctx) return
    const t = ctx.currentTime + delay
    const o = ctx.createOscillator()
    const v = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(f1, t)
    if (f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + dur)
    v.gain.setValueAtTime(vol, t)
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(v).connect(master)
    o.start(t)
    o.stop(t + dur + 0.02)
  }

  const noise = (dur, vol, freq, delay = 0) => {
    if (!ctx) return
    const t = ctx.currentTime + delay
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const v = ctx.createGain()
    src.buffer = buf
    filter.type = 'lowpass'
    filter.frequency.value = freq
    v.gain.setValueAtTime(vol, t)
    v.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(filter).connect(v).connect(master)
    src.start(t)
  }

  const SFX = {
    start: () => [330, 392, 523].forEach((f, i) => tone(f, f, 0.12, 'square', 0.05, i * 0.08)),
    jump: () => tone(320, 760, 0.2, 'square', 0.06),
    duck: () => { noise(0.16, 0.08, 1400); tone(520, 200, 0.14, 'triangle', 0.05) },
    move: () => tone(520, 420, 0.05, 'triangle', 0.035),
    coin: () => { tone(988, 988, 0.07, 'square', 0.05); tone(1319, 1319, 0.16, 'square', 0.05, 0.07) },
    crash: () => {
      noise(0.45, 0.25, 700)
      tone(200, 40, 0.5, 'sawtooth', 0.12)
      ;[392, 330, 262, 196].forEach((f, i) => tone(f, f, 0.22, 'triangle', 0.07, 0.35 + i * 0.2))
    },
  }

  const playStep = (i, when) => {
    const m = MELODY[i]
    const b = BASS[i]
    const at = when - ctx.currentTime
    if (m) tone(m, m, STEP * 0.9, 'square', 0.025, at)
    if (b) tone(b, b, STEP * 3, 'triangle', 0.07, at)
  }
  const tick = () => {
    while (nextTime < ctx.currentTime + 0.3) {
      playStep(step, nextTime)
      nextTime += STEP
      step = (step + 1) % MELODY.length
    }
  }

  return {
    unlock() {
      try {
        if (!ctx) {
          ctx = new (window.AudioContext || window.webkitAudioContext)()
          master = ctx.createGain()
          master.gain.value = muted ? 0 : 1
          master.connect(ctx.destination)
        }
        ctx.resume()
      } catch { ctx = null }
    },
    play(name) { try { SFX[name]?.() } catch { /* الصوت اختياري */ } },
    startMusic() {
      if (!ctx || timer) return
      nextTime = ctx.currentTime + 0.05
      step = 0
      timer = setInterval(tick, 100)
    },
    stopMusic() { clearInterval(timer); timer = null },
    setMuted(m) {
      muted = m
      if (master) master.gain.value = m ? 0 : 1
    },
  }
}
