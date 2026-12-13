import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import { api } from '../api'
import { useAuth } from '../context/AuthContext'
import { activityIcon, docMeta, fileIcon, formatSize, greeting } from '../lib/format'

// turn raw daily counts into bar heights (%), with a small floor so empty days still show a stub
const toBars = (series = []) => {
  const max = Math.max(...series, 0)
  return series.map((v) => (max ? Math.max(8, Math.round((v / max) * 100)) : 8))
}

function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    api('/stats')
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(err.message))
    return () => {
      cancelled = true
    }
  }, [])

  const stats = data?.stats
  const storagePct = stats ? Math.min(100, (stats.storageBytes / stats.storageLimitBytes) * 100) : 0
  const firstName = user?.name?.split(' ')[0]

  return (
    <AppLayout>
      {/* Header */}
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <p className="text-muted-va small mb-1">
            {greeting()}{firstName ? `, ${firstName}` : ''}
          </p>
          <h1 className="h3 mb-0">Your legal command center</h1>
        </div>

        <Link to="/upload" className="btn-premium btn-sm-premium">
          <i className="bi bi-plus-lg"></i> New document
        </Link>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="row g-3 mb-4">
        <StatCard title="Documents" value={stats ? stats.documents : '–'} bars={toBars(data?.series.documents)} />
        <StatCard title="Questions asked" value={stats ? stats.questions : '–'} bars={toBars(data?.series.questions)} />
        <StatCard title="Citations found" value={stats ? stats.citations : '–'} bars={toBars(data?.series.citations)} />

        <div className="col-sm-6 col-xl-3">
          <div className="glass stat-card">
            <div className="small text-muted-va">Storage used</div>
            <div className="stat-value">{stats ? formatSize(stats.storageBytes) : '–'}</div>
            {stats && (
              <div className="small text-muted-va">of {formatSize(stats.storageLimitBytes)}</div>
            )}
            <div className="progress mt-3" style={{ height: '6px', background: 'rgba(148,163,184,.15)' }}>
              <div
                className="progress-bar"
                style={{ width: `${storagePct}%`, background: 'linear-gradient(90deg,var(--primary),var(--accent))' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Recent Documents */}
      <div className="row g-3">
        <div className="col-lg-8">
          <div className="glass p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <div>
                <p className="section-label mb-1">Library</p>
                <h2 className="h5 mb-0">Recent documents</h2>
              </div>
              <Link to="/documents" className="btn-ghost btn-sm-premium">View all</Link>
            </div>

            {!data && !error && <p className="small text-muted-va mb-0">Loading…</p>}

            {data?.recentDocuments.length === 0 && (
              <p className="small text-muted-va mb-0">
                No documents yet. <Link to="/upload">Upload your first one</Link>.
              </p>
            )}

            {data?.recentDocuments.map((doc) => (
              <DocumentRow key={doc._id} icon={fileIcon(doc.type)} title={doc.originalName} meta={`${doc.status} · ${docMeta(doc)}`} to={`/workspace/${doc._id}`} />
            ))}
          </div>
        </div>

        {/* AI Activity */}
        <div className="col-lg-4">
          <div className="glass p-4 h-100">
            <p className="section-label mb-1">AI activity</p>
            <h2 className="h5 mb-4">Recent insights</h2>

            {!data && !error && <p className="small text-muted-va mb-0">Loading…</p>}
            {data?.recentActivity.length === 0 && <p className="small text-muted-va mb-0">Nothing yet.</p>}

            {data?.recentActivity.map((a) => (
              <ActivityItem key={a._id} icon={activityIcon[a.type]} title={a.title} text={a.documentName || a.detail} />
            ))}
          </div>
        </div>
      </div>

      {/* Suggested Actions */}
      <div className="mt-4">
        <p className="section-label mb-2">Suggested actions</p>
        <div className="row g-3">
          <ActionCard icon="bi-cloud-arrow-up" title="Upload a new contract" description="Add a document to your workspace." to="/upload" />
          <ActionCard icon="bi-chat-dots" title="Continue last chat" description="Return to your latest document conversation." to="/workspace" />
          <ActionCard icon="bi-bar-chart" title="Review weekly insights" description="See your document and AI activity." to="/history" />
        </div>
      </div>
    </AppLayout>
  )
}

/* ---------------- Components ---------------- */

function StatCard({ title, value, bars }) {
  return (
    <div className="col-sm-6 col-xl-3">
      <div className="glass stat-card">
        <div className="glow-orb"></div>
        <div className="small text-muted-va">{title}</div>
        <div className="stat-value">{value}</div>
        <div className="sparkline" aria-hidden="true">
          {bars.map((height, index) => (
            <span key={index} style={{ height: `${height}%` }} />
          ))}
        </div>
      </div>
    </div>
  )
}

function DocumentRow({ icon, title, meta, to }) {
  return (
    <div className="d-flex align-items-center gap-3 py-3 border-bottom">
      <div className="icon-glow">
        <i className={`bi ${icon}`}></i>
      </div>

      <div className="flex-grow-1 min-w-0">
        <h3 className="h6 mb-1 text-truncate">{title}</h3>
        <p className="small text-muted-va mb-0">{meta}</p>
      </div>

      <Link to={to} className="btn-ghost btn-sm-premium">Open</Link>
    </div>
  )
}

function ActivityItem({ icon, title, text }) {
  return (
    <div className="d-flex gap-3 mb-4">
      <div className="icon-glow flex-shrink-0">
        <i className={`bi ${icon}`}></i>
      </div>
      <div className="min-w-0">
        <div className="small fw-semibold">{title}</div>
        <div className="small text-muted-va text-break">{text}</div>
      </div>
    </div>
  )
}

function ActionCard({ icon, title, description, to }) {
  return (
    <div className="col-md-4">
      <Link to={to} className="glass card-bento h-100 d-block text-decoration-none">
        <div className="icon-glow mb-3">
          <i className={`bi ${icon}`}></i>
        </div>
        <h3 className="h6 mb-1">{title}</h3>
        <p className="small text-muted-va mb-0">{description}</p>
      </Link>
    </div>
  )
}

export default Dashboard
