"use client"

/**
 * HOW THE PERSON REACHED A DEEPEN SCREEN (V2, V3; his note of 4 Dec, point 4).
 *
 * A screen on the Deepen list can be reached two ways: from the Deepen list on the plan home, or by a jump from a screen
 * on the path (a chip, a button in a sheet). Only the first is a walk along the Deepen list, with "Back to the Deepen
 * list" and Back/Next along it. After a jump, the way back is the path screen the person left, and the Deepen list is
 * never named: he had not seen it ("that list has not occured in the flow that i have clicked here").
 *
 * Kept per tab in session storage, so a reload keeps it: whether the walk began on the Deepen list, and the last path
 * screen drawn.
 */

import { useEffect, useState } from "react"

const walkKey = (account: string) => `plan-deepen-walk:${account}`
const pathKey = (account: string) => `plan-last-path:${account}`

/** Called by a link on the Deepen list. */
export function startDeepenWalk(account: string): void {
  try { window.sessionStorage.setItem(walkKey(account), "1") } catch { /* storage refused: treated as a jump */ }
}

/** The plan home is drawn: a walk begins again only from a click on its Deepen list. */
export function endDeepenWalk(account: string): void {
  try { window.sessionStorage.removeItem(walkKey(account)) } catch { /* storage refused */ }
}

/** A path screen is drawn: the Deepen walk is over, and this is where a jump returns to. */
function onPathScreen(account: string, screenId: string): void {
  try {
    window.sessionStorage.removeItem(walkKey(account))
    window.sessionStorage.setItem(pathKey(account), screenId)
  } catch { /* storage refused */ }
}

/** For the screen being drawn: did the person come along the Deepen list, and which path screen did they leave last. */
export interface DeepenWalk {
  /** False until session storage has been read (the first paint): nothing is decided from it until then. */
  known: boolean
  viaDeepen: boolean
  lastPath: string | null
}
export function useDeepenWalk(account: string, screenId: string | null, onPath: boolean): DeepenWalk {
  const [state, setState] = useState<DeepenWalk>({ known: false, viaDeepen: false, lastPath: null })
  useEffect(() => {
    if (!screenId) return
    if (onPath) {
      onPathScreen(account, screenId)
      setState({ known: true, viaDeepen: false, lastPath: screenId })
      return
    }
    try {
      setState({ known: true, viaDeepen: window.sessionStorage.getItem(walkKey(account)) === "1", lastPath: window.sessionStorage.getItem(pathKey(account)) })
    } catch {
      setState({ known: true, viaDeepen: false, lastPath: null })
    }
  }, [account, screenId, onPath])
  return state
}
