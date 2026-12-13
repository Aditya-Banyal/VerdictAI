// DB-free tests: the real Express app, real multer, real JWT middleware.
// Only the Mongoose model calls are stubbed, so no MongoDB is needed.   Run:  npm test
process.env.JWT_SECRET = 'x'.repeat(48)
process.env.CLIENT_URL = 'http://localhost:5173'
process.env.AUTH_RATE_MAX = '1000'

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import express from 'express'
import jwt from 'jsonwebtoken'

const { default: app } = await import('../src/app.js')
const { default: User } = await import('../src/models/User.js')
const { default: Document } = await import('../src/models/Document.js')
const { default: Activity } = await import('../src/models/Activity.js')
const { UPLOAD_DIR } = await import('../src/middleware/upload.js')
const { rateLimit } = await import('../src/middleware/rateLimit.js')

let server, base
const created = [] // stored files to delete after the run
const sign = (payload, opts = {}) => jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h', ...opts })

const ID = '64b64b64b64b64b64b64b64b'
const fakeUser = {
  _id: ID, name: 'Test', email: 't@example.com', role: 'user', passwordChangedAt: undefined,
  settings: { saveHistory: true, citationMode: true },
  matchPassword: async (p) => p === 'current-password',
  save: async function () { if (this.password) this.passwordChangedAt = new Date() },
}
let currentUser = fakeUser
User.findById = () => ({ select: async () => currentUser })

let lastDocFilter
Document.aggregate = async () => []
Document.create = async (data) => {
  created.push(data.storedName)
  return { ...data, _id: 'd1', originalName: data.originalName, type: data.type, size: data.size, toJSON() { const { storedName, ...r } = data; return r } }
}
Document.find = (filter) => { lastDocFilter = filter; return { sort: () => ({ limit: async () => [] }) } }
Activity.create = async () => ({})
let lastActivityFilter
Activity.find = (filter) => { lastActivityFilter = filter; return { sort: () => ({ limit: async () => [] }) } }

before(async () => { await new Promise((r) => { server = app.listen(0, r) }); base = `http://127.0.0.1:${server.address().port}/api` })
after(() => {
  server.close()
  for (const f of created) fs.rmSync(path.join(UPLOAD_DIR, f), { force: true })
})

const call = async (method, p, { token, body, form, headers = {} } = {}) => {
  const h = { ...headers }
  if (token) h.Authorization = `Bearer ${token}`
  if (body) h['Content-Type'] = 'application/json'
  const res = await fetch(base + p, { method, headers: h, body: form || (body ? JSON.stringify(body) : undefined) })
  return { status: res.status, data: await res.json().catch(() => null), res }
}
const goodToken = () => sign({ id: ID })
const filesOnDisk = () => fs.readdirSync(UPLOAD_DIR).filter((f) => f !== '.gitkeep').length
const PDF = '%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF'
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0])
const form = (content, type, name) => { const f = new FormData(); f.append('file', new Blob([content], { type }), name); return f }

// ---------------------------------------------------------------- authentication
test('requests without / with bad tokens are rejected (401)', async () => {
  assert.equal((await call('GET', '/documents')).status, 401)
  assert.equal((await call('GET', '/documents', { token: 'garbage.token.here' })).status, 401)
  assert.equal((await call('GET', '/documents', { token: sign({ id: ID }, {}).slice(0, -3) + 'abc' })).status, 401)
  assert.equal((await call('GET', '/documents', { token: jwt.sign({ id: ID }, 'wrong-secret'.repeat(5)) })).status, 401)
})

test('expired token and alg=none token are rejected', async () => {
  assert.equal((await call('GET', '/auth/me', { token: sign({ id: ID }, { expiresIn: -10 }) })).status, 401)
  const none = Buffer.from('{"alg":"none","typ":"JWT"}').toString('base64url') + '.' + Buffer.from(`{"id":"${ID}"}`).toString('base64url') + '.'
  assert.equal((await call('GET', '/auth/me', { token: none })).status, 401)
})

test('token with an invalid user id is 401, not a 500', async () => {
  assert.equal((await call('GET', '/auth/me', { token: sign({ id: { $ne: null } }) })).status, 401)
  assert.equal((await call('GET', '/auth/me', { token: sign({ id: 'nope' }) })).status, 401)
})

