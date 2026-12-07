import React, { useState, useEffect } from 'react'
import { APP_NAME } from './physics'
import Navbar from './Navbar'
import './LandingPage.css'
import './ContactPage.css'

const TOPICS = ['Otázka k projektu', 'Nahlásenie chyby', 'Spolupráca', 'Iné']

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function ContactPage({
  onBack = () => {},
  onStart = () => {},
  email = 'autor@example.com',
  github = 'https://github.com/',
  school = 'Maturitný projekt / Ročníková práca 2026',
}) {
  const [form, setForm] = useState({ name: '', from: '', topic: TOPICS[0], message: '' })
  const [touched, setTouched] = useState(false)
  const [sent, setSent] = useState(false)

  useEffect(() => { window.scrollTo(0, 0) }, [])

  const set = (k) => (e) => setForm((o) => ({ ...o, [k]: e.target.value }))

  const errors = {
    name: form.name.trim().length < 2 ? 'Zadaj meno.' : '',
    from: !EMAIL_RE.test(form.from.trim()) ? 'Zadaj platný e-mail.' : '',
    message: form.message.trim().length < 10 ? 'Správa je príliš krátka.' : '',
  }
  const hasErrors = Object.values(errors).some(Boolean)

  const handleSubmit = (e) => {
    e.preventDefault()
    setTouched(true)
    if (hasErrors) return
    const subject = `[${APP_NAME}] ${form.topic}`
    const body = `${form.message.trim()}\n\n— ${form.name.trim()} (${form.from.trim()})`
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
    setSent(true)
  }

  const reset = () => {
    setForm({ name: '', from: '', topic: TOPICS[0], message: '' })
    setTouched(false)
    setSent(false)
  }

  const err = (k) => (touched && errors[k] ? <span className="cf__err" role="alert">{errors[k]}</span> : null)

  return (
    <div className="lp">
      <Navbar onBack={onBack} backLabel="Domov" page="Kontakt" cta={{ label: 'Konfigurovať', onClick: onStart }} />

      <main className="contact">
        <section className="block">
          <div className="label">Kontakt</div>

          <div className="contact__grid">
            {/* ĽAVÝ STĹPEC: informácie */}
            <div className="contact__intro">
              <h1>Ozvi sa<br />nám<span>.</span></h1>
              <p>Máš otázku k projektu, našiel si chybu alebo chceš spolupracovať? Napíš a ozveme sa čo najskôr.</p>

              <ul className="contact__info">
                <li>
                  <span className="contact__k">E-mail</span>
                  <a href={`mailto:${email}`}>{email}</a>
                </li>
                <li>
                  <span className="contact__k">GitHub</span>
                  <a href={github} target="_blank" rel="noreferrer">{github.replace(/^https?:\/\//, '')}</a>
                </li>
                <li>
                  <span className="contact__k">Projekt</span>
                  <span>{school}</span>
                </li>
                <li>
                  <span className="contact__k">Odpoveď</span>
                  <span>Zvyčajne do 2 pracovných dní</span>
                </li>
              </ul>
            </div>

            {/* PRAVÝ STĹPEC: formulár */}
            <div className="contact__panel">
              {sent ? (
                <div className="cf__done" role="status">
                  <div className="cf__done-mark" aria-hidden="true" />
                  <h2>Správa pripravená</h2>
                  <p>Otvoril sa tvoj e-mailový program so správou pre {email}. Stačí ju odoslať. Ak sa nič neotvorilo, napíš nám priamo na uvedený e-mail.</p>
                  <button className="btn btn--line" onClick={reset}>Napísať ďalšiu</button>
                </div>
              ) : (
                <form className="cf" onSubmit={handleSubmit} noValidate>
                  <div className="cf__head">Nová správa</div>

                  <label className="cf__field">
                    <span className="cf__label">Meno</span>
                    <input type="text" value={form.name} onChange={set('name')} autoComplete="name" aria-invalid={touched && !!errors.name} />
                    {err('name')}
                  </label>

                  <label className="cf__field">
                    <span className="cf__label">Tvoj e-mail</span>
                    <input type="email" value={form.from} onChange={set('from')} autoComplete="email" aria-invalid={touched && !!errors.from} />
                    {err('from')}
                  </label>

                  <div className="cf__field">
                    <span className="cf__label">Téma</span>
                    <div className="cells cells--2" role="group" aria-label="Téma">
                      {TOPICS.map((t) => (
                        <button
                          type="button" key={t}
                          className={form.topic === t ? 'is-on' : ''}
                          aria-pressed={form.topic === t}
                          onClick={() => setForm((o) => ({ ...o, topic: t }))}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="cf__field">
                    <span className="cf__label">Správa</span>
                    <textarea rows={6} value={form.message} onChange={set('message')} aria-invalid={touched && !!errors.message} />
                    {err('message')}
                  </label>

                  <button type="submit" className="btn btn--solid btn--lg">Odoslať správu</button>
                </form>
              )}
            </div>
          </div>
        </section>
      </main>

    
    </div>
  )
}