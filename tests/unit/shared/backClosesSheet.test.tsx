// @vitest-environment jsdom
import * as React from 'react'
import { describe, test, expect, vi, afterEach, beforeEach } from 'vitest'
import { render, screen, cleanup, fireEvent, act, waitFor } from '@testing-library/react'

import { BottomSheet } from '@/components/BottomSheet'
import { HistoryBarrierProvider } from '@/src/shared/HistoryBarrierContext'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { useRouter } from 'next/navigation'

afterEach(cleanup)

/** Where the browser is: the page's own entry is `{ page }`. */
const at = () => (window.history.state as { page?: string; __barrier?: number } | null) ?? {}
/**
 * A Back press, and the popstate it fires (jsdom fires it a task later). It
 * waits for that popstate itself rather than a fixed 20 ms, which was too short
 * once under a loaded full run.
 */
async function back() {
  await act(async () => {
    const popped = new Promise<void>((resolve) => window.addEventListener('popstate', () => resolve(), { once: true }))
    window.history.back()
    await popped
    await new Promise((r) => setTimeout(r, 0))
  })
}
/**
 * Wait until the history has stopped moving. NOT a fixed 20 ms: jsdom lands a
 * traversal two timer hops after history.back()/forward()/go() (a queued task
 * that queues another), and a machine busy enough to stall the event loop for
 * 20 ms runs the expired 20 ms timer in the same pass as the traversal's FIRST
 * hop, before its second. The test then read the page under a step that was
 * still on its way (`expected undefined to be 'b'`, seen 3 of 24 runs under
 * CPU load). Turns of the event loop are counted instead of milliseconds, so a
 * stall changes nothing: four turns in a row with no popstate means no
 * traversal is on its way, and a traversal that was starts the count again.
 */
async function quiet() {
  let popped = 0
  const count = () => { popped++ }
  window.addEventListener('popstate', count)
  try {
    for (;;) {
      const before = popped
      for (let turn = 0; turn < 4; turn++) await new Promise((r) => setTimeout(r, 0))
      if (popped === before) return
    }
  } finally {
    window.removeEventListener('popstate', count)
  }
}
const settle = () => act(quiet)

beforeEach(async () => {
  // two pages of history, so a stray "back a page" shows up as page "a"
  window.history.replaceState({ page: 'a' }, '', '/a')
  window.history.pushState({ page: 'b' }, '', '/b')
})

/** A sheet that stays mounted and takes `open` (AnswerSheet, More). */
function Kept() {
  const [open, setOpen] = React.useState(false)
  return (
    <HistoryBarrierProvider>
      <button type="button" onClick={() => setOpen(true)}>Open</button>
      <p data-testid="typed">kept</p>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Answer" testId="sheet">
        <a
          href="/elsewhere"
          onClick={(e) => {
            // what next/link does: no page load, the router pushes the new page
            e.preventDefault()
            window.history.pushState({ page: 'elsewhere' }, '', '/elsewhere')
            setOpen(false)
          }}
        >
          Elsewhere
        </a>
      </BottomSheet>
    </HistoryBarrierProvider>
  )
}

/** A sheet that is mounted only while open (PerfectWeek, ProgramEditor). */
function Mounted() {
  const [open, setOpen] = React.useState(false)
  return (
    <HistoryBarrierProvider>
      <button type="button" onClick={() => setOpen(true)}>Open</button>
      {open && (
        <BottomSheet open onClose={() => setOpen(false)} title="Block" testId="sheet">
          <p>rows</p>
        </BottomSheet>
      )}
    </HistoryBarrierProvider>
  )
}

/**
 * BACK CLOSES THE SHEET (p10-sheets-01). Android's Back, or the browser's,
 * with a sheet open left the page: a changed audit answer was lost, and opened
 * from a ping as the first page, Back left the app. The time tracker's entry
 * sheet already took a history step so Back closes it; every sheet does now.
 */
