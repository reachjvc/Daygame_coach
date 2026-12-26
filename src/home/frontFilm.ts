/**
 * THE FRONT PAGE'S FILM, drawn live on a canvas (no video file to load).
 *
 * A man pushes a stone up a mountain at night. It rolls back. The stone turns
 * out to be a lie he believes. He breaks it (the visitor's tap, or by itself),
 * runs to the top, and the sun comes up. `HomePage` lays the words over it.
 *
 * World units are CSS pixels at zoom 1; y grows downwards, x is uphill.
 */

export const BEATS = ["push", "lie", "break", "climb", "top"] as const
export type Beat = (typeof BEATS)[number]
/** What the page is told: each scene as it starts, and the moment the stone slips. */
export type Moment = Beat | "slip"

/** What men say to themselves; each is carved into the stone in turn. */
export const LIES = [["It calms", "me down"], ["Just", "this once"], ["I’ll quit", "on Monday"]] as const
/** What he runs past on the way up: the tools themselves. */
export const SIGNS = ["Break the lies", "Plan hard moments", "Beat the craving"] as const

export interface Film {
  /** Break the stone now; does nothing unless the stone is waiting for it. */
  strike: () => void
  replay: () => void
  stop: () => void
}

type Rgb = readonly [number, number, number]
type Pt = [number, number]

