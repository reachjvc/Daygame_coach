/** What stands on and behind the Dating and Life tops of the front page's film (`frontFilm.ts`). */

export type Rgb = readonly [number, number, number]
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const ease = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c) }
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
export const css = (c: Rgb, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`

/** The same "random" picture on every visit. */
export function seeded(seed: number) {
  let s = seed
  return () => {
    s = (s * 16807) % 2147483647
    return (s - 1) / 2147483646
  }
}

type Ctx = CanvasRenderingContext2D

/** Dating: an evening city, two rows of houses with lit windows. `off` is how far it has slid sideways. */
export function city(c: Ctx, w: number, base: number, scale: number, off: number, clock: number, show: number, dark: Rgb, glow: Rgb) {
  c.save(); c.globalAlpha = show
  for (const row of [0, 1]) {
    const rnd = seeded(31 + row * 8), step = (34 + row * 10) * scale, slide = off * (0.6 + row * 0.4)
    const tone = mix(dark, glow, row ? 0.05 : 0.2)
    for (let i = -14; i < 46; i++) {
      const wide = step * (0.75 + rnd() * 0.45), tall = (56 + rnd() * (row ? 76 : 122)) * scale, x = i * step - slide, lit = rnd()
      const roof = rnd()
      if (x > w + step || x < -step * 2) continue
      c.fillStyle = css(tone); c.fillRect(x, base - tall, wide, tall + 400)
      if (roof > 0.72) c.fillRect(x + wide * 0.45, base - tall - 14 * scale, 2 * scale, 14 * scale)
      const pane = 3.4 * scale, gap = 8 * scale
      for (let yy = base - tall + gap, n = 0; yy < base; yy += gap * 1.25) for (let xx = x + gap * 0.6; xx < x + wide - pane; xx += gap, n++) {
        const on = Math.sin(n * 12.9 + lit * 78 + i) > 0.25
        if (!on) continue
        c.fillStyle = css(glow, 0.45 + 0.35 * Math.sin(clock * 0.6 + n + i)); c.fillRect(xx, yy, pane, pane * 1.3)
      }
    }
  }
  c.restore()
}

/** Dating: she stands on the top, facing him, and waves once he is there. Feet at 0,0. */
export function woman(c: Ctx, clock: number, hello: number, skin: Rgb, edge: Rgb, dress: Rgb) {
  c.save(); c.lineCap = "round"; c.lineJoin = "round"
  const sway = Math.sin(clock * 1.6) * 0.8, breeze = Math.sin(clock * 2.3) * 2.2
  const hand: [number, number] = [lerp(-9, -19 + Math.sin(clock * 8) * 3.5, hello), lerp(-40, -83, hello)]
  const elbow: [number, number] = [lerp(-11, -18, hello), lerp(-51, -64, hello)]
  const hair = (grow: number) => {
    c.lineWidth = grow; c.beginPath(); c.moveTo(-5, -88); c.bezierCurveTo(4, -95, 13, -88, 11, -76)
    c.bezierCurveTo(11, -68, 15 + breeze, -62, 17 + breeze, -55); c.bezierCurveTo(9 + breeze, -53, 3, -57, 2, -66); c.closePath(); c.fill(); if (grow) c.stroke()
  }
  const legs = (grow: number) => {
    c.lineWidth = 5.5 + grow
    for (const x of [-4, 4]) { c.beginPath(); c.moveTo(x, -26); c.lineTo(x - 0.5, -3); c.lineTo(x - 6, -2); c.stroke() }
  }
  const skirt = (grow: number) => {
    c.lineWidth = 4 + grow; c.beginPath(); c.moveTo(-6, -64); c.quadraticCurveTo(0, -61, 6, -64); c.quadraticCurveTo(3, -52, 5, -48)
    c.quadraticCurveTo(10, -36, 14 + breeze, -23); c.quadraticCurveTo(0, -19, -12 + breeze * 0.4, -23); c.quadraticCurveTo(-8, -38, -5, -48); c.quadraticCurveTo(-3, -54, -6, -64); c.closePath(); c.fill(); c.stroke()
  }
  const arm = (grow: number) => { c.lineWidth = 4.6 + grow; c.beginPath(); c.moveTo(-5, -63 + sway * 0.2); c.lineTo(elbow[0], elbow[1]); c.lineTo(hand[0], hand[1]); c.stroke() }
  const head = (grow: number) => { c.lineWidth = 5 + grow; c.beginPath(); c.moveTo(0, -65); c.lineTo(-0.5, -72); c.stroke(); c.beginPath(); c.ellipse(-1, -80, 7 + grow / 2, 8.6 + grow / 2, 0.1, 0, 7); c.fill() }
  c.strokeStyle = c.fillStyle = css(edge); legs(3); hair(3); skirt(3); head(3); arm(3)
  c.strokeStyle = c.fillStyle = css(skin); legs(0); head(0)
  c.strokeStyle = c.fillStyle = css(dress); skirt(0)
  c.strokeStyle = c.fillStyle = css(skin); hair(0); arm(0)
  c.restore()
}

/** Life: a big tree on the top, its leaves moving. Foot at 0,0. */
export function tree(c: Ctx, clock: number, bark: Rgb, leaf: Rgb, sun: Rgb) {
  c.save(); c.lineCap = "round"; c.strokeStyle = css(bark)
  const branch = (x0: number, y0: number, x1: number, y1: number, thick: number) => { c.lineWidth = thick; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + (x1 - x0) * 0.2, (y0 + y1) / 2, x1, y1); c.stroke() }
  branch(0, 6, 2, -62, 11); branch(1, -40, -30, -88, 6); branch(1, -46, 30, -92, 6); branch(2, -58, 2, -104, 6)
  const rnd = seeded(5)
  const blobs = Array.from({ length: 34 }, (_, i) => {
    const a = i * 2.4, r = Math.sqrt((i + 0.5) / 34)
    return [Math.cos(a) * r * 54, -106 + Math.sin(a) * r * 35, 13 + rnd() * 9, rnd()] as const
  })
  blobs.sort((a, b) => b[1] - a[1])
  for (const [x, y, r, tone] of blobs) {
    const lit = clamp((x + 20 - (y + 106)) / 110 + tone * 0.35)
    c.fillStyle = css(mix(leaf, sun, lit * 0.62)); c.beginPath(); c.arc(x + Math.sin(clock * 1.3 + y * 0.05) * 1.6, y, r, 0, 7); c.fill()
  }
  c.restore()
}

/** Life: slow clouds and a few birds in a clear morning. */
export function morning(c: Ctx, w: number, h: number, scale: number, clock: number, show: number, cloud: Rgb, bird: Rgb) {
  c.save(); c.globalAlpha = show
  for (let i = 0; i < 4; i++) {
    const span = w + 240 * scale, x = ((i * 0.31 * span + clock * (5 + i * 2)) % span) - 120 * scale, y = h * (0.36 + (i % 3) * 0.055)
    c.fillStyle = css(cloud, 0.22)
    for (const [dx, dy, r] of [[-34, 4, 15], [-12, -4, 22], [14, 0, 19], [36, 6, 12]]) { c.beginPath(); c.ellipse(x + dx * scale, y + dy * scale, r * 1.5 * scale, r * 0.72 * scale, 0, 0, 7); c.fill() }
  }
  c.strokeStyle = css(bird, 0.8); c.lineWidth = 1.8 * scale; c.lineCap = "round"
  for (let i = 0; i < 5; i++) {
    const x = ((w * 0.1 + i * 25 * scale + clock * 15) % (w + 80)) - 30, y = h * 0.405 + Math.abs(i - 2) * 9 * scale + Math.sin(clock + i) * 3, flap = Math.sin(clock * 6 + i * 1.3) * 4 * scale
    c.beginPath(); c.moveTo(x - 7 * scale, y - flap); c.quadraticCurveTo(x - 2 * scale, y - 2 * scale, x, y); c.quadraticCurveTo(x + 2 * scale, y - 2 * scale, x + 7 * scale, y - flap); c.stroke()
  }
  c.restore()
}