describe.each([
  ['kept mounted', Kept],
  ['mounted only while open', Mounted],
])('a sheet %s', (_, Page) => {
  test('Back closes it and stays on the page', async () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    await settle()
    expect(screen.getByTestId('sheet')).toBeInTheDocument()

    await back()
    expect(screen.queryByTestId('sheet')).not.toBeInTheDocument()
    expect(at().page).toBe('b')
    expect(at().__barrier).toBeUndefined()
  })

  test('closing it with X leaves no step behind and does not go back a page', async () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    await settle()
    // wait for the step the open sheet took, so Close has a step to remove
    await waitFor(() => expect(at().__barrier).toBeDefined())
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    // the step comes off through a history traversal that lands a task later
    await waitFor(() => expect(at().__barrier).toBeUndefined())
    await settle()
    expect(screen.queryByTestId('sheet')).not.toBeInTheDocument()
    expect(at().page).toBe('b')

    // the next Back is a real one: it goes to page a, and nothing reopens
    await back()
    expect(at().page).toBe('a')
    expect(screen.queryByTestId('sheet')).not.toBeInTheDocument()
  })

  test('closing it with Escape leaves no step behind', async () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    await settle()
    fireEvent.keyDown(screen.getByTestId('sheet'), { key: 'Escape' })
    await settle()
    expect(screen.queryByTestId('sheet')).not.toBeInTheDocument()
    expect(at().page).toBe('b')
  })

  test('opening and closing it again still takes one step each time', async () => {
    render(<Page />)
    for (let i = 0; i < 2; i++) {
      fireEvent.click(screen.getByRole('button', { name: 'Open' }))
      await settle()
      await back()
      expect(screen.queryByTestId('sheet')).not.toBeInTheDocument()
      expect(at().page).toBe('b')
    }
  })
})

