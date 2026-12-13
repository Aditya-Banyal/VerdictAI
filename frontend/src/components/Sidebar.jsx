import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Sidebar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const handleSignOut = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const isActive = (path) => {
    return location.pathname === path
  }

  return (
    <aside className="sidebar">

      <Link
        to="/"
        className="brand mb-3 px-2"
      >
        <span className="brand-mark">V</span>
        VerdictAI
      </Link>

      <Link
        to="/dashboard"
        className={`sidebar-link ${
          isActive('/dashboard') ? 'active' : ''
        }`}
      >
        <i className="bi bi-grid-1x2"></i>
        Dashboard
      </Link>

      <Link
        to="/workspace"
        className={`sidebar-link ${
          isActive('/workspace') ? 'active' : ''
        }`}
      >
        <i className="bi bi-layout-sidebar"></i>
        Workspace
      </Link>

      <Link
        to="/upload"
        className={`sidebar-link ${
          isActive('/upload') ? 'active' : ''
        }`}
      >
        <i className="bi bi-cloud-arrow-up"></i>
        Upload
      </Link>

      <Link
        to="/documents"
        className={`sidebar-link ${
          isActive('/documents') ? 'active' : ''
        }`}
      >
        <i className="bi bi-folder2-open"></i>
        Documents
      </Link>

      <Link
        to="/history"
        className={`sidebar-link ${
          isActive('/history') ? 'active' : ''
        }`}
      >
        <i className="bi bi-clock-history"></i>
        History
      </Link>

      <Link
        to="/settings"
        className={`sidebar-link ${
          isActive('/settings') ? 'active' : ''
        }`}
      >
        <i className="bi bi-sliders"></i>
        Settings
      </Link>

      <div className="mt-auto pt-3">

        <Link
          to="/about"
          className="sidebar-link"
        >
          <i className="bi bi-info-circle"></i>
          About
        </Link>

        {user && (
          <div className="small text-muted-va px-2 pb-2 text-truncate" title={user.email}>
            {user.name}
          </div>
        )}

        <button
          type="button"
          className="sidebar-link w-100 border-0 bg-transparent text-start"
          onClick={handleSignOut}
        >
          <i className="bi bi-box-arrow-right"></i>
          Sign out
        </button>

      </div>

    </aside>
  )
}

export default Sidebar