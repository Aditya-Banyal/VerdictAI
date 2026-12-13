import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { api, apiBlob } from '../api'
import { useAuth } from '../context/AuthContext'
import { formatSize, statusBadgeClass } from '../lib/format'

const suggestions = [
  'Summarize this document',
  'Explain the termination clause',
  'List key risks',
]

/* /workspace (no id): jump to the most recent document, or explain that there is none */
function WorkspaceHome() {
  const [state, setState] = useState({ loading: true, firstId: null, error: '' })

  useEffect(() => {
    let cancelled = false
    api('/documents')
      .then((d) => !cancelled && setState({ loading: false, firstId: d.documents[0]?._id || null, error: '' }))
      .catch((err) => !cancelled && setState({ loading: false, firstId: null, error: err.message }))
    return () => {
      cancelled = true
    }
  }, [])

  if (state.loading) return <Centered><div className="spinner-border" role="status" aria-label="Loading" /></Centered>
  if (state.firstId) return <Navigate to={`/workspace/${state.firstId}`} replace />

  return (
    <Centered>
      <div className="icon-glow mx-auto mb-3"><i className="bi bi-folder2-open"></i></div>
      <h1 className="h5">{state.error ? 'Could not load your documents' : 'No documents yet'}</h1>
      <p className="small text-muted-va">{state.error || 'Upload a document to start asking questions about it.'}</p>
      <Link to="/upload" className="btn-premium btn-sm-premium">Upload a document</Link>
    </Centered>
  )
}

function Centered({ children }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center text-center" style={{ minHeight: '100vh', padding: '2rem' }}>
      {children}
    </div>
  )
}

function Workspace() {
  const { id } = useParams()
  // key = remount (and reset all state) whenever the user switches document
  return id ? <DocumentWorkspace key={id} id={id} /> : <WorkspaceHome />
}

