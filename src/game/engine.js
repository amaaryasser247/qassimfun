// محرك اللعبة: منظور ثلاثي الأبعاد بسيط على canvas (3 حارات)
export const W = 480
export const H = 720
const HORIZON = 210
const PLAYER_Y = 610
const F = 500
const ZMAX = 3000
const LANE_W = 128
const LANES = [-1, 0, 1]

const proj = (z) => F / (F + z)
const gY = (s) => HORIZON + (PLAYER_Y - HORIZON) * s
const lX = (l, s) => W / 2 + l * LANE_W * s
const rnd = (n) => Math.floor(Math.random() * n)

export function createGame(headImg) {
  const g = { head: headImg }
  reset(g)
  g.status = 'idle'
  return g
}

export function reset(g) {
  Object.assign(g, {
    status: 'playing', t: 0, lane: 0, x: 0, y: 0, vy: 0, slide: 0,
    speed: 950, dist: 0, coins: 0, ents: [], spawn: 0, rows: 0,
    coinRun: 0, coinLane: 0, lastObs: -9, events: [],
  })
  for (let z = 900; z < ZMAX; z += 300) spawnRow(g, z)
}

export const score = (g) => Math.floor(g.dist / 60) + g.coins * 10
export const move = (g, d) => {
  if (g.status !== 'playing') return
  const next = Math.max(-1, Math.min(1, g.lane + d))
  if (next !== g.lane) { g.lane = next; g.events.push('move') }
}
export const jump = (g) => {
  if (g.status === 'playing' && g.y <= 0) { g.vy = 950; g.slide = 0; g.events.push('jump') }
}
export const duck = (g) => {
  if (g.status !== 'playing') return
  g.slide = 0.7
  if (g.y > 0) g.vy = Math.min(g.vy, -1400)
  g.events.push('duck')
}

function spawnRow(g, z) {
  g.rows++
  let coinHere = null
  if (g.coinRun > 0) {
    g.ents.push({ type: 'coin', lane: g.coinLane, z })
    coinHere = g.coinLane
    g.coinRun--
  } else if (Math.random() < 0.4) {
    g.coinRun = 4 + rnd(5)
    g.coinLane = LANES[rnd(3)]
  }
  if (g.rows - g.lastObs >= 3 && Math.random() < 0.5) {
    g.lastObs = g.rows
    const r = Math.random()
    const type = r < 0.4 ? 'low' : r < 0.65 ? 'bar' : 'wall'
    const free = LANES
      .filter((l) => l !== coinHere && (g.coinRun === 0 || l !== g.coinLane))
      .sort(() => Math.random() - 0.5)
    const n = type === 'wall' ? (Math.random() < 0.3 ? 2 : 1) : (Math.random() < 0.4 ? 2 : 1)
    free.slice(0, Math.min(n, free.length)).forEach((l) => g.ents.push({ type, lane: l, z }))
  }
}

export function step(g, dt) {
  g.t += dt
  if (g.status !== 'playing') return
  g.speed = Math.min(2300, 950 + g.dist * 0.01)
  const dz = g.speed * dt
  g.dist += dz
  g.x += (g.lane - g.x) * Math.min(1, dt * 14)
  if (g.y > 0 || g.vy > 0) {
    g.vy -= 2800 * dt
    g.y += g.vy * dt
    if (g.y <= 0) { g.y = 0; g.vy = 0 }
  }
  if (g.slide > 0) g.slide -= dt
  for (const e of g.ents) e.z -= dz
  g.spawn += dz
  while (g.spawn >= 300) { g.spawn -= 300; spawnRow(g, ZMAX - g.spawn) }

  for (const e of g.ents) {
    if (e.dead || Math.abs(e.z) > 60 || Math.abs(g.x - e.lane) > 0.5) continue
    if (e.type === 'coin') { e.dead = true; g.coins++; g.events.push('coin') }
    else if (e.type === 'low' ? g.y < 62 : e.type === 'bar' ? g.slide <= 0 : true) {
      g.status = 'over'
      g.events.push('crash')
    }
  }
  g.ents = g.ents.filter((e) => !e.dead && e.z > -120)
}

function box(ctx, x, y, w, h, r, fill) {
  ctx.fillStyle = fill
  ctx.beginPath()
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h)
  ctx.fill()
}

