import { useEffect, useState } from 'react'
import AppLayout from '../components/AppLayout'
import { api } from '../api'
import { activityIcon, formatDateTime } from '../lib/format'

// label -> value for ?type= (the backend accepts a comma-separated list)
const FILTERS = {
  All: '',
  Questions: 'question',
  Citations: 'citation',
  Risks: 'risk',
  Documents: 'upload,summary',
}

function History() {
  const [filter, setFilter] = useState('All')
  const [activities, setActivities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const type = FILTERS[filter]
    api(`/history${type ? `?type=${type}` : ''}`)
      .then((d) => {
        if (cancelled) return
        setActivities(d.activities)
        setError('')
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [filter])

  const handleClear = async () => {
    if (!window.confirm('Delete all of your activity history?')) return
    try {
      await api('/history', { method: 'DELETE' })
      setActivities([])
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <AppLayout>
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-4">
        <div>
          <p className="section-label mb-1">Activity</p>
          <h1 className="h3 mb-1">History</h1>
          <p className="small text-muted-va mb-0">Review your recent document and AI activity.</p>
        </div>

        <button type="button" className="btn-ghost btn-sm-premium" onClick={handleClear} disabled={activities.length === 0}>
          <i className="bi bi-trash"></i> Clear history
        </button>
      </div>

      <div className="d-flex flex-wrap gap-2 mb-3">
        {Object.keys(FILTERS).map((item) => (
          <button
            key={item}
            type="button"
            className={filter === item ? 'btn-premium btn-sm-premium' : 'btn-ghost btn-sm-premium'}
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </div>
      )}

      <div className="glass p-3">
        {loading && activities.length === 0 ? (
          <p className="small text-muted-va text-center py-4 mb-0">Loading…</p>
        ) : activities.length === 0 ? (
          <p className="small text-muted-va text-center py-4 mb-0">No activity to show.</p>
        ) : (
          activities.map((activity) => (
            <div key={activity._id} className="d-flex gap-3 p-3 border-bottom">
              <div className="icon-glow flex-shrink-0">
                <i className={`bi ${activityIcon[activity.type] || 'bi-clock-history'}`}></i>
              </div>

              <div className="flex-grow-1 min-w-0">
                <h2 className="h6 mb-1">{activity.title}</h2>
                <p className="small mb-1 text-break">{activity.detail}</p>
                <p className="small text-muted-va mb-0 text-break">{activity.documentName}</p>
              </div>

              <span className="small text-muted-va text-nowrap">{formatDateTime(activity.createdAt)}</span>
            </div>
          ))
        )}
      </div>
    </AppLayout>
  )
}

export default History