const PUSH_END = 4.6
const SLIP_AT = 2.7
const LIE_EACH = 1.5
const LIE_END = LIE_EACH * LIES.length + 0.4
const HIT_AT = 0.42
const BREAK_END = 3
const CLIMB_END = 5
const STONE_R = 74
const STONE_X = 330
const SUMMIT = 1900
const SIGN_X = [760, 1130, 1500]

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c) }
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
const css = (c: Rgb, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`

/** The same "random" picture on every visit. */
function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

/** The mountain he climbs: a steady slope that rounds off into the top. */
export function groundY(x: number): number {
  const over = Math.max(0, ((x - SUMMIT + 200) / 200) * 0.9), bend = Math.min(over, 2.2)
  const rise = Math.min(x, SUMMIT - 200) + 200 * (Math.sin(bend) + Math.cos(bend) * (over - bend))
  const fade = clamp((SUMMIT - x) / 300)
  return -0.4 * rise + (Math.sin(x * 0.021) * 5 + Math.sin(x * 0.057) * 2) * fade
}
const slope = (x: number) => Math.atan2(groundY(x + 4) - groundY(x - 4), 8)

/** Cuts a polygon down to the side of the line that is nearer to `a` than to `b`. */
function nearer(poly: Pt[], a: Pt, b: Pt): Pt[] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = b[0] - a[0], ny = b[1] - a[1]
  const side = (p: Pt) => (p[0] - mx) * nx + (p[1] - my) * ny
  const out: Pt[] = []
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], sp = side(p), sq = side(q)
    if (sp <= 0) out.push(p)
    if (sp * sq < 0) { const t = sp / (sp - sq); out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]) }
  })
  return out
}

interface Shard { poly: Pt[]; cx: number; cy: number; light: number; x: number; y: number; vx: number; vy: number; a: number; va: number }

export function makeShards(): Shard[] {
  const rnd = seeded(11)
  const rim: Pt[] = Array.from({ length: 13 }, (_, i) => {
    const a = (i / 13) * Math.PI * 2, r = STONE_R * (0.92 + rnd() * 0.1)
    return [Math.cos(a) * r, Math.sin(a) * r]
  })
  const seeds: Pt[] = Array.from({ length: 24 }, (_, i) => {
    const a = i * 2.4 + rnd() * 0.5, r = STONE_R * 0.95 * Math.sqrt((i + 0.5) / 24)
    return [Math.cos(a) * r, Math.sin(a) * r]
  })
  return seeds.map((s) => {
    const poly = seeds.reduce((p, o) => (o === s ? p : nearer(p, s, o)), rim)
    const cx = poly.reduce((n, p) => n + p[0], 0) / poly.length, cy = poly.reduce((n, p) => n + p[1], 0) / poly.length
    return { poly: poly.map((p): Pt => [p[0] - cx, p[1] - cy]), cx, cy, light: rnd(), x: 0, y: 0, vx: 0, vy: 0, a: 0, va: 0 }
  }).filter((s) => s.poly.length > 2)
}

/** One body position. Hands are measured from the shoulder, in body lengths of about 90. */
interface Pose { lean: number; hip: number; hx: number; hy: number; gx: number; gy: number; blade: number; stride: number }
const POSE: Record<"push" | "stand" | "wind" | "hit" | "run" | "win", Pose> = {
  push: { lean: 0.72, hip: 37, hx: 29, hy: 4, gx: 29, gy: 14, blade: 2.5, stride: 17 },
  stand: { lean: 0.06, hip: 43, hx: 8, hy: 30, gx: -8, gy: 29, blade: 1.9, stride: 7 },
  wind: { lean: -0.3, hip: 37, hx: -10, hy: -27, gx: -4, gy: -27, blade: -2.5, stride: 19 },
  hit: { lean: 0.62, hip: 33, hx: 31, hy: 8, gx: 27, gy: 13, blade: 0.35, stride: 25 },
  run: { lean: 0.34, hip: 40, hx: 16, hy: 19, gx: -14, gy: 18, blade: -2.75, stride: 26 },
  win: { lean: 0, hip: 44, hx: 21, hy: -29, gx: -15, gy: 27, blade: -1.2, stride: 10 },
}
const between = (a: Pose, b: Pose, t: number): Pose => {
  const k = ease(t), o = {} as Pose
  for (const n of Object.keys(a) as (keyof Pose)[]) o[n] = lerp(a[n], b[n], k)
  return o
}

/** Where the knee or elbow goes, for two bones of length `l`. */
function joint(ax: number, ay: number, bx: number, by: number, l: number, bend: number): Pt {
  const dx = bx - ax, dy = by - ay, d = Math.max(1, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0, l * l - (d * d) / 4)) * bend
  return [(ax + bx) / 2 + (dy / d) * h, (ay + by) / 2 - (dx / d) * h]
}

interface Bit { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; hot: boolean }

export function startFilm(canvas: HTMLCanvasElement, onBeat: (m: Moment) => void, still: boolean): Film | null {
  const ctx = canvas.getContext("2d")
  if (!ctx) return null
  const c = ctx
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  /** The theme's own colours, so the film follows app/theme.css. */
  const token = (name: string): Rgb => {
    if (!probe) return [0, 0, 0]
    probe.fillStyle = getComputedStyle(canvas).getPropertyValue(name).trim()
    probe.fillRect(0, 0, 1, 1)
    const d = probe.getImageData(0, 0, 1, 1).data
    return [d[0], d[1], d[2]]
  }
  const FIRE = token("--primary"), BASE = token("--background"), PALE = token("--foreground"), SLATE = token("--card")
  const NIGHT: Rgb = mix(BASE, [8, 14, 34], 0.8), GOLD = mix(FIRE, [255, 226, 150], 0.65), BLACK = mix(BASE, [0, 0, 0], 0.45)
  const font = getComputedStyle(canvas).fontFamily

  let w = 0, h = 0, S = 1, dpr = 1
  let beat = 0, t = 0, clock = 0, last = 0, raf = 0
  let hero = 130, step = 0, stone = STONE_X - 90, roll = 0
  let broken = false, shake = 0, flash = 0, ring = -1, slow = 0, dawn = 0
  let cam = { x: 200, y: groundY(200) - 40, z: 1 }
  let bits: Bit[] = []
  let shards = makeShards()
  const rnd = seeded(77)
  const stars = Array.from({ length: 130 }, () => ({ x: rnd(), y: rnd() * 0.7, r: 0.4 + rnd() * 1.1, p: rnd() * 6 }))
  const ranges = [0, 1, 2].map((k) => Array.from({ length: 40 }, () => [0.35 + rnd() * 0.65, 0.3 + rnd() * 0.4, k] as const))
  const pines = Array.from({ length: 34 }, () => ({ x: -500 + rnd() * 2250, s: 0.5 + rnd() * 0.9 }))

  function size() {
    const box = canvas.getBoundingClientRect()
    w = box.width; h = box.height
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
    S = clamp(Math.min(w / 390, h / 740), 0.78, 1.5)
  }

  function burst(x: number, y: number, n: number, speed: number, hot: boolean) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = speed * (0.25 + Math.random())
      const max = 0.5 + Math.random() * (hot ? 1.3 : 0.8)
      bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.35, life: max, max, size: 1 + Math.random() * (hot ? 2.6 : 5), hot })
    }
  }

  function enter(n: number) {
    beat = n; t = 0
    onBeat(BEATS[n])
  }

  function reset() {
    hero = 130; step = 0; stone = STONE_X - 90; roll = 0; broken = false; shake = flash = slow = dawn = 0; ring = -1
    bits = []; shards = makeShards()
    cam = { x: 200, y: groundY(200) - 40, z: 1 }
    enter(0)
  }

  function smash() {
    broken = true; shake = 1; flash = 1; ring = 0; slow = 0.55
    const y = groundY(stone) - STONE_R * 0.93
    shards.forEach((s) => {
      s.x = stone + s.cx; s.y = y + s.cy
      const f = 5 + Math.random() * 4
      s.vx = s.cx * f + 170; s.vy = s.cy * f - 230; s.va = (Math.random() - 0.5) * 13
    })
    burst(stone - 30, y, 110, 520, true)
    burst(stone, y, 40, 230, false)
  }

  function advance(real: number) {
    clock += real; t += real
    slow = Math.max(0, slow - real)
    const dt = slow > 0 ? real * 0.12 : real
    const name = BEATS[beat]
    if (name === "push") {
      if (t >= SLIP_AT && t - real < SLIP_AT) onBeat("slip")
      if (t < SLIP_AT) {
        const v = 34 * (0.55 + 0.45 * Math.sin(t * 5)) * (1 - 0.65 * clamp((t - 1.6) / 1.1))
        stone += v * dt; step += v * dt * 0.09
      } else {
        const v = 210 * Math.sin(clamp((t - SLIP_AT) / 1.35) * Math.PI)
        stone -= v * dt * 0.62; step -= v * dt * 0.05
        if (v > 60 && Math.random() < 0.6) burst(hero - 8, groundY(hero), 1, 60, false)
      }
      hero = stone - STONE_R - 27
      roll = stone / STONE_R
      if (t > PUSH_END) enter(1)
    } else if (name === "lie") {
      hero = lerp(hero, stone - STONE_R - 46, 1 - Math.exp(-3 * dt))
      if (t > LIE_END) enter(2)
    } else if (name === "break") {
      if (!broken && t >= HIT_AT) smash()
      if (t > BREAK_END) enter(3)
    } else if (name === "climb") {
      const k = clamp(t / CLIMB_END), from = STONE_X - STONE_R - 60
      const x = lerp(from, SUMMIT + 20, k < 0.12 ? (k * k) / 0.2256 : (k - 0.06) / 0.94)
      step += Math.max(0, x - hero) * 0.052
      hero = Math.max(hero, x)
      if (Math.random() < 0.35) burst(hero - 6, groundY(hero), 1, 45, false)
      if (t > CLIMB_END) { enter(4); burst(hero, groundY(hero) - 60, 50, 300, true) }
    }
    const day = name === "climb" ? 0.62 * ease(t / CLIMB_END) : name === "top" ? 0.62 + 0.38 * ease(t / 2.2) : 0
    dawn = Math.max(dawn, day)

    for (const b of bits) {
      b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt
      b.vy += (b.hot ? 420 : 60) * dt; b.vx *= Math.exp(-1.3 * dt)
    }
    bits = bits.filter((b) => b.life > 0)
    if (broken) for (const s of shards) {
      s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt
      const g = groundY(s.x) - 7
      if (s.y > g) { s.y = g; s.vy *= -0.32; s.vx = s.vx * 0.6 - 26; s.va *= 0.5 }
    }
    shake = Math.max(0, shake - real * 1.7); flash = Math.max(0, flash - real * 2.8)
    if (ring >= 0) ring += dt * 2.2

    const mid = (hero + stone) / 2
    const aim = name === "push" ? { x: mid + 20, y: groundY(mid) - 50, z: 1 }
      : name === "lie" ? { x: stone - 26, y: groundY(stone) - 58, z: 1.24 }
      : name === "break" ? { x: stone - 30, y: groundY(stone) - 58, z: broken ? 1.08 : 1.34 }
      : name === "climb" ? { x: hero + 46, y: groundY(hero + 30) - 58, z: 0.92 }
      : { x: hero, y: groundY(hero) - 66, z: 1.22 }
    const follow = 1 - Math.exp(-(name === "climb" ? 5 : 2.6) * real)
    cam = { x: lerp(cam.x, aim.x, follow), y: lerp(cam.y, aim.y, follow), z: lerp(cam.z, aim.z, follow) }
  }

  const anchorY = () => h * 0.57

  function sky() {
    const g = c.createLinearGradient(0, 0, 0, h * 0.8)
    g.addColorStop(0, css(mix(BASE, mix(NIGHT, FIRE, 0.14), dawn)))
    g.addColorStop(0.5, css(mix(NIGHT, mix(NIGHT, FIRE, 0.52), dawn)))
    g.addColorStop(1, css(mix(mix(NIGHT, SLATE, 0.7), GOLD, dawn)))
    c.fillStyle = g; c.fillRect(0, 0, w, h)
    for (const s of stars) {
      const a = (0.35 + 0.45 * Math.sin(clock * 1.4 + s.p)) * (1 - dawn)
      if (a <= 0) continue
      c.fillStyle = css(PALE, a); c.beginPath(); c.arc(s.x * w, s.y * h, s.r, 0, 7); c.fill()
    }
    const mx = w * 0.82, my = h * (0.34 + dawn * 0.4), mr = 24 * S
    if (dawn < 0.6) {
      const a = 1 - dawn / 0.6
      const glow = c.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 5)
      glow.addColorStop(0, css(PALE, 0.22 * a)); glow.addColorStop(1, css(PALE, 0))
      c.fillStyle = glow; c.fillRect(0, 0, w, h)
      c.fillStyle = css(PALE, 0.9 * a); c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill()
    }
    if (dawn > 0.35) {
      const k = clamp((dawn - 0.35) / 0.65), sx = w / 2, sy = h * lerp(0.86, 0.53, ease(k)), sr = 84 * S
      c.save(); c.globalCompositeOperation = "lighter"; c.translate(sx, sy); c.rotate(clock * 0.03)
      for (let i = 0; i < 14; i++) {
        c.rotate((Math.PI * 2) / 14)
        const len = Math.max(w, h) * 0.85, wide = len * (i % 2 ? 0.07 : 0.12)
        const ray = c.createLinearGradient(0, 0, len, 0)
        ray.addColorStop(0, css(GOLD, 0.17 * k)); ray.addColorStop(1, css(FIRE, 0))
        c.fillStyle = ray; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, -wide); c.lineTo(len, wide); c.fill()
      }
      c.restore()
      const halo = c.createRadialGradient(sx, sy, sr * 0.7, sx, sy, sr * 4)
      halo.addColorStop(0, css(GOLD, 0.7 * k)); halo.addColorStop(0.35, css(FIRE, 0.32 * k)); halo.addColorStop(1, css(FIRE, 0))
      c.fillStyle = halo; c.fillRect(0, 0, w, h)
      const disc = c.createLinearGradient(0, sy - sr, 0, sy + sr)
      disc.addColorStop(0, css(mix(GOLD, [255, 255, 255], 0.6), k)); disc.addColorStop(1, css(mix(GOLD, FIRE, 0.5), k))
      c.fillStyle = disc; c.beginPath(); c.arc(sx, sy, sr, 0, 7); c.fill()
    }
  }

  function mountains() {
    ranges.forEach((peaks, k) => {
      const wide = (150 + k * 35) * S, high = (190 - k * 38) * S
      const base = h * (0.66 + k * 0.06) + (cam.y * -0.03 * (k + 1)) * S
      const off = (cam.x + 700) * (0.05 + k * 0.07) * S
      const far = mix(mix(NIGHT, SLATE, 0.85 - k * 0.32), mix(FIRE, NIGHT, 0.48 + k * 0.15), dawn * 0.85)
      const first = Math.floor(off / wide) - 1
      for (let i = first; i * wide - off < w + wide; i++) {
        const [tall, bend] = peaks[((i % 40) + 40) % 40]
        const x = i * wide - off, top = base - tall * high, px = x + wide * (0.25 + bend)
        const left = x - wide * 0.45, right = x + wide * 1.45, foot = base + 14 * S
        c.fillStyle = css(far); c.beginPath(); c.moveTo(left, foot); c.lineTo(px, top); c.lineTo(right, foot); c.fill()
        c.fillStyle = css(mix(far, [0, 0, 0], 0.22)); c.beginPath(); c.moveTo(px, top); c.lineTo(px + wide * 0.12, base - tall * high * 0.45); c.lineTo(px - wide * 0.05, foot); c.lineTo(right, foot); c.fill()
        if (k < 2) {
          const cap = tall * high * 0.24, run = (n: number) => (cap * Math.abs(n - px)) / (tall * high + 14 * S)
          c.fillStyle = css(mix(mix(far, PALE, 0.42), GOLD, dawn * 0.45), 0.85); c.beginPath(); c.moveTo(px, top)
          c.lineTo(px - run(left), top + cap); c.lineTo(px - run(left) * 0.35, top + cap * 0.72); c.lineTo(px, top + cap * 1.15); c.lineTo(px + run(right) * 0.4, top + cap * 0.7); c.lineTo(px + run(right), top + cap); c.fill()
        }
      }
      c.fillStyle = css(far); c.fillRect(0, base + 13 * S, w, h)
      const mist = c.createLinearGradient(0, base - 60 * S, 0, base + 30 * S), m = mix(mix(NIGHT, SLATE, 0.9), GOLD, dawn * 0.6)
      mist.addColorStop(0, css(m, 0)); mist.addColorStop(1, css(m, 0.4))
      c.fillStyle = mist; c.fillRect(0, base - 60 * S, w, h)
    })
  }

  function pine(x: number, s: number) {
    const y = groundY(x) + 5
    c.fillStyle = css(mix(BLACK, NIGHT, 0.5))
    for (let i = 0; i < 4; i++) {
      const a = 17 * s * (1 - i * 0.2), b = y - i * 15 * s
      c.beginPath(); c.moveTo(x - a, b); c.lineTo(x + Math.sin(clock + x) * 0.8, b - 27 * s); c.lineTo(x + a, b); c.fill()
    }
  }

  function ground() {
    const half = w / 2 / (S * cam.z) + 60
    for (const p of pines) if (Math.abs(p.x - cam.x) < half) pine(p.x, p.s)
    const from = cam.x - half, to = cam.x + half, deep = cam.y + h
    c.beginPath(); c.moveTo(from, deep)
    for (let x = from; x <= to; x += 8) c.lineTo(x, groundY(x))
    c.lineTo(to, deep)
    const y = groundY(cam.x), fill = c.createLinearGradient(0, y - 40, 0, y + 190)
    fill.addColorStop(0, css(mix(mix(BASE, SLATE, 0.45), FIRE, dawn * 0.12))); fill.addColorStop(1, css(BASE))
    c.fillStyle = fill; c.fill()
    c.beginPath()
    for (let x = from; x <= to; x += 8) c.lineTo(x, groundY(x))
    c.strokeStyle = css(mix(mix(SLATE, PALE, 0.35), GOLD, dawn), 0.9); c.lineWidth = 2; c.stroke()
    SIGN_X.forEach((x, i) => { if ((beat === 2 || beat === 3) && Math.abs(x - cam.x) < half + 120) sign(x, SIGNS[i]) })
  }

  function sign(x: number, words: string) {
    const y = groundY(x), up = ease((hero - x + 330) / 150)
    if (up <= 0) return
    c.save(); c.translate(x, y); c.scale(up, up)
    c.fillStyle = css(mix(SLATE, BLACK, 0.4)); c.fillRect(-3, -128, 6, 132)
    c.font = `700 17px ${font}`; c.textAlign = "center"; c.textBaseline = "middle"
    const wide = c.measureText(words).width / 2 + 15
    c.fillStyle = css(FIRE); c.beginPath(); c.moveTo(-wide, -151); c.lineTo(wide, -151); c.lineTo(wide + 17, -132); c.lineTo(wide, -113); c.lineTo(-wide, -113); c.fill()
    c.fillStyle = css(BLACK); c.fillText(words, 2, -131)
    c.restore()
  }

  function shard(s: Shard, crack: number) {
    c.beginPath(); s.poly.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath()
    const lit = clamp(0.5 - (s.cy + s.cx * 0.35) / (STONE_R * 2.4) + (s.light - 0.5) * 0.25)
    const rock = mix(mix(BLACK, SLATE, 0.85), mix(SLATE, PALE, 0.4), lit)
    c.fillStyle = css(rock); c.fill()
    c.strokeStyle = crack > 0 ? css(mix(FIRE, GOLD, crack * 0.6), crack) : css(rock)
    c.lineWidth = crack > 0 ? 0.6 + crack * 2 : 1; c.stroke()
  }

  function boulder() {
    if (broken) {
      const old = beat > 3 ? 0 : 1
      if (old) for (const s of shards) { c.save(); c.translate(s.x, s.y); c.rotate(s.a); shard(s, clamp(1 - t / 1.6) * (beat === 2 ? 1 : 0)); c.restore() }
      return
    }
    const name = BEATS[beat], heat = name === "lie" ? ease(t / 0.8) : name === "break" ? 1 : 0
    const x = stone, y = groundY(stone) - STONE_R * 0.93
    c.save(); c.translate(x, y)
    if (heat > 0) {
      const glow = c.createRadialGradient(0, 0, STONE_R * 0.7, 0, 0, STONE_R * 2)
      glow.addColorStop(0, css(FIRE, 0.35 * heat)); glow.addColorStop(1, css(FIRE, 0))
      c.fillStyle = glow; c.fillRect(-STONE_R * 2, -STONE_R * 2, STONE_R * 4, STONE_R * 4)
    }
    c.save(); c.rotate(roll)
    const crack = name === "lie" ? 0.12 * heat * (1 + 0.5 * Math.sin(t * 5)) : name === "break" ? 0.25 + t : 0
    for (const s of shards) { c.save(); c.translate(s.cx, s.cy); shard(s, crack); c.restore() }
    c.restore()
    if (heat > 0) {
      const at = name === "lie" ? Math.min(LIES.length - 1, Math.floor(t / LIE_EACH)) : LIES.length - 1
      const local = name === "lie" ? t - at * LIE_EACH : 1, a = ease(local / 0.35)
      const out = name === "lie" && at < LIES.length - 1 ? clamp((LIE_EACH - local) / 0.22) : 1
      c.globalAlpha = a * out; c.textAlign = "center"; c.textBaseline = "middle"
      c.font = `800 25px ${font}`; c.shadowColor = css(FIRE); c.shadowBlur = 22 * dpr
      c.fillStyle = css(mix(GOLD, [255, 255, 255], 0.45))
      LIES[at].forEach((line, i) => c.fillText(line, 0, i * 29 - 14 + (1 - a) * 8, STONE_R * 1.75))
    }
    c.restore()
  }

  function pose(): Pose {
    const name = BEATS[beat]
    if (name === "push") return POSE.push
    if (name === "lie") return t > LIE_END - 0.35 ? between(POSE.stand, POSE.wind, (t - LIE_END + 0.35) / 0.35) : between(POSE.push, POSE.stand, t / 0.6)
    if (name === "break") return t < HIT_AT - 0.1 ? between(POSE.stand, POSE.wind, t / 0.25) : t < 1.9 ? between(POSE.wind, POSE.hit, (t - HIT_AT + 0.1) / 0.1) : between(POSE.hit, POSE.stand, (t - 1.9) / 0.6)
    if (name === "climb") return between(POSE.stand, POSE.run, t / 0.4)
    return between(POSE.run, POSE.win, t / 0.7)
  }

  function man() {
    const p = pose(), y = groundY(hero), tilt = slope(hero), moving = BEATS[beat] === "climb" || BEATS[beat] === "push"
    const bob = BEATS[beat] === "climb" ? Math.abs(Math.sin(step)) * 5 : Math.sin(clock * 2) * 0.8
    const hipX = hero, hipY = y - p.hip - bob
    const sx = hipX + Math.sin(p.lean) * 32, sy = hipY - Math.cos(p.lean) * 32
    const armed = beat > 0
    const skin = mix(BLACK, NIGHT, 0.35), edge = mix(mix(SLATE, PALE, 0.55), GOLD, Math.max(dawn, beat === 1 || beat === 2 ? 0.55 : 0))
    const foot = (o: number): Pt => {
      if (!moving) return [hero + o * p.stride, groundY(hero + o * p.stride)]
      const a = step + (o > 0 ? 0 : Math.PI), fx = hero + Math.cos(a) * p.stride - (beat === 0 ? 15 : 0)
      return [fx, groundY(fx) - Math.max(0, -Math.sin(a)) * (beat === 0 ? 7 : 17)]
    }
    const swing = BEATS[beat] === "climb" ? Math.sin(step) * 13 : 0
    const limb = (ax: number, ay: number, bx: number, by: number, l: number, bend: number, thick: number) => {
      const [kx, ky] = joint(ax, ay, bx, by, l, bend)
      c.lineWidth = thick; c.beginPath(); c.moveTo(ax, ay); c.lineTo(kx, ky); c.lineTo(bx, by); c.stroke()
    }
    const hand: Pt = [sx + p.hx + swing, sy + p.hy], other: Pt = [sx + p.gx - swing, sy + p.gy]
    const blade = p.blade + (moving ? 0 : tilt * 0.3)
    c.lineCap = "round"; c.lineJoin = "round"

    // the scarf: his one bright thing, always blowing back
    const wind = BEATS[beat] === "climb" ? 1.5 : 1, tail = 42 * (BEATS[beat] === "climb" ? 1.25 : 1)
    for (const lag of [0, 0.7]) {
      c.beginPath(); c.moveTo(sx, sy - 4)
      for (let i = 1; i <= 9; i++) c.lineTo(sx - (i / 9) * tail, sy - 4 + Math.sin(clock * 7 * wind - i * 0.75 - lag) * i * 0.95 + i * (1.1 + lag) / wind)
      c.strokeStyle = css(mix(FIRE, BLACK, lag * 0.35)); c.lineWidth = 6 - lag * 2; c.stroke()
    }
    const body = (grow: number, colour: string) => {
      c.strokeStyle = colour; c.fillStyle = colour
      const a = foot(1), b = foot(-1)
      limb(sx - 4, sy + 4, other[0], other[1], 19, 1, 9 + grow)
      c.lineWidth = 6 + grow; c.beginPath(); c.arc(other[0], other[1], 1.5, 0, 7); c.stroke()
      const px = Math.cos(p.lean), py = Math.sin(p.lean)
      for (const f of [b, a]) {
        limb(hipX, hipY, f[0], f[1] - 4, 25, -1, 12 + grow)
        c.lineWidth = 8 + grow; c.beginPath(); c.moveTo(f[0] - 2, f[1] - 4); c.lineTo(f[0] + 8, f[1] - 4 + tilt * 8); c.stroke()
      }
      c.lineWidth = 7 + grow; c.beginPath()
      c.moveTo(sx - px * 11, sy - py * 11 + 3); c.lineTo(sx + px * 10, sy + py * 10 + 3)
      c.lineTo(hipX + px * 5, hipY + py * 5); c.lineTo(hipX - px * 6, hipY - py * 6); c.closePath(); c.stroke(); c.fill()
      const nx = sx + Math.sin(p.lean) * 15 + 2, ny = sy - Math.cos(p.lean) * 15
      c.lineWidth = 8 + grow; c.beginPath(); c.moveTo(sx, sy); c.lineTo(nx, ny); c.stroke()
      c.beginPath(); c.ellipse(nx, ny - 1, 8.5 + grow / 2, 10 + grow / 2, p.lean * 0.6, 0, 7); c.fill()
    }
    const sword = () => {
      const ux = Math.cos(blade), uy = Math.sin(blade), [x0, y0] = armed ? hand : [sx - 10, sy + 2]
      const dirX = armed ? ux : -0.45, dirY = armed ? uy : -0.89
      if (!armed) { c.strokeStyle = css(edge); c.lineWidth = 4; c.beginPath(); c.moveTo(x0 + 20, y0 + 38); c.lineTo(x0 + dirX * 24, y0 + dirY * 24); c.stroke(); return }
      c.save(); c.shadowColor = css(beat >= 2 ? FIRE : edge); c.shadowBlur = (beat >= 2 ? 18 : 6) * dpr
      c.strokeStyle = css(beat >= 2 ? mix(GOLD, [255, 255, 255], 0.55) : edge); c.lineWidth = 4.5
      c.beginPath(); c.moveTo(x0 + dirX * 8, y0 + dirY * 8); c.lineTo(x0 + dirX * 58, y0 + dirY * 58); c.stroke(); c.restore()
      c.strokeStyle = css(FIRE); c.lineWidth = 4
      c.beginPath(); c.moveTo(x0 + dirX * 8 - dirY * 8, y0 + dirY * 8 + dirX * 8); c.lineTo(x0 + dirX * 8 + dirY * 8, y0 + dirY * 8 - dirX * 8); c.stroke()
    }
    if (!armed) sword()
    body(3, css(edge)); body(0, css(skin))
    if (armed) sword()
    c.strokeStyle = css(edge); limb(sx, sy + 3, hand[0], hand[1], 19, 1, 11.5)
    c.strokeStyle = css(skin); limb(sx, sy + 3, hand[0], hand[1], 19, 1, 9)
    c.strokeStyle = css(FIRE); c.lineWidth = 7; c.beginPath(); c.moveTo(sx - 6, sy - 4); c.lineTo(sx + 7, sy - 3); c.stroke()

    if (BEATS[beat] === "break" && t > HIT_AT - 0.1 && t < HIT_AT + 0.45) {
      const k = clamp(1 - (t - HIT_AT) / 0.45)
      c.save(); c.globalCompositeOperation = "lighter"; c.strokeStyle = css(GOLD, 0.8 * k); c.lineWidth = 15 * k
      c.beginPath(); c.arc(sx, sy, 78, -2.3, 0.4); c.stroke(); c.restore()
    }
  }

  function draw() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    sky(); mountains()
    c.save()
    const q = shake * shake * 13
    c.translate(w / 2 + Math.sin(clock * 71) * q, anchorY() + Math.cos(clock * 83) * q)
    c.scale(S * cam.z, S * cam.z); c.translate(-cam.x, -cam.y)
    ground(); boulder(); man()
    for (const b of bits) {
      const a = b.life / b.max
      c.fillStyle = b.hot ? css(mix(FIRE, GOLD, a), a) : css(mix(SLATE, PALE, 0.35), a * 0.45)
      c.beginPath(); c.arc(b.x, b.y, b.size * (b.hot ? a : 1.6 - a * 0.6), 0, 7); c.fill()
    }
    if (ring >= 0 && ring < 1) {
      c.strokeStyle = css(GOLD, (1 - ring) * 0.8); c.lineWidth = 9 * (1 - ring)
      c.beginPath(); c.arc(stone, groundY(stone) - STONE_R, 40 + ring * 330, 0, 7); c.stroke()
    }
    c.restore()
    // the words sit on the top part and the button on the bottom part: keep both readable
    const top = c.createLinearGradient(0, 0, 0, h * 0.46)
    top.addColorStop(0, css(BASE, 0.72)); top.addColorStop(0.55, css(BASE, 0.42)); top.addColorStop(1, css(BASE, 0))
    c.fillStyle = top; c.fillRect(0, 0, w, h * 0.46)
    const low = c.createLinearGradient(0, h * 0.7, 0, h)
    low.addColorStop(0, css(BASE, 0)); low.addColorStop(0.6, css(BASE, 0.94)); low.addColorStop(1, css(BASE))
    c.fillStyle = low; c.fillRect(0, h * 0.7, w, h * 0.3)
    if (flash > 0) { c.fillStyle = css(mix(GOLD, [255, 255, 255], 0.6), flash * 0.5); c.fillRect(0, 0, w, h) }
  }

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0)
    last = now
    advance(dt); draw()
    raf = requestAnimationFrame(frame)
  }

  function finalPicture() {
    broken = true; hero = SUMMIT + 20; dawn = 1; beat = 4; t = 9
    cam = { x: hero, y: groundY(hero) - 66, z: 1.22 }
    draw()
  }

  const watch = new ResizeObserver(() => { size(); if (still) finalPicture() })
  watch.observe(canvas)
  size()
  if (still) { onBeat("top"); finalPicture() } else { reset(); raf = requestAnimationFrame((n) => { last = n; frame(n) }) }

  return {
    strike: () => { if (BEATS[beat] === "lie") enter(2) },
    replay: () => { if (!still) reset() },
    stop: () => { cancelAnimationFrame(raf); watch.disconnect() },
  }
}
