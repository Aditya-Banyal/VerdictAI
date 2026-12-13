
import { generateEmbedding } from './embeddingService.js'

const OLLAMA_URL = 'http://127.0.0.1:11434'

// Temporary in-memory vector storage.
// Data will disappear when the backend restarts.
const vectors = new Map()

export async function storeChunks(documentId, chunks) {
  const documentVectors = []

  for (const chunk of chunks) {
    const embedding = await generateEmbedding(chunk.content)

    documentVectors.push({
      index: chunk.index,
      content: chunk.content,
      embedding,
    })
  }

  vectors.set(String(documentId), documentVectors)

  return {
    documentId: String(documentId),
    totalStored: documentVectors.length,
  }
}

export async function searchChunks(documentId, question, limit = 3) {
  const documentVectors = vectors.get(String(documentId)) || []

  if (documentVectors.length === 0) {
    return []
  }

  const queryEmbedding = await generateEmbedding(question)

  const cosineSimilarity = (a, b) => {
    let dot = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < a.length; i++) {
      dot += a[i] * b[i]
      normA += a[i] * a[i]
      normB += b[i] * b[i]
    }

    return dot / (Math.sqrt(normA) * Math.sqrt(normB))
  }

  return documentVectors
    .map((chunk) => ({
      ...chunk,
      score: cosineSimilarity(queryEmbedding, chunk.embedding),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ index, content, score }) => ({ index, content, score }))
}
