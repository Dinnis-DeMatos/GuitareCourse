import { afterEach, expect, it, vi } from 'vitest'
import { putProgress, reloadRestored, saveBeforeClose } from './media.ts'

afterEach(() => vi.unstubAllGlobals())

it("attend, avant de fermer, ce que la page enregistre en partant", async () => {
  let answer: (response: Response) => void = () => {}
  vi.stubGlobal('fetch', () => new Promise<Response>((resolve) => (answer = resolve)))
  const page = new EventTarget()
  page.addEventListener('pagehide', () => void putProgress('a.mp4', { position: 3, duration: 90, completed: false }))
  vi.stubGlobal('window', page)
  let closed = false
  const closing = saveBeforeClose().then(() => (closed = true))
  await new Promise((resolve) => setTimeout(resolve, 20))
  expect(closed).toBe(false)
  answer(new Response('{}'))
  await closing
  expect(closed).toBe(true)
})

// En dernier : plus rien ne part ensuite.
it("n'enregistre plus rien une fois une sauvegarde restaurée", async () => {
  const fetch = vi.fn(async () => new Response('{}'))
  const reload = vi.fn()
  vi.stubGlobal('fetch', fetch)
  vi.stubGlobal('window', { location: { reload } })
  const update = { position: 3, duration: 90, completed: false }
  await putProgress('a.mp4', update)
  expect(fetch).toHaveBeenCalledTimes(1)
  reloadRestored()
  void putProgress('a.mp4', update)
  expect(reload).toHaveBeenCalledOnce()
  expect(fetch).toHaveBeenCalledTimes(1)
})
