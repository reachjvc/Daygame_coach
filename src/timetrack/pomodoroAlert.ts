/**
 * THE SOUND AND BUZZ AT THE END OF A POMODORO ROUND (Plans/time-log-fixes.md v3-r3-04).
 *
 * Before, a round ended with a banner that stayed seven seconds and nothing else, so a
 * round that ended while he was in another app, or on the Calendar, went unnoticed.
 * A browser only lets a page make sound after a tap on it, so `unlockRoundAlert` is
 * called from the Start tap; the sound at the end then plays on that same audio.
 * Everything is best-effort: silence is a loss of a nicety, never of a timer.
 */

let audio: AudioContext | null = null

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null
  const Ctx = window.AudioContext ?? (window as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null
  audio ??= new Ctx()
  return audio
}

/** Call from a tap: lets the end-of-round sound play later, when nobody is tapping */
export function unlockRoundAlert(): void {
  try {
    void audioContext()?.resume()
  } catch {
    // no audio here: the end is a banner and a buzz only
  }
}

/** Two short beeps and a buzz, for the end of a focus round or a break */
export function playRoundEnd(): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate([250, 120, 250])
  } catch {
    // a browser that refuses to buzz before a tap
  }
  try {
    const ctx = audioContext()
    if (!ctx) return
    for (const [offset, hz] of [[0, 880], [0.28, 660]] as const) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = hz
      gain.gain.value = 0.12
      osc.connect(gain).connect(ctx.destination)
      osc.start(ctx.currentTime + offset)
      osc.stop(ctx.currentTime + offset + 0.2)
    }
  } catch {
    // no audio permission: the buzz and the banner remain
  }
}