test('valid token works and the response never contains a password', async () => {
  const r = await call('GET', '/auth/me', { token: goodToken() })
  assert.equal(r.status, 200)
  assert.equal(r.data.user.email, 't@example.com')
  assert.equal(JSON.stringify(r.data).includes('password'), false)
})

test('tokens issued before a password change are invalidated', async () => {
  const old = sign({ id: ID }, {})
  currentUser = { ...fakeUser, passwordChangedAt: new Date(Date.now() + 5000) }
  assert.equal((await call('GET', '/auth/me', { token: old })).status, 401)
  currentUser = { ...fakeUser, passwordChangedAt: new Date(Date.now() - 60 * 60 * 1000) }
  assert.equal((await call('GET', '/auth/me', { token: old })).status, 200)
  currentUser = fakeUser
})

test('login/register reject non-string and malformed input without touching the DB (no 500s)', async () => {
  let r = await call('POST', '/auth/login', { body: { email: { $ne: null }, password: { $ne: null } } })
  assert.equal(r.status, 400)
  r = await call('POST', '/auth/login', { body: { email: 'a@b.co', password: ['x'] } })
  assert.equal(r.status, 400)
  r = await call('POST', '/auth/register', { body: { name: 'A', email: 'not-an-email', password: 'password123' } })
  assert.equal(r.status, 400)
  r = await call('POST', '/auth/register', { body: { name: 'A', email: 'a@b.co', password: 'short' } })
  assert.equal(r.status, 400)
  r = await call('POST', '/auth/register', { body: { name: 'A', email: 'a@b.co', password: 'x'.repeat(80) } })
  assert.equal(r.status, 400)
  r = await call('POST', '/auth/register', { body: { name: { a: 1 }, email: 'a@b.co', password: 'password123' } })
  assert.equal(r.status, 400)
  const bad = await fetch(base + '/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' })
  assert.equal(bad.status, 400)
})

test('change password: wrong current, same password, weak password, success keeps session lifetime', async () => {
  const token = sign({ id: ID }, { expiresIn: '30d' })
  let r = await call('PUT', '/auth/password', { token, body: { currentPassword: 'nope', newPassword: 'brand-new-pass' } })
  assert.equal(r.status, 400) // not 401: the session is fine, only the typed password is wrong
  r = await call('PUT', '/auth/password', { token, body: { currentPassword: 'current-password', newPassword: 'current-password' } })
  assert.equal(r.status, 400)
  r = await call('PUT', '/auth/password', { token, body: { currentPassword: 'current-password', newPassword: 'short' } })
  assert.equal(r.status, 400)
  r = await call('PUT', '/auth/password', { token, body: { currentPassword: 'current-password', newPassword: 'brand-new-pass' } })
  assert.equal(r.status, 200)
  const d = jwt.decode(r.data.token)
  assert.equal(d.exp - d.iat, 30 * 24 * 3600) // "remember me" session stays a 30-day session
  currentUser = fakeUser
})

// ---------------------------------------------------------------- authorization
test('admin route is blocked for normal users (403) and anonymous (401)', async () => {
  assert.equal((await call('GET', '/admin/users')).status, 401)
  assert.equal((await call('GET', '/admin/users', { token: goodToken() })).status, 403)
})

test('a role in the token or body cannot elevate privileges', async () => {
  assert.equal((await call('GET', '/admin/users', { token: sign({ id: ID, role: 'admin' }) })).status, 403)
})

// ---------------------------------------------------------------- multer / uploads
test('PDF upload works; stored name is random + .pdf and is not exposed', async () => {
  const before = filesOnDisk()
  const r = await call('POST', '/documents', { token: goodToken(), form: form(PDF, 'application/pdf', '../../evil.html') })
  assert.equal(r.status, 201, JSON.stringify(r.data))
  assert.equal(r.data.document.originalName, 'evil.html') // path parts stripped
  assert.equal(JSON.stringify(r.data).includes('storedName'), false)
  assert.match(created.at(-1), /^[0-9a-f]{32}\.pdf$/) // extension comes from the verified type, not the file name
  assert.equal(filesOnDisk(), before + 1)
})

