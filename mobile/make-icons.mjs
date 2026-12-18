// Draws the app's icon and start-screen sources from the brand mark
// (components/BrandMark.tsx: orange plate, "10K" in dark ink). Run:
//   node mobile/make-icons.mjs && npx @capacitor/assets generate --android --androidProject mobile/android --assetPath mobile/assets --iconBackgroundColor "#ff6b35" --splashBackgroundColor "#121212" --splashBackgroundColorDark "#121212"
// The outputs in mobile/assets/ and the iPhone files under mobile/ios/ are committed; re-run only when the mark changes.
import sharp from "sharp"

const ORANGE = "#ff6b35"
const INK = "#121212"
const glyph = (stroke) =>
  `<g transform="translate(16 16) skewX(-9) translate(-16 -16)" fill="none" stroke="${stroke}" stroke-width="3.2" stroke-linecap="square" stroke-linejoin="miter"><path d="M5.2 12.6 L8.2 9.8 V22.4"/><rect x="11.6" y="11.4" width="5.4" height="9.4" rx="2.7"/><path d="M21.4 9.8 V22.4 M27.2 9.8 L22.6 16.1 L27.2 22.4"/></g>`
const svg = (body, size = 1024, view = "0 0 32 32") =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${view}">${body}</svg>`)

const out = "mobile/assets"
// Full square icon (older phones): the glyph on an orange square, no rounded corners (the phone rounds them).
await sharp(svg(`<rect width="32" height="32" fill="${ORANGE}"/><g transform="translate(4 4) scale(0.75)">${glyph(INK)}</g>`)).png().toFile(`${out}/icon-only.png`)
// Adaptive icon (Android 8+): the glyph inside the middle 66% "safe zone" on a transparent layer, over an orange layer.
await sharp(svg(`<g transform="translate(8 8) scale(0.5)">${glyph(INK)}</g>`)).png().toFile(`${out}/icon-foreground.png`)
await sharp(svg(`<rect width="32" height="32" fill="${ORANGE}"/>`)).png().toFile(`${out}/icon-background.png`)
// Start screen: the full mark, small, on the site's background.
const splash = svg(`<rect width="32" height="32" fill="${INK}"/><g transform="translate(13 13) scale(0.1875)"><rect x="1" y="1" width="30" height="30" rx="7.5" fill="${ORANGE}"/>${glyph(INK)}</g>`, 2732)
await sharp(splash).png().toFile(`${out}/splash.png`)
await sharp(splash).png().toFile(`${out}/splash-dark.png`)
console.log("icon sources written to", out)

// iPhone: one 1024 icon with no transparency (Apple refuses an icon with an alpha channel), and the
// start screen in the three slots the template names. Capacitor's own blue defaults are replaced.
const ios = "mobile/ios/App/App/Assets.xcassets"
await sharp(svg(`<rect width="32" height="32" fill="${ORANGE}"/><g transform="translate(4 4) scale(0.75)">${glyph(INK)}</g>`))
  .flatten({ background: ORANGE }).removeAlpha().png().toFile(`${ios}/AppIcon.appiconset/AppIcon-512@2x.png`)
for (const name of ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]) {
  await sharp(splash).png().toFile(`${ios}/Splash.imageset/${name}`)
}
console.log("iPhone icon and start screen written to", ios)
