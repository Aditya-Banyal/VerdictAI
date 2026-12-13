
const DEFAULT_CHUNK_SIZE = 1000
const DEFAULT_OVERLAP = 150

export function splitTextIntoChunks(
  text,
  chunkSize = DEFAULT_CHUNK_SIZE,
  overlap = DEFAULT_OVERLAP
) {
  if (typeof text !== 'string' || !text.trim()) {
    return []
  }

  if (chunkSize <= 0 || overlap < 0 || overlap >= chunkSize) {
    throw new Error('Invalid chunk size or overlap.')
  }

  const cleanText = text.replace(/\s+/g, ' ').trim()
  const chunks = []

  let start = 0

  while (start < cleanText.length) {
    let end = Math.min(start + chunkSize, cleanText.length)

    // Try not to cut a sentence or word in half.
    if (end < cleanText.length) {
      const boundary = cleanText.lastIndexOf(' ', end)

      if (boundary > start + chunkSize * 0.7) {
        end = boundary
      }
    }

    const content = cleanText.slice(start, end).trim()

    if (content) {
      chunks.push({
        index: chunks.length,
        content,
      })
    }

    if (end >= cleanText.length) break

    start = end - overlap
  }

  return chunks
}