function drawPlayer(ctx, g) {
  const cx = lX(g.x, 1)
  const air = g.y > 0
  const sh = 1 - Math.min(g.y, 160) / 300
  ctx.fillStyle = 'rgba(0,0,0,.28)'
  ctx.beginPath(); ctx.ellipse(cx, PLAYER_Y + 4, 38 * sh, 9 * sh, 0, 0, 7); ctx.fill()

  const rolling = g.status === 'playing' && !air
  const bob = rolling ? Math.sin(g.t * 18) * 1.5 : 0
  ctx.save()
  ctx.translate(cx, PLAYER_Y - g.y)
  ctx.rotate((g.lane - g.x) * 0.35 + (air ? -0.08 : 0))
  if (g.slide > 0) ctx.scale(1.12, 0.58)

  // عجلة السكوتر (من الخلف) والمنصة
  box(ctx, -7, -20, 14, 20, 6, '#10201F')
  if (rolling) {
    ctx.fillStyle = 'rgba(246,237,214,.55)'
    for (let i = 0; i < 3; i++) ctx.fillRect(-6, -20 + ((g.t * 7 + i / 3) % 1) * 18, 12, 2)
  }
  box(ctx, -22, -27, 44, 8, 3, '#F2B632')
  box(ctx, -22, -21, 44, 2, 1, '#B9801A')
  // المقود وراء الراكب
  box(ctx, -40, -84, 80, 6, 3, '#7C8B8A')
  box(ctx, -45, -87, 11, 12, 4, '#10201F')
  box(ctx, 34, -87, 11, 12, 4, '#10201F')

  ctx.translate(0, bob)
  box(ctx, -18, -64, 14, 38, 4, '#1F2A44')
  box(ctx, 4, -64, 14, 38, 4, '#1F2A44')
  box(ctx, -20, -33, 18, 7, 3, '#F6EDD6')
  box(ctx, 2, -33, 18, 7, 3, '#F6EDD6')
  box(ctx, -25, -116, 50, 56, 10, '#0F6B63')
  box(ctx, -25, -116, 50, 10, 6, '#F2B632')
  box(ctx, -40, -108, 11, 30, 5, '#0F6B63')
  box(ctx, 29, -108, 11, 30, 5, '#0F6B63')
  ctx.fillStyle = '#D9A877'
  ctx.beginPath(); ctx.arc(-39, -78, 6, 0, 7); ctx.fill()
  ctx.beginPath(); ctx.arc(39, -78, 6, 0, 7); ctx.fill()

  ctx.save()
  ctx.beginPath(); ctx.arc(0, -148, 38, 0, 7); ctx.clip()
  if (g.head && g.head.complete && g.head.naturalWidth) ctx.drawImage(g.head, -38, -186, 76, 76)
  else { ctx.fillStyle = '#D9A877'; ctx.fillRect(-38, -186, 76, 76) }
  ctx.restore()
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 4
  ctx.beginPath(); ctx.arc(0, -148, 38, 0, 7); ctx.stroke()
  ctx.restore()
}

function drawEnt(ctx, g, e) {
  const s = proj(e.z)
  const cx = lX(e.lane, s)
  const gy = gY(s)
  const w = LANE_W * 0.78 * s
  ctx.globalAlpha = e.z > ZMAX - 700 ? Math.max(0, (ZMAX - e.z) / 700) : 1

  if (e.type === 'coin') {
    const cy = gy - (55 + Math.sin(g.t * 4 + e.z * 0.01) * 4) * s
    const r = 20 * s
    const spin = 0.35 + 0.65 * Math.abs(Math.cos(g.t * 5 + e.lane))
    ctx.fillStyle = '#F2B632'; ctx.strokeStyle = '#B9801A'; ctx.lineWidth = Math.max(1, 3 * s)
    ctx.beginPath(); ctx.ellipse(cx, cy, r * spin, r, 0, 0, 7); ctx.fill(); ctx.stroke()
    ctx.fillStyle = '#FFE08A'
    ctx.beginPath(); ctx.ellipse(cx, cy, r * spin * 0.5, r * 0.5, 0, 0, 7); ctx.fill()
  } else if (e.type === 'low') {
    const h = 60 * s
    box(ctx, cx - w / 2, gy - h, w, h, 4 * s, '#C8452E')
    box(ctx, cx - w / 2, gy - h, w, h * 0.28, 4 * s, '#F6EDD6')
  } else if (e.type === 'bar') {
    const pw = 10 * s
    box(ctx, cx - w / 2, gy - 130 * s, pw, 130 * s, 2, '#7C8B8A')
    box(ctx, cx + w / 2 - pw, gy - 130 * s, pw, 130 * s, 2, '#7C8B8A')
    box(ctx, cx - w / 2, gy - 130 * s, w, 55 * s, 3 * s, '#F2B632')
    box(ctx, cx - w / 2, gy - 112 * s, w, 18 * s, 0, '#10201F')
  } else {
    const h = 230 * s
    box(ctx, cx - w / 2, gy - h, w, h, 6 * s, '#34505A')
    box(ctx, cx - w / 2, gy - h, w, h * 0.1, 6 * s, '#C8452E')
    ctx.fillStyle = 'rgba(246,237,214,.35)'
    for (let i = 1; i < 4; i++) ctx.fillRect(cx - w * 0.36, gy - h + h * 0.2 * i + h * 0.06, w * 0.72, h * 0.07)
  }
  ctx.globalAlpha = 1
}

