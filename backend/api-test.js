// Integration test against a RUNNING server + real MongoDB.
// Run with:  npm run dev   (in one terminal)   then   npm run test:api   (in another, Node 18+)
// For tests that need no database at all:  npm test
const BASE = 'http://localhost:5000/api'
let passed = 0
let failed = 0

async function call(method, path, { token, body, form } = {}) {
  const headers = {}
  if (token) headers.Authorization = `Bearer ${token}`
  if (body) headers['Content-Type'] = 'application/json'
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: form || (body ? JSON.stringify(body) : undefined),
  })
  const type = res.headers.get('content-type') || ''
  const data = type.includes('application/json') ? await res.json() : null
  return { status: res.status, data, type }
}

function check(name, condition, info = '') {
  if (condition) {
    passed++
    console.log(`  PASS  ${name}`)
  } else {
    failed++
    console.log(`  FAIL  ${name} ${info}`)
  }
}

const makeForm = (type, name, content = '%PDF-1.4 test file') => {
  const f = new FormData()
  f.append('file', new Blob([content], { type }), name)
  return f
}

async function main() {
  const stamp = Date.now()
  const emailA = `testa_${stamp}@example.com`
  const emailB = `testb_${stamp}@example.com`
  let r

  console.log('\n1. Server and database')
  r = await call('GET', '/health')
  check('health endpoint responds', r.status === 200 && r.data?.status === 'ok')

  console.log('\n2. Authentication')
  r = await call('POST', '/auth/register', { body: { name: 'User A', email: emailA, password: 'password123' } })
  check('register works', r.status === 201 && r.data?.token, JSON.stringify(r.data))
  let tokenA = r.data?.token

  r = await call('POST', '/auth/register', { body: { name: 'User A', email: emailA, password: 'password123' } })
  check('duplicate email is rejected (409)', r.status === 409)

  r = await call('POST', '/auth/register', { body: { name: 'X', email: `s${stamp}@example.com`, password: '123' } })
  check('short password is rejected (400)', r.status === 400)

  r = await call('POST', '/auth/login', { body: { email: emailA, password: 'wrongpass' } })
  check('wrong password is rejected (401)', r.status === 401)

  r = await call('POST', '/auth/login', { body: { email: emailA, password: 'password123', remember: true } })
  check('login works', r.status === 200 && r.data?.token)

  r = await call('GET', '/auth/me', { token: tokenA })
  check('/me returns the user', r.status === 200 && r.data?.user?.email === emailA)
  check('new users get role "user"', r.data?.user?.role === 'user')

  console.log('\n3. Route protection')
  r = await call('GET', '/documents')
  check('documents without token is blocked (401)', r.status === 401)
  r = await call('GET', '/documents', { token: 'garbage.token.here' })
  check('documents with fake token is blocked (401)', r.status === 401)

  console.log('\n4. Upload (Multer)')
  r = await call('POST', '/documents', { token: tokenA, form: makeForm('text/plain', 'notes.txt') })
  check('disallowed file type is rejected (400)', r.status === 400, JSON.stringify(r.data))
  r = await call('POST', '/documents', { token: tokenA })
  check('upload with no file is rejected (400)', r.status === 400)
  r = await call('POST', '/documents', { token: tokenA, form: makeForm('application/pdf', 'fake.pdf', '<script>alert(1)</script>') })
  check('file whose content does not match its type is rejected (400)', r.status === 400, JSON.stringify(r.data))
  r = await call('POST', '/documents', { token: tokenA, form: makeForm('application/pdf', 'contract.pdf') })
  check('PDF upload works', r.status === 201 && r.data?.document?._id, JSON.stringify(r.data))
  const docId = r.data?.document?._id
  check('status starts as Processing', r.data?.document?.status === 'Processing')
  check('server file name is not leaked', r.data?.document?.storedName === undefined)

  console.log('\n5. Documents')
  r = await call('GET', '/documents', { token: tokenA })
  check('list shows the uploaded document', r.status === 200 && r.data?.documents?.length === 1)
  r = await call('GET', '/documents?search=contract', { token: tokenA })
  check('search finds it', r.data?.documents?.length === 1)
  r = await call('GET', '/documents?search=zzzz', { token: tokenA })
  check('search with no match returns nothing', r.data?.documents?.length === 0)
  r = await call('GET', `/documents/${docId}`, { token: tokenA })
  check('get one document', r.status === 200 && r.data?.document?.originalName === 'contract.pdf')
  r = await call('GET', `/documents/${docId}/file`, { token: tokenA })
  check('file download works', r.status === 200 && r.type.includes('pdf'))

  console.log('\n6. Authorization (users cannot see each other\'s data)')
  r = await call('POST', '/auth/register', { body: { name: 'User B', email: emailB, password: 'password123' } })
  const tokenB = r.data?.token
  r = await call('GET', `/documents/${docId}`, { token: tokenB })
  check('user B cannot read user A document (404)', r.status === 404)
  r = await call('GET', `/documents/${docId}/file`, { token: tokenB })
  check('user B cannot download user A file (404)', r.status === 404)
  r = await call('DELETE', `/documents/${docId}`, { token: tokenB })
  check('user B cannot delete user A document (404)', r.status === 404)
  r = await call('GET', '/documents', { token: tokenB })
  check('user B list is empty', r.data?.documents?.length === 0)
  r = await call('GET', '/admin/users', { token: tokenA })
  check('normal user is blocked from admin route (403)', r.status === 403)

  console.log('\n7. Chat')
  r = await call('POST', `/documents/${docId}/ask`, { token: tokenA, body: { question: 'Who are the parties?' } })
  check('ask saves question and answer', r.status === 201 && r.data?.messages?.length === 2)
  r = await call('POST', `/documents/${docId}/ask`, { token: tokenA, body: { question: '   ' } })
  check('empty question is rejected (400)', r.status === 400)
  r = await call('GET', `/documents/${docId}/messages`, { token: tokenA })
  check('messages are stored', r.status === 200 && r.data?.messages?.length === 2)

  console.log('\n8. History')
  r = await call('GET', '/history', { token: tokenA })
  check('history has upload + question entries', r.status === 200 && r.data?.activities?.length === 2)
  r = await call('GET', '/history?type=question', { token: tokenA })
  check('history filter by type works', r.data?.activities?.length === 1)

  console.log('\n9. Settings')
  r = await call('GET', '/settings', { token: tokenA })
  check('get settings', r.status === 200 && r.data?.settings?.citationMode === true)
  r = await call('PUT', '/settings', { token: tokenA, body: { autoSummarize: true } })
  check('update a setting', r.data?.settings?.autoSummarize === true)
  r = await call('GET', '/settings', { token: tokenA })
  check('setting persisted', r.data?.settings?.autoSummarize === true)
  r = await call('PUT', '/settings', { token: tokenA, body: { saveHistory: false } })
  await call('POST', `/documents/${docId}/ask`, { token: tokenA, body: { question: 'Another question' } })
  r = await call('GET', '/history', { token: tokenA })
  check('history stops logging when saveHistory is off', r.data?.activities?.length === 2)

  console.log('\n9b. Profile, password and sessions')
  r = await call('PUT', '/auth/profile', { token: tokenA, body: { name: 'Renamed A' } })
  check('update profile name', r.status === 200 && r.data?.user?.name === 'Renamed A')
  r = await call('PUT', '/auth/password', { token: tokenA, body: { currentPassword: 'wrong-one', newPassword: 'newpassword123' } })
  check('password change with wrong current password is rejected (400, session stays valid)', r.status === 400)
  await new Promise((res) => setTimeout(res, 1100)) // JWT timestamps have 1-second resolution
  r = await call('PUT', '/auth/password', { token: tokenA, body: { currentPassword: 'password123', newPassword: 'newpassword123' } })
  check('password change works', r.status === 200 && r.data?.token)
  const newTokenA = r.data?.token
  r = await call('GET', '/auth/me', { token: tokenA })
  check('old token is invalid after a password change (401)', r.status === 401)
  r = await call('GET', '/auth/me', { token: newTokenA })
  check('new token works', r.status === 200)
  r = await call('POST', '/auth/login', { body: { email: emailA, password: 'newpassword123' } })
  check('login with the new password works', r.status === 200)
  r = await call('POST', '/auth/login', { body: { email: { $ne: null }, password: { $ne: null } } })
  check('operator-injection login attempt is rejected (400)', r.status === 400)
  r = await call('GET', '/history?type[$ne]=x', { token: newTokenA })
  check('operator-injection in query string is rejected (400)', r.status === 400)

  console.log('\n9c. Dashboard stats and chat reset')
  r = await call('GET', '/stats', { token: newTokenA })
  check('stats returns counts', r.status === 200 && r.data?.stats?.documents === 1 && r.data?.series?.documents?.length === 8, JSON.stringify(r.data?.stats))
  r = await call('DELETE', `/documents/${docId}/messages`, { token: newTokenA })
  check('clear chat', r.status === 200)
  r = await call('GET', `/documents/${docId}/messages`, { token: newTokenA })
  check('chat is empty after clearing', r.data?.messages?.length === 0)
  tokenA = newTokenA

  console.log('\n10. Cleanup paths')
  r = await call('DELETE', '/history', { token: tokenA })
  check('clear history', r.status === 200)
  r = await call('GET', '/history', { token: tokenA })
  check('history is empty after clearing', r.data?.activities?.length === 0)
  r = await call('DELETE', `/documents/${docId}`, { token: tokenA })
  check('delete document', r.status === 200)
  r = await call('GET', `/documents/${docId}`, { token: tokenA })
  check('deleted document returns 404', r.status === 404)
  r = await call('GET', '/documents/not-a-valid-id', { token: tokenA })
  check('invalid id returns 400', r.status === 400)
  r = await call('GET', '/nothing-here')
  check('unknown route returns 404', r.status === 404)

  console.log(`\nResult: ${passed} passed, ${failed} failed\n`)
  process.exit(failed ? 1 : 0)
}

main().catch((err) => {
  console.error('\nCould not reach the server. Is `npm run dev` running?\n', err.message)
  process.exit(1)
})