describe('a link in a sheet', () => {
  test('goes to its page without the sheet stepping back over it', async () => {
    const backSpy = vi.spyOn(window.history, 'back')
    render(<Kept />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    await settle()
    fireEvent.click(screen.getByRole('link', { name: 'Elsewhere' }))
    await settle()
    expect(backSpy).not.toHaveBeenCalled()
    expect(at().page).toBe('elsewhere')

    // Back from the new page lands on page b, not on a dead copy of it
    await back()
    await settle()
    expect(at().page).toBe('b')
    backSpy.mockRestore()
  })

  test('Back, then Forward, gets back to the page the link opened', async () => {
    render(<Kept />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    await settle()
    fireEvent.click(screen.getByRole('link', { name: 'Elsewhere' }))
    await settle()

    await back()
    await settle()
    expect(at().page).toBe('b')

    await act(async () => {
      window.history.forward()
      await quiet()
    })
    expect(at().page).toBe('elsewhere')

    // and Back from there still goes to page b
    await back()
    await settle()
    expect(at().page).toBe('b')
  })
})

/**
 * What Next's router does with push/replace: the history entry is written a
 * moment later, when the new page is ready, and a Back/Forward (popstate) in
 * between cancels it (app-router-instance: a restore pre-empts the navigation).
 */
function fakeRouter() {
  let pending: { cancelled: boolean } | null = null
  const onPop = () => { if (pending) pending.cancelled = true }
  window.addEventListener('popstate', onPop)
  const go = (kind: 'push' | 'replace') => (href: string) => {
    const p = { cancelled: false }
    pending = p
    setTimeout(() => {
      if (p.cancelled) return
      pending = null
      if (kind === 'push') window.history.pushState({ page: href }, '')
      else window.history.replaceState({ page: href }, '')
    }, 10)
  }
  const router = {
    push: go('push'),
    replace: go('replace'),
    back: () => window.history.back(),
    forward: () => window.history.forward(),
    refresh: () => {},
    prefetch: () => {},
  } as unknown as AppRouterInstance
  return { router, stop: () => window.removeEventListener('popstate', onPop) }
}

/** A sheet whose rows go to another page through the router (the programs ⋮ sheets). */
function Routed({ kind, closeFirst }: { kind: 'push' | 'replace'; closeFirst: boolean }) {
  const [open, setOpen] = React.useState(false)
  const router = useRouter()
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Open</button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Program" testId="sheet">
        <button
          type="button"
          onClick={() => {
            if (closeFirst) setOpen(false)
            router[kind]('/next')
          }}
        >
          Go
        </button>
      </BottomSheet>
    </>
  )
}

describe.each([
  ['replace', true],
  ['replace', false],
  ['push', true],
  ['push', false],
] as const)('a sheet row that calls router.%s (closing the sheet itself: %s)', (kind, closeFirst) => {
  let fake: ReturnType<typeof fakeRouter>
  beforeEach(() => { fake = fakeRouter() })
  afterEach(() => fake.stop())

  test('goes to the page, and leaves the history as if the sheet took no step', async () => {
    render(
      <AppRouterContext.Provider value={fake.router}>
        <HistoryBarrierProvider>
          <Routed kind={kind} closeFirst={closeFirst} />
        </HistoryBarrierProvider>
      </AppRouterContext.Provider>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    await settle()
    fireEvent.click(screen.getByRole('button', { name: 'Go' }))
    // the router writes the page on its own 10 ms timer, after the sheets' step is back
    await waitFor(() => expect(at().page).toBe('/next'))
    await settle()
    expect(screen.queryByTestId('sheet')).not.toBeInTheDocument()

    // Back: replace took page b's place, so it goes to a; push goes to b
    await back()
    await settle()
    expect(at().page).toBe(kind === 'replace' ? 'a' : 'b')
  })
})

describe('without the history provider (a component test)', () => {
  test('the sheet still opens and closes', () => {
    const onClose = vi.fn()
    render(<BottomSheet open onClose={onClose} title="Plain"><p>x</p></BottomSheet>)
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

/**
 * THE STEP IS TAKEN BACK BEFORE THE CLOSE'S EVENT IS OVER (alpha run p12).
 * Taken back from a passive effect, it ran ~12 ms after Escape, and a page
 * load started in that gap (an address typed, a full-page link, a reload) was
 * cancelled by it: the browser reported the load as aborted. `act` flushes
 * passive effects at once, so this test leaves it off and clicks for real.
 */
describe.each([
  ['kept mounted', Kept],
  ['mounted only while open', Mounted],
])('a sheet %s, closed', (_, Page) => {
  test('takes its step back in the same task as the click', async () => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    await settle()
    const backSpy = vi.spyOn(window.history, 'back')
    const g = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
    const was = g.IS_REACT_ACT_ENVIRONMENT
    g.IS_REACT_ACT_ENVIRONMENT = false
    try {
      screen.getByRole('button', { name: 'Close' }).dispatchEvent(new MouseEvent('click', { bubbles: true }))
      // microtasks only: no timer or scheduler task gets to run
      for (let i = 0; i < 5; i++) await Promise.resolve()
      expect(backSpy).toHaveBeenCalledTimes(1)
    } finally {
      g.IS_REACT_ACT_ENVIRONMENT = was
      backSpy.mockRestore()
      await settle()
    }
  })
})

/**
 * FORWARD ONTO A SHEET'S SPENT STEP (alpha p10-retest-02). After Back (or X)
 * closed a sheet, its step was still there ahead of the page: Forward landed
 * on it, showed nothing, and the next Back stayed on the page, a dead press.
 * Forward onto it now takes the press back off it: nothing reopens, and the
 * next Back leaves the page.
 */
describe.each([
  ['kept mounted', Kept],
  ['mounted only while open', Mounted],
])('a sheet %s, after it closed', (_, Page) => {
  async function forward() {
    await act(async () => {
      window.history.forward()
      await quiet()
    })
  }

  test.each(['Back', 'X'])('closed by %s, Forward reopens nothing and leaves no dead Back press', async (how) => {
    render(<Page />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    await settle()
    if (how === 'Back') await back()
    else {
      fireEvent.click(screen.getByRole('button', { name: 'Close' }))
      await settle()
    }
    expect(at().page).toBe('b')

    await forward()
    expect(screen.queryByTestId('sheet')).not.toBeInTheDocument()
    expect(at().page).toBe('b')

    await back()
    expect(at().page).toBe('a')
  })
})