export function draw(ctx, g) {
  const sB = (H - HORIZON) / (PLAYER_Y - HORIZON)
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON)
  sky.addColorStop(0, '#6FA6F2'); sky.addColorStop(1, '#D6E8FB')
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, HORIZON)
  ctx.fillStyle = '#E8D6A6'; ctx.fillRect(0, HORIZON, W, H - HORIZON)

  const B = 420
  for (let k = Math.ceil(ZMAX / B); k >= 0; k--) {
    const z = k * B - (g.dist % B)
    if (z < -150) continue
    const s = proj(z), n = Math.floor(g.dist / B) + k, gy = gY(s)
    ctx.globalAlpha = z > ZMAX - 600 ? Math.max(0, (ZMAX - z) / 600) : 1
    for (const side of [-1, 1]) {
      const h = (170 + ((n * 37 + (side > 0 ? 11 : 0)) % 5) * 45) * s
      const x1 = lX(side * 1.9, s), x2 = lX(side * 3.3, s)
      const x = Math.min(x1, x2), w = Math.abs(x2 - x1)
      ctx.fillStyle = (n + (side > 0 ? 1 : 0)) % 2 ? '#F6EDD6' : '#C9B58A'
      ctx.fillRect(x, gy - h, w, h)
      ctx.fillStyle = 'rgba(11,79,74,.35)'
      ctx.fillRect(x, gy - h * 0.6, w, h * 0.12)
    }
  }
  ctx.globalAlpha = 1

  const hw = 1.5 * LANE_W * sB
  ctx.fillStyle = '#24363A'
  ctx.beginPath()
  ctx.moveTo(W / 2 - 3, HORIZON); ctx.lineTo(W / 2 + 3, HORIZON)
  ctx.lineTo(W / 2 + hw, H); ctx.lineTo(W / 2 - hw, H); ctx.fill()
  ctx.strokeStyle = '#F2B632'; ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(W / 2 - 3, HORIZON); ctx.lineTo(W / 2 - hw, H)
  ctx.moveTo(W / 2 + 3, HORIZON); ctx.lineTo(W / 2 + hw, H)
  ctx.stroke()

  const D = 260
  ctx.fillStyle = 'rgba(246,237,214,.85)'
  for (let k = Math.ceil(ZMAX / D); k >= 0; k--) {
    const z0 = k * D - (g.dist % D)
    if (z0 < -190) continue
    const s0 = proj(z0), s1 = proj(z0 + 110)
    for (const b of [-0.5, 0.5]) {
      const w0 = 2.5 * s0, w1 = 2.5 * s1
      ctx.beginPath()
      ctx.moveTo(lX(b, s1) - w1, gY(s1)); ctx.lineTo(lX(b, s1) + w1, gY(s1))
      ctx.lineTo(lX(b, s0) + w0, gY(s0)); ctx.lineTo(lX(b, s0) - w0, gY(s0))
      ctx.fill()
    }
  }

  const list = [...g.ents, { type: 'player', z: 0 }].sort((a, b) => b.z - a.z)
  for (const e of list) {
    if (e.type === 'player') drawPlayer(ctx, g)
    else drawEnt(ctx, g, e)
  }

  if (g.status === 'over') { ctx.fillStyle = 'rgba(200,69,46,.28)'; ctx.fillRect(0, 0, W, H) }
}
