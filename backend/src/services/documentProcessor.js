
import { extractDocxText } from './documentExtractor.js'
import { splitTextIntoChunks } from './textChunker.js'
import { storeChunks } from './vectorStore.js'

export async function processDocx(storedName, documentId) {
  const extractedText = await extractDocxText(storedName)

  const chunks = splitTextIntoChunks(extractedText)

  let storageResult = { totalStored: 0 }

  if (chunks.length > 0 && documentId) {
    storageResult = await storeChunks(documentId, chunks)
  }

  return {
    extractedText,
    chunks,
    totalChunks: chunks.length,
    totalStored: storageResult.totalStored,
  }
}
