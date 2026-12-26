/**
 * THE FRONT PAGE'S FILM, drawn live on a canvas (no video file to load).
 *
 * A man pushes a stone up a mountain at night. It rolls back. The stone turns
 * out to be a lie he believes. He breaks it (the visitor's tap, or by itself),
 * runs to the top, and the sun comes up. `HomePage` lays the words over it.
 * From there two more tops can be reached: Dating (evening) and Life (morning),
 * see `frontPlaces.ts`. How he runs: `frontRunner.ts`; how he steps and stands:
 * `frontFeet.ts`; the hill and the stone's weight: `frontHill.ts`.
 *
 * World units are CSS pixels at zoom 1; y grows downwards, x is uphill.
 */
import { moveFeet, plant } from "./frontFeet"
import { groundY, moveStone, PEAKS, SLIP_AT, slope, STONE_R, STONE_START, stoneSide, stoneY, type Stone } from "./frontHill"
import { armAt, bodyRise, footAt, RUN } from "./frontRunner"
import { city, clamp, css, ease, lerp, mix, morning, seeded, tree, woman, type Rgb } from "./frontScenery"

export const BEATS = ["push", "lie", "break", "climb", "top"] as const
export type Beat = (typeof BEATS)[number]
/** What the page is told: each scene as it starts, the moment the stone slips, and each torch he lights on the way up. */
export type Moment = Beat | "slip" | "torch0" | "torch1" | "torch2"

/** What men say to themselves; each is carved into the stone in turn. */
export const LIES = [["It calms", "me down"], ["Just", "this once"], ["I’ll quit", "on Monday"]] as const
export interface Film {
  /** Break the stone now; does nothing unless the stone is waiting for it. */
  strike: () => void
  replay: () => void
  /** Run to a top (0 Quit, 1 Dating, 2 Life); during the film, skip to it. */
  go: (place: number) => void
  stop: () => void
}

type Pt = [number, number]

const PUSH_END = 4.9
const LIE_EACH = 1.5
const LIE_END = LIE_EACH * LIES.length + 0.4
const HIT_AT = 0.5
const BREAK_END = 3
/** The torches he lights on the way to the first top. */
const TORCH_X = [640, 1080, 1520] as const
const CLIMB_SPEED = 265
const TRAVEL_SPEED = 340
/** Room the page's own buttons take at the bottom of the screen. */
const BOTTOM = 222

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
/** The sword hangs down his back; drawing it swings the point behind him, up and over. */
const ON_BACK = 1.6, TURN = Math.PI * 2
/** How far the camera stands to the side of him on each top, to fit her or the tree. */
const SIDE = [0, 26, -40]
const POSE: Record<"push" | "shoved" | "stand" | "reach" | "over" | "wind" | "hit" | "win" | "greet" | "open", Pose> = {
  push: { lean: 0.72, hip: 38, hx: 29, hy: 4, gx: 29, gy: 14, blade: ON_BACK, stride: 17 },
  shoved: { lean: 0.42, hip: 39, hx: 25, hy: 2, gx: 25, gy: 13, blade: ON_BACK, stride: 17 },
  stand: { lean: 0.04, hip: 48.5, hx: 8, hy: 30, gx: -8, gy: 29, blade: TURN + 1.9, stride: 9 },
  reach: { lean: 0.06, hip: 48, hx: -13, hy: -11, gx: -5, gy: 29, blade: ON_BACK, stride: 11 },
  over: { lean: 0, hip: 46, hx: 12, hy: -29, gx: -8, gy: 27, blade: TURN - 1.5, stride: 11 },
  wind: { lean: -0.24, hip: 38, hx: -10, hy: -27, gx: -4, gy: -27, blade: TURN - 2.5, stride: 19 },
  hit: { lean: 0.62, hip: 36, hx: 31, hy: 8, gx: 27, gy: 13, blade: TURN + 0.35, stride: 25 },
  win: { lean: -0.04, hip: 47.5, hx: 17, hy: -32, gx: -15, gy: 24, blade: TURN - 1.3, stride: 11 },
  greet: { lean: 0.04, hip: 48, hx: 21, hy: -17, gx: -7, gy: 30, blade: ON_BACK, stride: 8 },
  open: { lean: -0.1, hip: 47.5, hx: 26, hy: -23, gx: -28, gy: -20, blade: ON_BACK, stride: 11 },
}
const still0 = (): Pose => ({ lean: 0, hip: 0, hx: 0, hy: 0, gx: 0, gy: 0, blade: 0, stride: 0 })
/** What he does on each top. */
const ON_TOP = [POSE.win, POSE.greet, POSE.open]
/** Moves a value towards `to` like a well-damped spring: it starts softly, stops softly and never jumps. */
function spring(now: number, v: number, to: number, pace: number, dt: number): [number, number] {
  const d = now - to, k = (v + pace * d) * dt, e = Math.exp(-pace * dt)
  return [to + (d + k) * e, (v - pace * k) * e]
}

