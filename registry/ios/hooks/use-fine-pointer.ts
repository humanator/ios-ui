'use client'

import { useSyncExternalStore } from 'react'

const QUERY = '(hover: hover) and (pointer: fine)'

function subscribe(onChange: () => void) {
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

/** True with a mouse or trackpad: the same test as the `desktop:` variant in globals.css. */
export function useFinePointer() {
  return useSyncExternalStore(subscribe, () => window.matchMedia(QUERY).matches, () => false)
}

function subscribeToFocus(onChange: () => void) {
  window.addEventListener('blur', onChange)
  window.addEventListener('focus', onChange)
  return () => {
    window.removeEventListener('blur', onChange)
    window.removeEventListener('focus', onChange)
  }
}

/** AppKit dims selections when the window resigns key status, even if the page stays visible. */
export function useInactiveWindow() {
  const desktop = useFinePointer()
  const inactive = useSyncExternalStore(subscribeToFocus, () => !document.hasFocus(), () => false)
  return desktop && inactive
}
