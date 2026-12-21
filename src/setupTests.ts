import '@testing-library/jest-dom/vitest'
import { afterEach, vi } from 'vitest'
import { cleanup, configure } from '@testing-library/react'

// findBy*/waitFor default to a 1000ms internal timeout, independent of the
// test's own `it(..., timeout)` — too short on a loaded machine for an antd
// Popconfirm/Modal popover to finish opening, so raise it globally.
configure({ asyncUtilTimeout: 15000 })

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  vi.restoreAllMocks()
})

// jsdom does not implement matchMedia; antd + responsive components query it.
if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia
}

// jsdom does not implement ResizeObserver; antd tables/charts observe size.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
if (typeof window !== 'undefined' && !window.ResizeObserver) {
  window.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver
}

if (typeof window !== 'undefined' && !window.scrollTo) {
  window.scrollTo = () => {}
}

// jsdom lacks a real layout engine; antd reads these during measurement.
if (typeof HTMLElement !== 'undefined' && !('getBoundingClientRect' in HTMLElement.prototype)) {
  (HTMLElement.prototype as unknown as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect = () => ({
    width: 0, height: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON() { return {} },
  })
}
