import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Navbar() {
  const { status, user } = useAuth()
  const signedIn = status === 'authenticated'
  const [menuOpen, setMenuOpen] = useState(false)
  const [lightMode, setLightMode] = useState(() => {
    return localStorage.getItem('verdictai-theme') === 'light'
  })

  const toggleTheme = () => {
    const newLightMode = !lightMode

    setLightMode(newLightMode)

    if (newLightMode) {
      document.body.classList.add('light-mode')
      localStorage.setItem('verdictai-theme', 'light')
    } else {
      document.body.classList.remove('light-mode')
      localStorage.setItem('verdictai-theme', 'dark')
    }
  }

  const closeMenu = () => {
    setMenuOpen(false)
  }

  return (
    <div className="nav-float-wrap">
      <nav className="nav-glass" aria-label="Main">

        <Link to="/" className="brand" onClick={closeMenu}>
          <span className="brand-mark">V</span>
          VerdictAI
        </Link>

        <button
          className="nav-toggle btn-icon"
          type="button"
          aria-label="Open menu"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <i className="bi bi-list"></i>
        </button>

        <ul className={`nav-links ${menuOpen ? 'open' : ''}`}>
          <li>
            <Link to="/" className="active" onClick={closeMenu}>
              Home
            </Link>
          </li>

          <li>
            <Link to="/workspace" onClick={closeMenu}>
              Workspace
            </Link>
          </li>

          <li>
            <Link to="/documents" onClick={closeMenu}>
              Documents
            </Link>
          </li>

          <li>
            <Link to="/pricing" onClick={closeMenu}>
              Pricing
            </Link>
          </li>

          <li>
            <Link to="/about" onClick={closeMenu}>
              About
            </Link>
          </li>
        </ul>

        <div className="nav-actions">

          <button
            type="button"
            className="btn-icon"
            aria-label="Toggle theme"
            title={lightMode ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            onClick={toggleTheme}
          >
            <i className={lightMode ? 'bi bi-sun-fill' : 'bi bi-moon-stars'}></i>
          </button>

          {!signedIn && (
            <Link
              to="/login"
              className="btn-ghost btn-sm-premium d-none d-sm-inline-flex"
            >
              Sign In
            </Link>
          )}

          <Link
            to={signedIn ? '/dashboard' : '/login'}
            className="btn-premium btn-sm-premium"
          >
            {signedIn ? `Dashboard${user?.name ? ` · ${user.name.split(' ')[0]}` : ''}` : 'Launch'}
          </Link>

        </div>
      </nav>
    </div>
  )
}

export default Navbar