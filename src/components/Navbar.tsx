'use client'

import Link from 'next/link'
import { useState } from 'react'

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <>
      <nav className="navbar" role="navigation" aria-label="Main navigation">
        <div className="navbar-inner">
          <Link href="/" className="navbar-logo">
            <div className="navbar-logo-icon">⚗️</div>
            Chemistry World
          </Link>

          <ul className="navbar-links">
            <li><a href="#about">About</a></li>
            <li><a href="#subjects">Subjects</a></li>
            <li><a href="#contact">Contact</a></li>
          </ul>

          <div className="navbar-actions">
            <Link href="/auth/login" className="btn btn-ghost btn-sm">Log In</Link>
            <Link href="/auth/signup" className="btn btn-primary btn-sm">Sign Up</Link>
          </div>

          <button
            className="mobile-menu-btn"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? '✕' : '☰'}
          </button>
        </div>
      </nav>

      <div className={`mobile-nav ${mobileOpen ? 'active' : ''}`}>
        <ul className="mobile-nav-links">
          <li><a href="#about" onClick={() => setMobileOpen(false)}>About</a></li>
          <li><a href="#subjects" onClick={() => setMobileOpen(false)}>Subjects</a></li>
          <li><a href="#contact" onClick={() => setMobileOpen(false)}>Contact</a></li>
        </ul>
        <div className="mobile-nav-actions">
          <Link href="/auth/login" className="btn btn-outline" onClick={() => setMobileOpen(false)}>Log In</Link>
          <Link href="/auth/signup" className="btn btn-primary" onClick={() => setMobileOpen(false)}>Sign Up</Link>
        </div>
      </div>
    </>
  )
}
