export function formatSize(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  if (bytes < 1024 ** 3) return `${(bytes / 1024 / 1024).toFixed(1)} MB`
  return `${(bytes / 1024 ** 3).toFixed(2)} GB`
}

export function formatDate(value) {
  const d = new Date(value)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'Today'
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' })
}

export function formatDateTime(value) {
  const d = new Date(value)
  return `${formatDate(value)} · ${d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`
}

export function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export function fileIcon(type) {
  if (type === 'PDF') return 'bi-file-earmark-pdf'
  if (type === 'DOC' || type === 'DOCX') return 'bi-file-earmark-word'
  return 'bi-file-earmark-image'
}

export function statusBadgeClass(status) {
  return status === 'Indexed' ? 'text-bg-success' : status === 'Failed' ? 'text-bg-danger' : 'text-bg-warning'
}

export function docMeta(doc) {
  return [doc.pages ? `${doc.pages} pages` : null, doc.type, formatSize(doc.size), formatDate(doc.createdAt)].filter(Boolean).join(' · ')
}

export const activityIcon = {
  upload: 'bi-cloud-arrow-up',
  question: 'bi-chat-square-text',
  citation: 'bi-quote',
  risk: 'bi-shield-exclamation',
  summary: 'bi-file-text',
}