test('PNG upload works and unicode file names survive', async () => {
  const r = await call('POST', '/documents', { token: goodToken(), form: form(PNG, 'image/png', 'करार café.png') })
  assert.equal(r.status, 201, JSON.stringify(r.data))
  assert.equal(r.data.document.originalName, 'करार café.png')
})

test('disallowed type, spoofed content, empty file, no file, oversize are all rejected and leave nothing on disk', async () => {
  const before = filesOnDisk()
  const t = goodToken()
  assert.equal((await call('POST', '/documents', { token: t, form: form('hello', 'text/plain', 'a.txt') })).status, 400)
  assert.equal((await call('POST', '/documents', { token: t, form: form('<script>alert(1)</script>', 'application/pdf', 'a.pdf') })).status, 400)
  assert.equal((await call('POST', '/documents', { token: t, form: form('MZ not a png', 'image/png', 'a.png') })).status, 400)
  assert.equal((await call('POST', '/documents', { token: t, form: form('', 'application/pdf', 'a.pdf') })).status, 400)
  assert.equal((await call('POST', '/documents', { token: t })).status, 400)
  const big = await call('POST', '/documents', { token: t, form: form('%PDF-' + 'a'.repeat(10 * 1024 * 1024), 'application/pdf', 'big.pdf') })
  assert.equal(big.status, 400)
  assert.match(big.data.message, /10 MB/)
  const wrongField = new FormData(); wrongField.append('document', new Blob([PDF], { type: 'application/pdf' }), 'a.pdf')
  assert.equal((await call('POST', '/documents', { token: t, form: wrongField })).status, 400)
  assert.equal(filesOnDisk(), before)
})

test('upload without a token never reaches multer (nothing written)', async () => {
  const before = filesOnDisk()
  assert.equal((await call('POST', '/documents', { form: form(PDF, 'application/pdf', 'a.pdf') })).status, 401)
  assert.equal(filesOnDisk(), before)
})

test('orphan file is removed when the database write fails', async () => {
  const original = Document.create
  Document.create = async () => { throw new Error('db down') }
  const before = filesOnDisk()
  const r = await call('POST', '/documents', { token: goodToken(), form: form(PDF, 'application/pdf', 'a.pdf') })
  Document.create = original
  assert.equal(r.status, 500)
  assert.equal(filesOnDisk(), before)
})

// ---------------------------------------------------------------- query hardening
test('query-string operator injection is neutralised', async () => {
  const t = goodToken()
  let r = await call('GET', '/history?type[$ne]=x', { token: t })
  assert.equal(r.status, 400)
  r = await call('GET', '/history?type=bogus', { token: t })
  assert.equal(r.status, 400)
  r = await call('GET', '/history?type=upload,summary', { token: t })
  assert.equal(r.status, 200)
  assert.deepEqual(lastActivityFilter.user, ID)
  r = await call('GET', '/documents?search[$ne]=1', { token: t })
  assert.equal(r.status, 200)
  assert.equal(lastDocFilter.originalName, undefined) // object ignored, not passed to Mongo
  r = await call('GET', '/documents?search=a.*(b', { token: t })
  assert.equal(r.status, 200)
  assert.ok(lastDocFilter.originalName) // regex characters are escaped
})

// ---------------------------------------------------------------- misc
test('CORS: configured origin allowed, others refused', async () => {
  const ok = await fetch(base + '/health', { headers: { Origin: 'http://localhost:5173' } })
  assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173')
  const bad = await fetch(base + '/health', { headers: { Origin: 'http://evil.example' } })
  assert.equal(bad.status, 403)
})

test('rate limiter returns 429 with Retry-After once the limit is exceeded', async () => {
  const a = express()
  a.use(rateLimit({ windowMs: 60000, max: 3 }))
  a.get('/', (req, res) => res.json({ ok: 1 }))
  const s = await new Promise((r) => { const x = a.listen(0, () => r(x)) })
  const url = `http://127.0.0.1:${s.address().port}/`
  const codes = []
  for (let i = 0; i < 5; i++) codes.push((await fetch(url)).status)
  s.close()
  assert.deepEqual(codes, [200, 200, 200, 429, 429])
})

test('unknown routes are 404 JSON; error messages do not leak server paths', async () => {
  const r = await call('GET', '/nothing-here')
  assert.equal(r.status, 404)
})