/** Knees point the way he faces, elbows the other way. */
const KNEE = 1, ELBOW = -1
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
  let hero = 130, step = 0, speed = 0, face = 1, place = 0, rest = 0, trail = 0, roll = 0
  let broken = false, shake = 0, flash = 0, ring = -1, slow = 0, dawn = 0
  const rock: Stone = { x: STONE_START, v: 0 }
  /** Where the stone was when it broke, or is now. */
  let stone = rock.x
  let cam = { x: 0, y: 0, z: 1 }, camV = { x: 0, y: 0, z: 0 }
  /** The way he holds himself right now, always on its way to the pose the scene asks for. */
  let body: Pose = { ...POSE.push }, bodyV = still0()
  /** How fast he moves when he is not running, how far his legs pull his hips down, how he tips when he speeds up or brakes. */
  let drift = 0, sink = 0, tip = 0
  /** Hands on the stone, 0 to 1. The sword: in his hand or on his back, and how far it is between the two. */
  let grip = 1, armed = false, drawn = 0
  let feet = plant(0, 0)
  let bits: Bit[] = []
  let shards = makeShards()
  /** When each torch caught fire, on the clock; below zero while it is dark. */
  let torches = TORCH_X.map(() => -1)
  const rnd = seeded(77)
  const stars = Array.from({ length: 130 }, () => ({ x: rnd(), y: rnd() * 0.7, r: 0.4 + rnd() * 1.1, p: rnd() * 6 }))
  const ranges = [0, 1, 2].map((k) => Array.from({ length: 40 }, () => [0.35 + rnd() * 0.65, 0.3 + rnd() * 0.4, k] as const))
  const pines = Array.from({ length: 62 }, () => ({ x: -500 + rnd() * 4300, s: 0.5 + rnd() * 0.9 }))

  function size() {
    const box = canvas.getBoundingClientRect()
    w = box.width; h = box.height
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr)
    S = clamp(Math.min(w / 390, (h - 300) / 440), 0.6, 1.5)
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
    hero = 130; step = 0; speed = 0; face = 1; place = 0; rest = 0; torches = TORCH_X.map(() => -1); rock.x = stone = STONE_START; rock.v = 0; roll = 0; broken = false; shake = flash = slow = dawn = 0; ring = -1
    bits = []; shards = makeShards()
    settle(POSE.push); grip = 1; armed = false; drawn = 0
    hero = stone - 100
    for (let i = 0; i < 8; i++) hero = behindStone()
    feet = plant(hero - 2, hero - 28)
    const mid = (hero + stone) / 2
    cam = { x: mid + 20, y: groundY(mid) - 36, z: 1 }
    enter(0)
  }

  /** Puts him in a pose at once, everything at rest. */
  function settle(p: Pose) {
    body = { ...p }; bodyV = still0(); camV = { x: 0, y: 0, z: 0 }; drift = sink = tip = 0
  }

  function smash() {
    broken = true; shake = 1; flash = 1; ring = 0; slow = 0.55
    const y = stoneY(stone)
    shards.forEach((s) => {
      s.x = stone + s.cx; s.y = y + s.cy
      const f = 5 + Math.random() * 4
      s.vx = s.cx * f + 170; s.vy = s.cy * f - 230; s.va = (Math.random() - 0.5) * 13
    })
    burst(stone - 30, y, 110, 520, true)
    burst(stone, y, 40, 230, false)
  }

  /** Runs towards `goal`, easing off so he stops on it. True once he stands there. */
  function runTo(goal: number, top: number, dt: number): boolean {
    const left = goal - hero, way = Math.sign(left)
    if (Math.abs(left) < 2 && Math.abs(speed) < 60) { hero = goal; speed = 0; face = 1; return true }
    const want = way * Math.min(top, Math.sqrt(2 * 520 * Math.abs(left)) + 12)
    const more = clamp(want - speed, -900 * dt, 620 * dt)
    speed += more
    tip = lerp(tip, dt > 0 ? clamp((more * way) / dt / 620, -1, 1) * 0.17 : 0, 1 - Math.exp(-9 * dt))
    const was = Math.floor(step * 2), move = speed * dt
    hero += move
    step += Math.abs(move) / (RUN.stride * reach())
    if (Math.abs(speed) > 20) face = Math.sign(speed)
    // a puff of dust as each foot leaves the ground
    if (Math.floor(step * 2) !== was && Math.abs(speed) > 120) burst(hero - face * 22, groundY(hero - face * 22), 5, 46, false)
    return false
  }
  /** Short steps while he is slow, full ones at speed. */
  const reach = () => 0.5 + 0.5 * clamp(Math.abs(speed) / 230)

  function advance(real: number) {
    clock += real; t += real
    slow = Math.max(0, slow - real)
    const dt = slow > 0 ? real * 0.12 : real
    const name = BEATS[beat]
    if (name === "push") {
      if (t >= SLIP_AT && t - real < SLIP_AT) onBeat("slip")
      moveStone(rock, t, dt)
      // the last bit of strength: everything trembles before it goes
      const strain = ease((t - 1.7) / 0.7) * (1 - ease((t - SLIP_AT) / 0.12))
      stone = rock.x + Math.sin(t * 47) * 0.5 * strain
      roll = stone / STONE_R
      if (rock.v < -70 && Math.random() < 0.5) burst(hero - 14, groundY(hero - 14), 1, 60, false)
      if (t > PUSH_END) enter(1)
    } else if (name === "lie") {
      if (t > LIE_END) enter(2)
    } else if (name === "break") {
      if (!broken && t >= HIT_AT) smash()
      if (t > BREAK_END) enter(3)
    } else if (name === "climb") {
      const there = runTo(PEAKS[0], CLIMB_SPEED, dt)
      TORCH_X.forEach((x, i) => {
        if (torches[i] >= 0 || hero < x - 16) return
        torches[i] = clock; burst(x, groundY(x) - 78, 26, 150, true); onBeat((["torch0", "torch1", "torch2"] as const)[i])
      })
      if (there) { enter(4); burst(hero, groundY(hero) - 60, 50, 300, true) }
    } else if (runTo(PEAKS[place], TRAVEL_SPEED, dt)) rest += dt
    else rest = 0
    if (beat < 4) rest = 0
    hold(dt)
    trail = lerp(trail, clamp(Math.abs(speed) / CLIMB_SPEED), 1 - Math.exp(-5 * dt))
    const day = name === "climb" ? 0.55 * ease((hero - 300) / 1500) : name === "top" ? 0.55 + 0.45 * ease(t / 2.2) : 0
    dawn = Math.max(dawn, day)

    for (const b of bits) {
      b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt
      b.vy += (b.hot ? 420 : 60) * dt; b.vx *= Math.exp(-1.3 * dt)
    }
    bits = bits.filter((b) => b.life > 0)
    if (broken) for (const s of shards) {
      s.vy += 900 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.a += s.va * dt
      const g = groundY(s.x) - 7
      if (s.y > g) { s.y = g; s.vy *= -0.32; s.vx = s.vx * 0.6 + 65 * slope(s.x); s.va *= 0.5 }
    }
    shake = Math.max(0, shake - real * 1.7); flash = Math.max(0, flash - real * 2.8)
    if (ring >= 0) ring += dt * 2.2

    const mid = (hero + stone) / 2
    const aim = name === "push" ? { x: mid + 20, y: groundY(mid) - 36, z: 1 }
      : name === "lie" ? { x: stone - 40, y: groundY(stone) - 36, z: 1.1 }
      : name === "break" ? { x: stone - 42, y: groundY(stone) - 36, z: broken ? 1.04 : 1.16 }
      : name === "climb" ? { x: hero + 40, y: groundY(hero + 30) - 58, z: 0.98 }
      : { x: PEAKS[place] === hero ? hero + SIDE[place] : hero + face * 46, y: groundY(hero) - 62, z: PEAKS[place] === hero ? 1.08 : 0.92 }
    const pace = beat >= 3 ? 9 : 4.5
    for (const n of ["x", "y", "z"] as const) [cam[n], camV[n]] = spring(cam[n], camV[n], aim[n], n === "z" ? 4 : pace, real)
  }

  /** The pose the scene asks for, and how quickly he takes it. */
  function wanted(): [Pose, number] {
    const name = BEATS[beat]
    if (name === "push") return t < SLIP_AT ? [POSE.push, 9] : [POSE.shoved, 8]
    if (name === "lie") return t < 0.55 ? [POSE.stand, 6] : t < 0.95 ? [POSE.reach, 13] : t < 1.25 ? [POSE.over, 13] : [POSE.stand, 8]
    if (name === "break") return t < HIT_AT - 0.1 ? [POSE.wind, 15] : t < 1.7 ? [POSE.hit, 42] : t < 2.1 ? [POSE.over, 9] : t < 2.6 ? [POSE.reach, 12] : [POSE.stand, 9]
    if (name === "climb") return [POSE.stand, 9]
    if (place > 0 || rest === 0) return [rest > 0 ? ON_TOP[place] : POSE.stand, 9]
    return rest < 0.35 ? [POSE.reach, 14] : [POSE.win, 10]
  }

  /** How much he is running, 0 to 1; between the two his standing pose takes over. */
  const running = () => (beat >= 3 ? ease(Math.abs(speed) / 170) : 0)
  const hips = () => {
    const run = running()
    return groundY(hero) - lerp(body.hip, 41.5, run) + sink - run * bodyRise(RUN, step) * reach() - (1 - run) * Math.sin(clock * 2.4) * 0.8
  }
  /** Where he must be for his hands to rest on the stone. */
  const behindStone = () => stoneSide(stone, hips() - Math.cos(body.lean) * 32 + body.hy)[0] - body.hx - Math.sin(body.lean) * 32

  /** Moves his body, his feet and the sword on by `dt`. */
  function hold(dt: number) {
    if (dt <= 0) return
    const name = BEATS[beat], [to, pace] = wanted(), was = hero
    for (const n of Object.keys(body) as (keyof Pose)[]) {
      // On his back the sword has one angle; it turns only in his hand.
      if (n === "blade" && !armed) { body.blade = ON_BACK; bodyV.blade = 0; continue }
      [body[n], bodyV[n]] = spring(body[n], bodyV[n], to[n], pace, dt)
    }
    if (name === "push") { hero = behindStone(); drift = lerp(drift, (hero - was) / dt, 1 - Math.exp(-18 * dt)) }
    else if (beat < 3) {
      const lunge = name === "break" ? (t < HIT_AT - 0.1 ? -5 : t < 1.7 ? 17 : 0) : 0
      ;[hero, drift] = spring(hero, drift, stone - STONE_R - 48 + lunge, lunge > 0 ? 22 : 6, dt)
    } else drift = speed
    grip = lerp(grip, name === "push" ? 1 : 0, 1 - Math.exp(-11 * dt))

    const inHand = name === "lie" ? t > 0.82 : name === "break" ? t < 2.4 : name === "top" && place === 0 && rest > 0.26
    if (inHand !== armed) { armed = inHand; if (armed) body.blade = ON_BACK }
    drawn = clamp(drawn + (armed ? dt : -dt) / 0.16)

    const run = running()
    if (run > 0) {
      // Running has its own feet; the standing ones follow, so he stops on the foot he landed on.
      feet = plant(...([0, 0.5].map((half, i) => lerp(feet[i].x, hero + face * footAt(RUN, step + half).x * reach(), run)) as Pt))
    } else {
      const walk = name === "push" ? { middle: hero - (drift < 0 ? 7 : 13), half: 17 } : undefined
      moveFeet(feet, { home: name === "push" ? [hero + 5, hero - 25] : [hero + face * body.stride, hero - face * body.stride], walk, speed: drift }, dt)
    }
    // Legs have one length: a foot far behind or below pulls his hips down.
    const free = groundY(hero) - body.hip
    const low = run > 0 ? 0 : Math.max(0, ...feet.map((f) => groundY(f.x) - 4 - f.lift - Math.sqrt(49 ** 2 - Math.min(40, Math.abs(f.x - hero)) ** 2) - free))
    sink = lerp(sink, low, 1 - Math.exp(-16 * dt))
  }

  /** Where the camera looks, on the screen: he stands just above the page's buttons on every phone. */
  const anchorY = () => h - BOTTOM - 34 - 62 * S
  /** Which top we are at: 0 Quit, 1 Dating, 2 Life, and everything between while he runs. */
  const mood = () => clamp((cam.x - PEAKS[0]) / (PEAKS[1] - PEAKS[0]), 0, 2)
  /** A colour for each top, blended by where we are. */
  const byPlace = (a: Rgb, b: Rgb, d: Rgb): Rgb => { const m = mood(); return m < 1 ? mix(a, b, ease(m)) : mix(b, d, ease(m - 1)) }
  const near = (i: number) => ease(1 - Math.abs(mood() - i) * 1.25)

  function sky() {
    const g = c.createLinearGradient(0, 0, 0, h * 0.8)
    g.addColorStop(0, css(byPlace(mix(BASE, mix(NIGHT, FIRE, 0.14), dawn), [17, 12, 34], [10, 40, 62])))
    g.addColorStop(0.5, css(byPlace(mix(NIGHT, mix(NIGHT, FIRE, 0.52), dawn), [82, 34, 88], [44, 122, 146])))
    g.addColorStop(1, css(byPlace(mix(mix(NIGHT, SLATE, 0.7), GOLD, dawn), [236, 118, 96], [250, 214, 150])))
    c.fillStyle = g; c.fillRect(0, 0, w, h)
    for (const s of stars) {
      const a = (0.35 + 0.45 * Math.sin(clock * 1.4 + s.p)) * Math.max(1 - dawn, near(1) * 0.8)
      if (a <= 0) continue
      c.fillStyle = css(PALE, a); c.beginPath(); c.arc(s.x * w, s.y * h, s.r, 0, 7); c.fill()
    }
    const evening = near(1), mx = w * 0.82, my = h * (0.34 + (evening ? 0.1 : dawn * 0.4)), mr = 24 * S
    if (dawn < 0.6 || evening > 0) {
      const a = Math.max(1 - dawn / 0.6, evening)
      const glow = c.createRadialGradient(mx, my, mr * 0.6, mx, my, mr * 5)
      glow.addColorStop(0, css(PALE, 0.22 * a)); glow.addColorStop(1, css(PALE, 0))
      c.fillStyle = glow; c.fillRect(0, 0, w, h)
      c.fillStyle = css(PALE, 0.9 * a); c.beginPath(); c.arc(mx, my, mr, 0, 7); c.fill()
    }
    const sunny = Math.max(near(0), near(2))
    if (dawn > 0.35 && sunny > 0) {
      const life = mood() > 1, k = clamp((dawn - 0.35) / 0.65) * sunny, stand = anchorY()
      const sx = life ? w * 0.8 : w / 2, sy = life ? stand - 74 * S : lerp(h * 0.86, stand - 22 * S, ease(k)), sr = (life ? 34 : 84) * S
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
      const base = anchorY() + (52 + k * 34 - (cam.y + 700) * 0.03 * (k + 1)) * S
      const off = (cam.x + 700) * (0.05 + k * 0.07) * S
      const far = byPlace(mix(mix(NIGHT, SLATE, 0.85 - k * 0.32), mix(FIRE, NIGHT, 0.48 + k * 0.15), dawn * 0.85), mix([122, 62, 104], [48, 26, 66], k / 2), mix([98, 160, 168], [38, 92, 98], k / 2))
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
      const mist = c.createLinearGradient(0, base - 60 * S, 0, base + 30 * S), m = byPlace(mix(mix(NIGHT, SLATE, 0.9), GOLD, dawn * 0.6), [236, 118, 96], [236, 226, 196])
      mist.addColorStop(0, css(m, 0)); mist.addColorStop(1, css(m, 0.4))
      c.fillStyle = mist; c.fillRect(0, base - 60 * S, w, h)
      if (k === 1 && near(1) > 0) city(c, w, base + 16 * S, S, (cam.x - PEAKS[1]) * 0.24 * S, clock, near(1), [38, 22, 54], [255, 196, 128])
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
    TORCH_X.forEach((x, i) => { if (Math.abs(x - cam.x) < half + 60) torch(x, torches[i]) })
    if (Math.abs(PEAKS[1] - cam.x) < half + 100) {
      c.save(); c.translate(PEAKS[1] + 62, groundY(PEAKS[1] + 62)); woman(c, clock, place === 1 && beat === 4 ? ease(rest / 0.5) : 0, mix(BLACK, NIGHT, 0.35), GOLD, FIRE); c.restore()
    }
    if (Math.abs(PEAKS[2] - cam.x) < half + 160) {
      c.save(); c.translate(PEAKS[2] - 98, groundY(PEAKS[2] - 98)); tree(c, clock, mix(BLACK, NIGHT, 0.3), [24, 74, 62], GOLD); c.restore()
    }
  }

  function torch(x: number, since: number) {
    const y = groundY(x), top = y - 74
    c.lineCap = "round"; c.strokeStyle = css(mix(BLACK, NIGHT, 0.4)); c.lineWidth = 5
    c.beginPath(); c.moveTo(x, y + 4); c.lineTo(x, top); c.stroke()
    c.fillStyle = css(mix(SLATE, PALE, 0.12)); c.beginPath(); c.moveTo(x - 10, top - 7); c.lineTo(x + 10, top - 7); c.lineTo(x + 5, top + 5); c.lineTo(x - 5, top + 5); c.fill()
    if (since < 0) return
    const on = ease((clock - since) / 0.35), flick = 1 + Math.sin(clock * 13 + x) * 0.07 + Math.sin(clock * 21) * 0.05
    const glow = c.createRadialGradient(x, top - 18, 4, x, top - 18, 120)
    glow.addColorStop(0, css(FIRE, 0.5 * on)); glow.addColorStop(1, css(FIRE, 0))
    c.fillStyle = glow; c.fillRect(x - 120, top - 138, 240, 240)
    for (const [size, tone] of [[1, FIRE], [0.62, GOLD], [0.32, [255, 246, 220]]] as const) {
      const tall = 40 * size * on * flick, wide = 11 * size * on, bend = Math.sin(clock * 7 + x) * 4 * size
      c.fillStyle = css(tone); c.beginPath(); c.moveTo(x - wide, top - 9)
      c.bezierCurveTo(x - wide * 1.2, top - 9 - tall * 0.5, x + bend - 2, top - 9 - tall * 0.6, x + bend, top - 9 - tall)
      c.bezierCurveTo(x + bend + 4, top - 9 - tall * 0.55, x + wide * 1.2, top - 9 - tall * 0.45, x + wide, top - 9); c.closePath(); c.fill()
    }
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
    const x = stone, y = stoneY(stone)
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

  function man() {
    const p = body, name = BEATS[beat], tilt = slope(hero) * face
    const run = running(), long = reach()
    const lean = lerp(p.lean, 0.24 - tilt * 0.3, run) + tip * run
    // Everything below is drawn facing right; `ground` reads the hill the way he faces.
    const ground = (x: number) => groundY(hero + (x - hero) * face)
    const hipX = hero, hipY = hips()
    const sx = hipX + Math.sin(lean) * 32, sy = hipY - Math.cos(lean) * 32
    const hot = beat >= 2
    const skin = mix(BLACK, NIGHT, 0.35), edge = mix(mix(SLATE, PALE, 0.55), GOLD, Math.max(dawn, beat === 1 || beat === 2 ? 0.55 : 0))
    /** One foot: where the ankle is, and which way the toes point. `near` is the leg on our side. */
    const foot = (near: boolean): [number, number, number] => {
      const f = footAt(RUN, step + (near ? 0 : 0.5)), own = feet[near ? 0 : 1], back = (hero - own.x) * face
      const x = lerp(hero + (own.x - hero) * face, hero + f.x * long, run)
      // Standing, the heel comes up when the foot is far behind him or on its way.
      const heel = own.u < 1 ? Math.sin(own.u * Math.PI) * 0.5 : clamp((back - 16) / 18) * 0.6
      const lift = lerp(own.lift + (own.u < 1 ? 0 : heel * 5), f.lift * long, run)
      return [x, ground(x) - 4 - lift, tilt * (f.down || run === 0 ? 1 : 0.4) + lerp(heel, f.toe, run)]
    }
    const hand = (near: boolean): Pt => {
      const still: Pt = near ? [sx + p.hx, sy + p.hy] : [sx + p.gx, sy + p.gy]
      if (grip > 0.01) {
        const [x, y] = stoneSide(stone, still[1])
        still[0] = lerp(still[0], Math.min(x, sx + 36), grip); still[1] = lerp(still[1], y, grip)
      }
      if (name === "top" && place === 1 && near && rest > 0) still[0] += Math.sin(clock * 8) * 3 * ease(rest / 0.6)
      if (run === 0) return still
      // Each arm swings with the leg on the other side.
      const a = armAt(step + (near ? 0 : 0.5)), up = a.shoulder * lerp(0.6, 1, long) + lean * 0.4, low = up + a.elbow
      return [lerp(still[0], sx + (Math.sin(up) + Math.sin(low)) * 18, run), lerp(still[1], sy + 3 + (Math.cos(up) + Math.cos(low)) * 18, run)]
    }
    const limb = (ax: number, ay: number, bx: number, by: number, l: number, bend: number, thick: number, thin: number) => {
      const [kx, ky] = joint(ax, ay, bx, by, l, bend)
      c.lineWidth = thick; c.beginPath(); c.moveTo(ax, ay); c.lineTo(kx, ky); c.stroke()
      c.lineWidth = thin; c.beginPath(); c.moveTo(kx, ky); c.lineTo(bx, by); c.stroke()
    }
    const leg = (near: boolean, grow: number) => {
      const [x, y, toe] = foot(near)
      limb(hipX + (near ? 1 : -1), hipY, x, y, 25, KNEE, 13 + grow, 9.5 + grow)
      c.lineWidth = 6.5 + grow; c.beginPath(); c.moveTo(x - 1, y + 0.5); c.lineTo(x + Math.cos(toe) * 10, y + 0.5 + Math.sin(toe) * 10); c.stroke()
    }
    const arm = (near: boolean, grow: number) => {
      const [x, y] = hand(near)
      limb(sx + (near ? 0 : 2), sy + 3, x, y, 18.5, ELBOW, 9.5 + grow, 7.5 + grow)
    }
    const blade = p.blade + tilt * 0.3
    c.save(); c.translate(hero, 0); c.scale(face, 1); c.translate(-hero, 0)
    c.lineCap = "round"; c.lineJoin = "round"

    // the scarf: his one bright thing, always blowing back, longer the faster he goes
    const tail = 38 + trail * 24, droop = 1.5 - trail * 1.1
    for (const lag of [0.7, 0]) {
      c.beginPath(); c.moveTo(sx, sy - 4)
      for (let i = 1; i <= 12; i++) c.lineTo(sx - (i / 12) * tail, sy - 4 + Math.sin(clock * (7 + trail * 5) - i * 0.6 - lag) * i * 0.62 + i * (droop + lag * 0.5))
      c.strokeStyle = css(mix(FIRE, BLACK, lag * 0.45)); c.lineWidth = 6.5 - lag * 2; c.stroke()
    }
    // the far arm and leg, darker, so the two sides read apart
    const dim = css(mix(skin, edge, 0.45))
    c.strokeStyle = dim; arm(false, 2.4); leg(false, 2.4)
    c.strokeStyle = css(skin); arm(false, 0); leg(false, 0)

    const px = Math.cos(lean), py = Math.sin(lean)
    /** The sword from hilt to point: on his back, in his hand, or on its way from one to the other. */
    const sword = (from: number, to: number, side: number): Pt => {
      const onBack: Pt = [hipX - px * (16 - side * 0.05) + py * (44 - to), hipY - py * 11 - px * (44 - to)]
      const [x0, y0] = hand(true), dx = Math.cos(blade), dy = Math.sin(blade)
      const held: Pt = [x0 + dx * from - dy * side, y0 + dy * from + dx * side], k = ease(drawn)
      return [lerp(onBack[0] + px * side, held[0], k), lerp(onBack[1] + py * side, held[1], k)]
    }
    const line = (a: Pt, b: Pt, colour: string, thick: number) => {
      c.strokeStyle = colour; c.lineWidth = thick; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke()
    }
    const drawSword = () => {
      c.save(); c.shadowColor = css(hot ? FIRE : edge); c.shadowBlur = (hot ? 18 : 6) * dpr * drawn
      line(sword(8, 6, 0), sword(54, 48, 0), css(mix(mix(BLACK, edge, 0.6), hot ? mix(GOLD, [255, 255, 255], 0.55) : edge, drawn)), lerp(5.5, 4.5, drawn)); c.restore()
      line(sword(-3, -4, 0), sword(6, 5, 0), css(FIRE), 4)
      line(sword(8, 6, -8 * drawn), sword(8, 6, 8 * drawn), css(FIRE), 4)
    }
    if (!armed) drawSword()
    const torso = (grow: number, colour: string) => {
      c.strokeStyle = colour; c.fillStyle = colour
      leg(true, grow)
      c.lineWidth = 7 + grow; c.beginPath()
      c.moveTo(sx - px * 10, sy - py * 10 + 3); c.lineTo(sx + px * 9, sy + py * 9 + 3)
      c.lineTo(hipX + px * 4.5, hipY + py * 4.5); c.lineTo(hipX - px * 5, hipY - py * 5); c.closePath(); c.stroke(); c.fill()
      const nod = lean * 0.75, nx = sx + Math.sin(nod) * 15 + 2, ny = sy - Math.cos(nod) * 15
      c.lineWidth = 8 + grow; c.beginPath(); c.moveTo(sx, sy); c.lineTo(nx, ny); c.stroke()
      c.beginPath(); c.ellipse(nx, ny - 1, 8.5 + grow / 2, 10 + grow / 2, nod * 0.7, 0, 7); c.fill()
    }
    torso(3, css(edge)); torso(0, css(skin))
    if (armed) drawSword()
    c.strokeStyle = css(edge); arm(true, 2.6)
    c.strokeStyle = css(skin); arm(true, 0)
    c.strokeStyle = css(FIRE); c.lineWidth = 7; c.beginPath(); c.moveTo(sx - 6, sy - 4); c.lineTo(sx + 7, sy - 3); c.stroke()

    if (BEATS[beat] === "break" && t > HIT_AT - 0.1 && t < HIT_AT + 0.45) {
      const k = clamp(1 - (t - HIT_AT) / 0.45)
      c.save(); c.globalCompositeOperation = "lighter"; c.strokeStyle = css(GOLD, 0.8 * k); c.lineWidth = 15 * k
      c.beginPath(); c.arc(sx, sy, 78, -2.3, 0.4); c.stroke(); c.restore()
    }
    c.restore()
  }

  function draw() {
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    sky(); if (near(2) > 0) morning(c, w, h, S, clock, near(2), PALE, [12, 40, 52]); mountains()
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
      c.beginPath(); c.arc(stone, stoneY(stone), 40 + ring * 330, 0, 7); c.stroke()
    }
    c.restore()
    // the words sit on the top part and the button on the bottom part: keep both readable
    const deep = Math.min(h * 0.56, 380), top = c.createLinearGradient(0, 0, 0, deep)
    top.addColorStop(0, css(BASE, 0.86)); top.addColorStop(0.62, css(BASE, 0.66)); top.addColorStop(1, css(BASE, 0))
    c.fillStyle = top; c.fillRect(0, 0, w, deep)
    const from = h - BOTTOM - 46, low = c.createLinearGradient(0, from, 0, from + 62)
    low.addColorStop(0, css(BASE, 0)); low.addColorStop(1, css(BASE, 0.96))
    c.fillStyle = low; c.fillRect(0, from, w, h)
    if (flash > 0) { c.fillStyle = css(mix(GOLD, [255, 255, 255], 0.6), flash * 0.5); c.fillRect(0, 0, w, h) }
  }

  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0)
    last = now
    advance(dt); draw()
    raf = requestAnimationFrame(frame)
  }

  /** He stands on a top, straight away: for a skip, and for someone who asked for less motion. */
  function jump(to: number, runUp: number) {
    broken = true; beat = 4; place = to; t = 9; dawn = 1; shake = slow = 0; ring = -1; bits = []
    hero = PEAKS[to] - runUp; speed = runUp ? TRAVEL_SPEED : 0; face = 1; rest = runUp ? 0 : 9
    torches = TORCH_X.map(() => 0)
    settle(runUp ? POSE.stand : ON_TOP[to]); grip = 0; armed = !runUp && to === 0; drawn = armed ? 1 : 0
    feet = plant(hero + body.stride, hero - body.stride)
    cam = { x: runUp ? hero + 46 : hero + SIDE[to], y: groundY(hero) - 62, z: runUp ? 0.92 : 1.08 }
  }

  const watch = new ResizeObserver(() => { size(); if (still) draw() })
  watch.observe(canvas)
  size()
  if (still) { onBeat("top"); jump(0, 0); draw() } else { reset(); raf = requestAnimationFrame((n) => { last = n; frame(n) }) }

  return {
    strike: () => { if (BEATS[beat] === "lie") enter(2) },
    replay: () => { if (!still) reset() },
    go: (to) => {
      if (still) { jump(to, 0); draw(); return }
      if (beat === 4) { place = to; rest = 0; return }
      jump(to, 300); flash = 0.7; onBeat("top")
    },
    stop: () => { cancelAnimationFrame(raf); watch.disconnect() },
  }
}
