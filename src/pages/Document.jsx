import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import { api } from '../api'
import { docMeta, fileIcon, statusBadgeClass } from '../lib/format'

function Documents() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('') // debounced value actually sent to the server
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setQuery(search.trim()), 300)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    api(`/documents${query ? `?search=${encodeURIComponent(query)}` : ''}`)
      .then((d) => {
        if (cancelled) return
        setDocuments(d.documents)
        setError('')
      })
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [query])

  const handleDelete = useCallback(async (doc) => {
    if (!window.confirm(`Delete "${doc.originalName}" and its chat? This cannot be undone.`)) return
    try {
      await api(`/documents/${doc._id}`, { method: 'DELETE' })
      setDocuments((prev) => prev.filter((d) => d._id !== doc._id))
    } catch (err) {
      setError(err.message)
    }
  }, [])

  return (
    <AppLayout>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <p className="section-label mb-1">Library</p>
          <h1 className="h3 mb-0">Documents</h1>
          <p className="small text-muted-va mb-0 mt-1">Manage your legal documents and indexed files.</p>
        </div>

        <Link to="/upload" className="btn-premium">
          <i className="bi bi-plus-lg"></i> Upload document
        </Link>
      </div>

      {/* Search */}
      <div className="glass p-3 mb-3">
        <div className="input-group">
          <span className="input-group-text bg-transparent border-0 text-muted-va">
            <i className="bi bi-search"></i>
          </span>
          <input
            type="text"
            className="form-control border-0 bg-transparent text-light"
            placeholder="Search documents..."
            aria-label="Search documents"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </div>
      )}

      {/* Documents */}
      <div className="glass p-3">
        {loading && documents.length === 0 ? (
          <p className="small text-muted-va text-center py-4 mb-0">Loading…</p>
        ) : documents.length === 0 ? (
          <div className="text-center py-5">
            <div className="icon-glow mx-auto mb-3">
              <i className={`bi ${query ? 'bi-search' : 'bi-folder2-open'}`}></i>
            </div>
            <h2 className="h5">{query ? 'No documents found' : 'No documents yet'}</h2>
            <p className="small text-muted-va mb-0">
              {query ? 'Try a different search term.' : <>Start by <Link to="/upload">uploading a document</Link>.</>}
            </p>
          </div>
        ) : (
          documents.map((doc) => <DocumentItem key={doc._id} doc={doc} onDelete={handleDelete} />)
        )}
      </div>
    </AppLayout>
  )
}

function DocumentItem({ doc, onDelete }) {
  return (
    <div className="d-flex flex-wrap align-items-center gap-3 p-3 border-bottom">
      <div className="icon-glow flex-shrink-0">
        <i className={`bi ${fileIcon(doc.type)}`}></i>
      </div>

      <div className="flex-grow-1 min-w-0">
        <h2 className="h6 mb-1 text-truncate">{doc.originalName}</h2>
        <div className="small text-muted-va">{docMeta(doc)}</div>
      </div>

      <span className={`badge ${statusBadgeClass(doc.status)}`}>{doc.status}</span>

      <Link to={`/workspace/${doc._id}`} className="btn-ghost btn-sm-premium">Open</Link>

      <button type="button" className="btn-icon" title="Delete" aria-label={`Delete ${doc.originalName}`} onClick={() => onDelete(doc)}>
        <i className="bi bi-trash"></i>
      </button>
    </div>
  )
}

export default Documents
