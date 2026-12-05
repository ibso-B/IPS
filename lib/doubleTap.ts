/**
 * Returns a tap handler that only fires `onDouble` when two taps land within `windowMs`.
 * A single tap only calls `onFirst` (used for a subtle "tap again" hint) and does nothing else.
 */
export function createDoubleTap(onDouble: () => void, onFirst?: () => void, windowMs = 400) {
  let last = 0
  return () => {
    const now = Date.now()
    if (now - last < windowMs) {
      last = 0
      onDouble()
    } else {
      last = now
      onFirst?.()
    }
  }
}