function DocumentWorkspace({ id }) {
  const { user } = useAuth()
  const showCitations = user?.settings?.citationMode !== false

  const [doc, setDoc] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [messages, setMessages] = useState([])

  const [fileUrl, setFileUrl] = useState(null)
  const [fileError, setFileError] = useState('')
  const [zoom, setZoom] = useState(100)

  const [question, setQuestion] = useState('')
  const [isThinking, setIsThinking] = useState(false)
  const [chatError, setChatError] = useState('')
  const [copiedId, setCopiedId] = useState(null)

  const messagesRef = useRef(null)

  // 1) the document record + its saved chat
  useEffect(() => {
    let cancelled = false
    Promise.all([api(`/documents/${id}`), api(`/documents/${id}/messages`)])
      .then(([d, m]) => {
        if (cancelled) return
        setDoc(d.document)
        setMessages(m.messages)
      })
      .catch((err) => !cancelled && setLoadError(err.status === 404 ? 'This document was not found.' : err.message))
    return () => {
      cancelled = true
    }
  }, [id])

  // 2) the file itself. <iframe src> can't send the Authorization header, so we fetch the bytes
  //    with the token and show them through a temporary blob: URL.
  const previewable = doc && ['PDF', 'PNG', 'JPG'].includes(doc.type)
  useEffect(() => {
    if (!previewable) return
    let cancelled = false
    let url
    apiBlob(`/documents/${id}/file`)
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setFileUrl(url)
      })
      .catch((err) => !cancelled && setFileError(err.message))
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [id, previewable])

  // keep the newest message in view
  useEffect(() => {
    const el = messagesRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, isThinking])

  const changeZoom = (amount) => setZoom((z) => Math.min(200, Math.max(50, z + amount)))

  const handleDownload = useCallback(async () => {
    try {
      const blob = await apiBlob(`/documents/${id}/file`)
      const url = URL.createObjectURL(blob)
      const a = window.document.createElement('a')
      a.href = url
      a.download = doc?.originalName || 'document'
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (err) {
      setChatError(err.message)
    }
  }, [id, doc])

  const submitQuestion = async (event) => {
    event.preventDefault()
    const text = question.trim()
    if (!text || isThinking) return

    const tempId = `tmp-${Date.now()}`
    setMessages((prev) => [...prev, { _id: tempId, role: 'user', content: text, citations: [] }])
    setQuestion('')
    setChatError('')
    setIsThinking(true)

    try {
      const data = await api(`/documents/${id}/ask`, { method: 'POST', body: { question: text } })
      // swap the temporary bubble for the saved question + the answer
      setMessages((prev) => [...prev.filter((m) => m._id !== tempId), ...data.messages])
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m._id !== tempId))
      setQuestion(text) // give the text back so nothing is lost
      setChatError(err.message)
    } finally {
      setIsThinking(false)
    }
  }

  const handleNewChat = async () => {
    if (messages.length > 0 && !window.confirm('Clear this conversation?')) return
    try {
      await api(`/documents/${id}/messages`, { method: 'DELETE' })
      setMessages([])
      setQuestion('')
      setChatError('')
    } catch (err) {
      setChatError(err.message)
    }
  }

  const copyMessage = async (message) => {
    try {
      await navigator.clipboard.writeText(message.content)
      setCopiedId(message._id)
      setTimeout(() => setCopiedId(null), 1500)
    } catch {
      setChatError('Could not copy to the clipboard.')
    }
  }

  if (loadError) {
    return (
      <Centered>
        <div className="icon-glow mx-auto mb-3"><i className="bi bi-exclamation-triangle"></i></div>
        <h1 className="h5">{loadError}</h1>
        <Link to="/documents" className="btn-ghost btn-sm-premium mt-2">Back to documents</Link>
      </Centered>
    )
  }
  if (!doc) return <Centered><div className="spinner-border" role="status" aria-label="Loading document" /></Centered>

  const isImage = doc.type === 'PNG' || doc.type === 'JPG'

  return (
    <div className="workspace-layout">
      {/* LEFT: DOCUMENT VIEWER */}
      <section className="glass pdf-panel" aria-label="Document reader">
        <div className="panel-toolbar">
          <Link to="/dashboard" className="btn-icon" title="Back" aria-label="Back to dashboard">
            <i className="bi bi-arrow-left"></i>
          </Link>

          <div className="flex-grow-1 min-w-0">
            <div className="small fw-semibold text-truncate">{doc.originalName}</div>
            <div className="text-muted-va" style={{ fontSize: '0.7rem' }}>
              {doc.type} · {formatSize(doc.size)}{doc.pages ? ` · ${doc.pages} pages` : ''}{' '}
              <span className={`badge ${statusBadgeClass(doc.status)}`}>{doc.status}</span>
            </div>
          </div>

          <div className="d-flex align-items-center gap-1">
            {isImage && (
              <>
                <button type="button" className="btn-icon" title="Zoom out" aria-label="Zoom out" onClick={() => changeZoom(-10)}>
                  <i className="bi bi-zoom-out"></i>
                </button>
                <span className="small text-muted-va px-1">{zoom}%</span>
                <button type="button" className="btn-icon" title="Zoom in" aria-label="Zoom in" onClick={() => changeZoom(10)}>
                  <i className="bi bi-zoom-in"></i>
                </button>
              </>
            )}

            <button type="button" className="btn-icon" title="Download" aria-label="Download" onClick={handleDownload}>
              <i className="bi bi-download"></i>
            </button>

            <button type="button" className="btn-icon" title="Fullscreen" aria-label="Fullscreen" onClick={() => window.document.documentElement.requestFullscreen?.()}>
              <i className="bi bi-fullscreen"></i>
            </button>
          </div>
        </div>

        <div
          className="pdf-viewer-area"
          id="pdf-viewer"
          style={{ position: 'relative', ...(doc.type === 'PDF' ? { padding: 0, overflow: 'hidden' } : {}) }}
        >
          {!previewable && (
            <div className="text-center py-5">
              <div className="icon-glow mx-auto mb-3"><i className="bi bi-file-earmark-word"></i></div>
              <h2 className="h6">Preview isn’t available for {doc.type} files</h2>
              <p className="small text-muted-va">You can still ask questions about it, or download the original.</p>
              <button type="button" className="btn-ghost btn-sm-premium" onClick={handleDownload}>
                <i className="bi bi-download"></i> Download
              </button>
            </div>
          )}

          {previewable && fileError && (
            <div className="alert alert-danger m-3" role="alert">{fileError}</div>
          )}

          {previewable && !fileError && !fileUrl && (
            <div className="text-center py-5"><div className="spinner-border" role="status" aria-label="Loading file" /></div>
          )}

          {fileUrl && doc.type === 'PDF' && (
            <iframe
              title={doc.originalName}
              src={fileUrl}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, background: '#fff' }}
            />
          )}

          {fileUrl && isImage && (
            <div className="d-flex justify-content-center">
              <img
                src={fileUrl}
                alt={doc.originalName}
                style={{ maxWidth: '100%', height: 'auto', transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
              />
            </div>
          )}
        </div>
      </section>

      {/* RIGHT: AI COPILOT */}
      <aside className="glass copilot-panel" aria-label="AI Copilot">
        <div className="panel-toolbar">
          <div className="d-flex align-items-center gap-2">
            <span className="brand-mark" style={{ width: '1.6rem', height: '1.6rem', fontSize: '0.75rem' }}>V</span>
            <div>
              <div className="small fw-semibold">AI Copilot</div>
              <div className="text-muted-va" style={{ fontSize: '0.65rem' }}>Document-grounded answers</div>
            </div>
          </div>

          <button type="button" className="btn-icon ms-auto" title="New chat" aria-label="New chat" onClick={handleNewChat}>
            <i className="bi bi-plus-lg"></i>
          </button>
        </div>

        {/* Messages */}
        <div className="copilot-messages" id="chat-messages" ref={messagesRef}>
          <div className="msg msg-ai">
            I’ve opened <strong>{doc.originalName}</strong>. Ask me about parties, obligations, termination, risk, or anything else in this document.
          </div>

          {messages.map((message) => (
            <div key={message._id} className={`msg ${message.role === 'ai' ? 'msg-ai' : 'msg-user'}`}>
              <span style={{ whiteSpace: 'pre-wrap' }}>{message.content}</span>

              {message.role === 'ai' && showCitations && message.citations?.map((c, i) => (
                <span key={i} className="citation" title={c.text}>p.{c.page}</span>
              ))}

              {message.role === 'ai' && (
                <div className="msg-actions">
                  <button type="button" onClick={() => copyMessage(message)}>
                    <i className={`bi ${copiedId === message._id ? 'bi-check2' : 'bi-clipboard'}`}></i>{' '}
                    {copiedId === message._id ? 'Copied' : 'Copy'}
                  </button>
                </div>
              )}
            </div>
          ))}

          {isThinking && (
            <div className="msg msg-ai">
              <span className="typing-dots"><span></span><span></span><span></span></span>
            </div>
          )}
        </div>

        {chatError && (
          <div className="alert alert-danger py-2 small mx-3 mb-2" role="alert">{chatError}</div>
        )}

        {/* Suggestions */}
        <div className="suggestions">
          {suggestions.map((s) => (
            <button key={s} type="button" className="chip" onClick={() => setQuestion(s)}>{s}</button>
          ))}
        </div>

        {/* Input */}
        <div className="copilot-input-wrap">
          <form onSubmit={submitQuestion}>
            <div className="copilot-input-box">
              <textarea
                rows="1"
                placeholder="Ask about this document…"
                aria-label="Your question"
                maxLength={2000}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault()
                    e.currentTarget.form.requestSubmit()
                  }
                }}
              />

              <button type="submit" className="btn-send" aria-label="Send" disabled={isThinking || !question.trim()}>
                <i className="bi bi-arrow-up"></i>
              </button>
            </div>

            <p className="kbd-hint">Press Enter to send · Shift+Enter for new line</p>
          </form>
        </div>
      </aside>
    </div>
  )
}

export default Workspace
