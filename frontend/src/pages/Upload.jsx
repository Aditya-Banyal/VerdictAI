import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import AppLayout from '../components/AppLayout'
import { api } from '../api'
import { formatSize } from '../lib/format'

const MAX_FILE_SIZE = 10 * 1024 * 1024

const allowedTypes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'image/png',
  'image/jpeg',
]

function Upload() {
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const [selectedFile, setSelectedFile] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const handleFile = (file) => {
    if (!file) return

    setError('')

    if (!allowedTypes.includes(file.type)) {
      setError('Please select a PDF, DOC, DOCX, PNG, or JPG file.')
      return
    }

    if (file.size === 0) {
      setError('That file is empty.')
      return
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('File must be less than 10 MB.')
      return
    }

    setSelectedFile(file)
  }

  const handleFileChange = (event) => {
    handleFile(event.target.files?.[0])
    event.target.value = '' // allow picking the same file again after an error
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragging(false)
    if (!uploading) handleFile(event.dataTransfer.files?.[0])
  }

  const openFilePicker = () => {
    if (!uploading) fileInputRef.current?.click()
  }

  const handleUpload = async () => {
    if (!selectedFile || uploading) return
    setUploading(true)
    setError('')

    try {
      // the backend (multer) reads the file from the form field named "file"
      const formData = new FormData()
      formData.append('file', selectedFile)
      const { document } = await api('/documents', { method: 'POST', formData })
      navigate(`/workspace/${document._id}`)
    } catch (err) {
      setError(err.message)
      setUploading(false)
    }
  }

  return (
    <AppLayout>
      <p className="section-label mb-2">Ingest</p>

      <h1 className="h3 mb-2">Upload a legal document</h1>

      <p className="text-muted-va mb-4" style={{ maxWidth: '36rem' }}>
        Drop a PDF, DOCX, or image (up to 10 MB). Your file is stored privately and only you can open it.
      </p>

      {/* Error */}
      {error && (
        <div className="alert alert-danger mb-4" role="alert">
          <i className="bi bi-exclamation-triangle me-2"></i>
          {error}
        </div>
      )}

      {/* Dropzone */}
      <div
        className={`dropzone glass mb-4 ${isDragging ? 'is-dragover' : ''}`}
        onDragOver={(event) => {
          event.preventDefault()
          setIsDragging(true)
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
        onClick={openFilePicker}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault()
            openFilePicker()
          }
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
          hidden
          onChange={handleFileChange}
        />

        <div className="dropzone-icon">
          <i className="bi bi-cloud-arrow-up"></i>
        </div>

        <h2 className="h5 mb-2">Drop your file here</h2>

        <p className="text-muted-va small mb-3">or click to browse · PDF, DOCX, PNG, JPG</p>

        <span className="btn-ghost btn-sm-premium">Choose file</span>
      </div>

      {/* Selected file */}
      {selectedFile && (
        <div className="glass p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div className="min-w-0">
              <div className="badge-soft mb-2">
                <i className="bi bi-check-circle"></i> Ready
              </div>

              <h3 className="h5 mb-1 text-break">{selectedFile.name}</h3>

              <p className="small text-muted-va mb-0">
                {selectedFile.type || 'Unknown type'} · {formatSize(selectedFile.size)}
              </p>
            </div>

            <button type="button" className="btn-premium" onClick={handleUpload} disabled={uploading}>
              {uploading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                  Uploading…
                </>
              ) : (
                <>
                  Upload &amp; open <i className="bi bi-arrow-right"></i>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </AppLayout>
  )
}

export default Upload
