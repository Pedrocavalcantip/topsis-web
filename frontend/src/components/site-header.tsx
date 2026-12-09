'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Menu, X } from 'lucide-react'
import { GlassIndicator, trackSpecular } from './glass'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/decisao', label: 'Nova decisão' },
  { href: '/estudo-ufpe', label: 'Estudo UFPE' },
  { href: '/sobre', label: 'Metodologia' },
]

type Indicator = { left: number; width: number; visible: boolean }

export function SiteHeader() {
  const pathname = usePathname()
  const menuButton = useRef<HTMLButtonElement>(null)
  const navRef = useRef<HTMLDivElement>(null)
  const [indicator, setIndicator] = useState<Indicator>({ left: 0, width: 0, visible: false })
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      menuButton.current?.focus()
    }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menuOpen])

  const moveIndicator = (target: HTMLElement) => {
    const nav = navRef.current
    if (!nav) return
    const navBox = nav.getBoundingClientRect()
    const box = target.getBoundingClientRect()
    setIndicator({ left: box.left - navBox.left, width: box.width, visible: true })
  }

  return (
    <header
      data-scrolled={scrolled}
      className={cn(
        'site-header sticky top-0 z-50 border-t-2 border-t-foreground border-b',
      )}
    >
      <div className="flex h-16 site-container items-center justify-between">
        <div className="flex items-center gap-8">
          <Link
            href="/"
            className="group flex items-baseline gap-1 text-[15px] font-semibold tracking-tight"
            aria-label="Topsis — Início"
            aria-current={pathname === '/' ? 'page' : undefined}
            onClick={() => setMenuOpen(false)}
          >
            <span>Topsis</span>
            <span
              aria-hidden="true"
              className="inline-block size-1.5 translate-y-[-1px] rounded-full bg-foreground transition-transform duration-500 ease-out-soft group-hover:translate-x-1"
            />
          </Link>

          <nav aria-label="Principal" className="hidden md:block">
            <div
              ref={navRef}
              className="relative flex items-center"
              onPointerMove={trackSpecular}
              onMouseLeave={() => setIndicator((s) => ({ ...s, visible: false }))}
              onBlur={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget))
                  setIndicator((s) => ({ ...s, visible: false }))
              }}
            >
              <span
                aria-hidden="true"
                className={cn(
                  'glass-hover pointer-events-none absolute inset-y-0 my-auto h-8 rounded-xl transition-[left,width,opacity] duration-350 ease-out-soft',
                  indicator.visible ? 'opacity-100' : 'opacity-0',
                )}
                style={{ left: indicator.left, width: indicator.width, '--indicator-left': `${indicator.left}px` } as CSSProperties}
              />
              <GlassIndicator active={pathname} underline />
              {NAV_ITEMS.map((item) => {
                const active = pathname.startsWith(item.href)
                return (
                  <div key={item.href} className="relative">
                    <Link
                      href={item.href}
                      onMouseEnter={(e) => moveIndicator(e.currentTarget)}
                      onFocus={(e) => moveIndicator(e.currentTarget)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'relative flex h-8 items-center px-3 text-[13px] transition-colors duration-200',
                        active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {item.label}

                    </Link>
                  </div>
                )
              })}
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            className="glass-press flex size-9 items-center justify-center rounded-md transition-[background-color,scale] hover:bg-muted md:hidden"
            aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'}
            ref={menuButton}
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <nav
        id="menu-mobile"
        inert={!menuOpen}
        aria-label="Principal (mobile)"
        className={cn(
          'grid overflow-hidden border-b border-border bg-background transition-[grid-template-rows,opacity] duration-300 ease-out-soft md:hidden',
          menuOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] border-transparent opacity-0',
        )}
      >
        <ul className="min-h-0 px-5">
          {NAV_ITEMS.map((item) => (
            <li key={item.href} className="border-t border-border first:border-t-0">
              <Link
                href={item.href}
                onClick={() => setMenuOpen(false)}
                aria-current={pathname.startsWith(item.href) ? 'page' : undefined}
                className="flex h-12 items-center justify-between text-sm"
              >
                {item.label}
                <span aria-hidden="true" className="text-muted-foreground">
                  {'→'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
