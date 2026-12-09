'use client'

import { useLayoutEffect, useRef, type PointerEvent } from 'react'

// Update only a decorative layer; never intercept chart or control interactions.
export function trackSpecular(event: PointerEvent<HTMLElement>) {
  if (event.pointerType !== 'mouse' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const box = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--specular-x', `${event.clientX - box.left}px`)
  event.currentTarget.style.setProperty('--specular-y', `${event.clientY - box.top}px`)
}

// Measure real controls so wrapping, responsive layouts and variable labels work.
export function GlassIndicator({ active, dark = false, underline = false }: {
  active: string; dark?: boolean; underline?: boolean
}) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const indicator = ref.current
    const parent = indicator?.parentElement
    if (!indicator || !parent) return
    const update = () => {
      const selected = parent.querySelector<HTMLElement>('[aria-pressed="true"], [aria-selected="true"], [aria-current="page"]')
      if (!selected) { indicator.style.opacity = '0'; return }
      indicator.style.opacity = '1'
      const box = selected.getBoundingClientRect()
      const container = parent.getBoundingClientRect()
      indicator.style.width = `${box.width}px`
      indicator.style.height = underline ? '1px' : `${box.height}px`
      indicator.style.transform = `translate(${box.left - container.left + parent.scrollLeft}px, ${underline ? parent.clientHeight - 1 : box.top - container.top + parent.scrollTop}px)`
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(parent)
    Array.from(parent.children).filter(child => child !== indicator).forEach(child => observer.observe(child))
    document.fonts.ready.then(() => { if (ref.current) update() })
    return () => observer.disconnect()
  }, [active, underline])
  return <span ref={ref} aria-hidden="true" className={`glass-indicator ${dark ? 'glass-indicator-dark' : ''} ${underline ? 'glass-indicator-line' : ''}`} />
}
