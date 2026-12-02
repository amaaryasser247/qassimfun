import { useEffect, useRef, useState } from 'react'
import { SITE } from '../config'
import { W, H, createGame, reset, step, draw, move, jump, duck, score } from '../game/engine'
import { createSound } from '../game/sound'

const BEST_KEY = 'qassim-runner-best'
const readBest = () => { try { return Number(localStorage.getItem(BEST_KEY)) || 0 } catch { return 0 } }

export default function RunnerGame() {
  const cv = useRef(null)
  const wrap = useRef(null)
  const game = useRef(null)
  const sound = useRef(null)
  if (!sound.current) sound.current = createSound()
  const [ui, setUi] = useState({ status: 'idle', score: 0, coins: 0, best: readBest() })
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    const snd = sound.current
    const img = new Image()
    img.src = SITE.playerImage
    const g = createGame(img)
    game.current = g
    const c = cv.current
    const ctx = c.getContext('2d')
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    c.width = W * dpr
    c.height = H * dpr
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    let visible = true
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (!visible && g.status === 'playing') g.status = 'paused'
    }, { threshold: 0.3 })
    io.observe(wrap.current)

    let best = readBest()
    let prev = g.status
    let acc = 0
    let last = performance.now()
    let raf = 0
    const loop = (now) => {
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now
      step(g, dt)
      draw(ctx, g)
      for (const ev of g.events.splice(0)) {
        snd.play(ev)
        if (ev === 'crash') {
          const sc = score(g)
          if (sc > best) { best = sc; try { localStorage.setItem(BEST_KEY, String(sc)) } catch { /* تجاهل */ } }
        }
      }
      if (g.status !== prev) {
        if (g.status === 'playing') snd.startMusic()
        else snd.stopMusic()
      }
      acc += dt
      if ((g.status === 'playing' && acc > 0.1) || g.status !== prev) {
        acc = 0
        prev = g.status
        setUi({ status: g.status, score: score(g), coins: g.coins, best })
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'a', 'd', 'w', 's', 'A', 'D', 'W', 'S']
    const onKey = (e) => {
      if (!visible || g.status !== 'playing' || !KEYS.includes(e.key)) return
      e.preventDefault()
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') move(g, -1)
      else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') move(g, 1)
      else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') duck(g)
      else jump(g)
    }
    window.addEventListener('keydown', onKey)

    let sx = 0
    let sy = 0
    const onStart = (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY }
    const onEnd = (e) => {
      if (g.status !== 'playing') return
      const t = e.changedTouches[0]
      const dx = t.clientX - sx
      const dy = t.clientY - sy
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) jump(g)
      else if (Math.abs(dx) > Math.abs(dy)) move(g, dx > 0 ? 1 : -1)
      else if (dy < 0) jump(g)
      else duck(g)
    }
    c.addEventListener('touchstart', onStart, { passive: true })
    c.addEventListener('touchend', onEnd)

    return () => {
      cancelAnimationFrame(raf)
      snd.stopMusic()
      io.disconnect()
      window.removeEventListener('keydown', onKey)
      c.removeEventListener('touchstart', onStart)
      c.removeEventListener('touchend', onEnd)
    }
  }, [])

  const start = () => {
    const g = game.current
    sound.current.unlock()
    if (g.status === 'paused') { g.status = 'playing'; return }
    reset(g)
    sound.current.play('start')
    setUi((u) => ({ ...u, status: 'playing', score: 0, coins: 0 }))
  }

  const toggleMute = () => {
    const next = !muted
    sound.current.setMuted(next)
    setMuted(next)
  }

  const overlay = {
    idle: { title: 'جاهز تركب السكوتر؟', text: 'الأسهم أو A/D للحركة، ↑ أو مسافة للقفز، ↓ للانزلاق. على الموبايل اسحب في أي اتجاه.', btn: 'ابدأ اللعبة' },
    paused: { title: 'اللعبة واقفة', text: 'رجعت للعبة؟ كمّل من مكانك.', btn: 'كمّل' },
    over: { title: 'وقعت من على السكوتر', text: `النتيجة ${ui.score} وجمعت ${ui.coins} عملة. أفضل نتيجة ${ui.best}.`, btn: 'العب تاني' },
  }[ui.status]

  return (
    <div className="runner" ref={wrap}>
      <div className="runner-stage">
        <canvas ref={cv} aria-label="لعبة الجري على سكوتر وجمع العملات" />
        <div className="hud">
          <span className="coin-count">{ui.coins} عملة</span>
          <span>{ui.score} نقطة</span>
          <button type="button" className="mute" onClick={toggleMute} aria-pressed={muted}>
            {muted ? 'الصوت مقفول' : 'الصوت شغال'}
          </button>
        </div>
        {overlay && (
          <div className="overlay">
            <h3>{overlay.title}</h3>
            <p>{overlay.text}</p>
            <button type="button" className="btn" onClick={start}>{overlay.btn}</button>
          </div>
        )}
      </div>
    </div>
  )
}
