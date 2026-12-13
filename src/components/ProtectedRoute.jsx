import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function FullPage({ children }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center text-center gap-3" style={{ minHeight: '100vh', padding: '2rem' }}>
      {children}
    </div>
  )
}

// Pages that need a logged-in user.
export default function ProtectedRoute({ children }) {
  const { status, retry } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <FullPage>
        <div className="spinner-border" role="status" aria-label="Loading" />
        <p className="text-muted-va small mb-0">Checking your session…</p>
      </FullPage>
    )
  }

  if (status === 'error') {
    return (
      <FullPage>
        <i className="bi bi-wifi-off" style={{ fontSize: '2rem' }}></i>
        <h1 className="h5 mb-0">Can’t reach the server</h1>
        <p className="text-muted-va small mb-0">Your session is still saved. Check that the backend is running, then try again.</p>
        <button type="button" className="btn-premium btn-sm-premium" onClick={retry}>Try again</button>
      </FullPage>
    )
  }

  if (status !== 'authenticated') {
    // remember where the user was going, so login can send them back
    return <Navigate to="/login" replace state={{ from: location }} />
  }
  return children
}

// Login / register: a signed-in user has no business here.
export function GuestRoute({ children }) {
  const { status } = useAuth()
  if (status === 'loading') return null
  if (status === 'authenticated') return <Navigate to="/dashboard" replace />
  return children
}
