
const OLLAMA_URL = 'http://127.0.0.1:11434'
const MODEL = 'qwen3:4b'

export async function generateAnswer(question, context) {
  const response = await fetch(`${OLLAMA_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: MODEL,
      stream: false,
      messages: [
        {
          role: 'system',
          content: `You are VerdictAI, an assistant that helps users understand legal documents.

Follow these rules strictly:
1. Answer using only the supplied document excerpts.
2. Never invent facts, clauses, dates, laws, legal sections, or case citations.
3. If the excerpts do not contain enough information, clearly say so.
4. Distinguish what the document explicitly states from your interpretation.
5. Explain legal language in clear, simple English.
6. Mention relevant excerpt numbers when supporting your answer.
7. Do not claim to be a lawyer or provide definitive legal advice.
8. Be accurate, neutral, and concise.`,
        },
        {
          role: 'user',
          content: `DOCUMENT EXCERPTS:

${context}

QUESTION:
${question}

Answer based only on the excerpts above.`,
        },
      ],
    }),
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Ollama error: ${errorText}`)
  }

  const data = await response.json()
  const answer = data.message?.content?.trim()

  if (!answer) {
    throw new Error('Ollama returned an empty answer.')
  }

  return answer
}
