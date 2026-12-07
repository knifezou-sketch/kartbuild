import React, { useEffect, useRef, useState } from 'react'
import { APP_NAME } from './physics'
import './Navbar.css'

/**
 * Spoločná navigácia pre všetky obrazovky. Prispôsobuje sa tomu, kde sa používateľ nachádza:
 *  links  – položky menu [{ id, label, onClick? }]. Bez onClick ide o kotvu sekcie (#id) a aktívna sekcia
 *           sa zvýrazňuje pri scrolle; s onClick ide o odkaz na inú stránku (napr. Kontakt).
 *  onBack – zobrazí tlačidlo späť a logo vedie späť (vnútorné stránky)
 *  backLabel – text tlačidla späť (predvolene „Späť“, v konfigurátore „Domov“)
 *  page   – názov aktuálnej stránky v strede lišty (vnútorné stránky bez kotiev)
 *  cta    – { label, onClick } hlavná akcia vpravo
 */
export default function Navbar({ links = [], onBack, backLabel = 'Späť', page, cta }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('')
  const [scrolled, setScrolled] = useState(false)
  const ref = useRef(null)

  const hasMenu = links.length > 0
  const linkKey = links.filter((l) => !l.onClick).map((l) => l.id).join(',')

  // Priebeh scrollu (tenká oranžová čiara hore) a stav "scrolled".
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      const p = max > 0 ? window.scrollY / max : 0
      ref.current?.style.setProperty('--progress', String(Math.min(1, Math.max(0, p))))
      setScrolled(window.scrollY > 8)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Zvýraznenie sekcie, ktorá je práve v strede obrazovky (len ak má stránka kotvy).
  useEffect(() => {
    if (!linkKey || !('IntersectionObserver' in window)) return
    const els = ['top', ...linkKey.split(',')].map((id) => document.getElementById(id)).filter(Boolean)
    if (!els.length) return
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id === 'top' ? '' : e.target.id) }),
      { rootMargin: '-40% 0px -55% 0px' }
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [linkKey])

  // Escape zatvorí mobilné menu.
  useEffect(() => {
    if (!open) return
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const num = (k) => String(k + 1).padStart(2, '0')

  // Odkaz s onClick sa správa ako prechod na inú stránku, ostatné ostávajú kotvy.
  const go = (l, closeMenu) => (e) => {
    if (closeMenu) setOpen(false)
    if (l.onClick) {
      e.preventDefault()
      l.onClick()
    }
  }

  return (
    <header ref={ref} className={`nav${hasMenu ? '' : ' nav--flat'}${scrolled ? ' is-scrolled' : ''}${open ? ' is-open' : ''}`}>
      <div className="nav__progress" aria-hidden="true" />

      <div className="nav__bar">
        <div className="nav__left">
          {onBack && (
            <button className="nav__back" onClick={onBack}><span aria-hidden="true">←</span>{backLabel}</button>
          )}
          {onBack ? (
            <button className="logo" onClick={onBack}><i />{APP_NAME}</button>
          ) : (
            <a href="#top" className="logo" onClick={() => setOpen(false)}><i />{APP_NAME}</a>
          )}
        </div>

        <div className="nav__center">
          {hasMenu ? (
            <nav className="nav__links" aria-label="Hlavná navigácia">
              {links.map((l, k) => (
                <a key={l.id} href={`#${l.id}`} onClick={go(l)} className={active === l.id ? 'is-active' : ''} aria-current={active === l.id ? 'true' : undefined}>
                  <span>{num(k)}</span>{l.label}
                </a>
              ))}
            </nav>
          ) : page ? (
            <span className="nav__page">{page}</span>
          ) : null}
        </div>

        <div className="nav__end">
          {cta && <button className="nav__cta" onClick={cta.onClick}>{cta.label}</button>}
          {hasMenu && (
            <button
              className="nav__burger" onClick={() => setOpen((v) => !v)}
              aria-label={open ? 'Zavrieť menu' : 'Otvoriť menu'} aria-expanded={open} aria-controls="nav-menu"
            >
              <i /><i /><i />
            </button>
          )}
        </div>
      </div>

      {hasMenu && (
        <div className="nav__menu" id="nav-menu">
          {links.map((l, k) => (
            <a key={l.id} href={`#${l.id}`} onClick={go(l, true)}>
              <span>{num(k)}</span>{l.label}
            </a>
          ))}
          {cta && <button className="nav__cta" onClick={() => { setOpen(false); cta.onClick() }}>{cta.label}</button>}
        </div>
      )}
    </header>
  )
}