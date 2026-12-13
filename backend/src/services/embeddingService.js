
const OLLAMA_URL = 'http://127.0.0.1:11434'
const EMBEDDING_MODEL = 'nomic-embed-text'

export async function generateEmbedding(text) {
  const response = await fetch(`${OLLAMA_URL}/api/embed`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: EMBEDDING_MODEL,
      input: text,
    }),
  })

  if (!response.ok) {
    throw new Error(`Ollama embedding failed: ${response.status}`)
  }

  const data = await response.json()

  if (!data.embeddings?.[0]) {
    throw new Error('No embedding returned by Ollama.')
  }

  return data.embeddings[0]
}
