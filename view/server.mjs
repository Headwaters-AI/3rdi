// The goal view's server: one page on this machine only, held open by 3rdI (hooks/view.ts).
// 3rdI writes lines of JSON in ({ port, token } first, then { goals } and { chat }); this writes lines out
// ({ url }, { watch }, { say }). It ends when 3rdI does.
import http from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import readline from 'node:readline'

const HERE = import.meta.dirname ?? path.dirname(new URL(import.meta.url).pathname)
// the site's typefaces: fetched from it once, then kept here. Without them the page uses the system's.
const FONTS = path.join(os.homedir(), '.headwaters', 'fonts'), SITE = 'https://headwaters.ai/fonts/'
const FACES = { 'ABCSynt-Regular.otf': 'serif', 'ABCSynt-RegularTurbo.otf': 'serif', 'ABCDiatypeMonoCondensed-Regular.otf': 'mono', 'ABCDiatypeMonoCondensed-Medium.otf': 'mono' }
const asked = {}
const font = name => asked[name] ??= (async () => {
  const file = path.join(FONTS, name)
  try { return fs.readFileSync(file) } catch { /* not here yet */ }
  const r = await fetch(`${SITE}${FACES[name]}/${name}`, { redirect: 'error', signal: AbortSignal.timeout(4000) })
  const b = Buffer.from(await r.arrayBuffer())
  if (!r.ok || b.toString('latin1', 0, 4) !== 'OTTO') throw new Error('not a font')
  try { fs.mkdirSync(FONTS, { recursive: true }); fs.writeFileSync(`${file}.${process.pid}`, b); fs.renameSync(`${file}.${process.pid}`, file) } catch { /* fetched again next time */ }
  return b
})()
const TYPES = { '.webp': 'image/webp', '.png': 'image/png' }
const out = o => process.stdout.write(`${JSON.stringify(o)}\n`)
const now = { goals: [], chat: [] }      // the last of each, so a page opened or reloaded starts whole
const pages = new Set()
const event = k => `event: ${k}\ndata: ${JSON.stringify(now[k])}\n\n`
let token = '', port = 0

const server = http.createServer((q, r) => {
  const own = `http://127.0.0.1:${port}`, base = `/${token}/`
  // only this address, only with the token, and a post only from the page itself
  const end = (code, body = '', head = {}) => { r.writeHead(code, { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', ...head }); r.end(body) }
  if (q.headers.host !== `127.0.0.1:${port}` || !q.url.startsWith(base)) return end(404)
  const at = q.url.slice(base.length).split('?')[0]
  if (q.method === 'POST') {
    if (q.headers.origin !== own || (at !== 'say' && at !== 'watch')) return end(403)
    let body = ''
    q.setEncoding('utf8')
    q.on('data', d => { body += d; if (body.length > 20_000) q.destroy() })
    q.on('end', () => { try { out({ [at]: JSON.parse(body) }); end(204) } catch { end(400) } })
    return
  }
  if (q.method !== 'GET') return end(405)
  if (at === 'events') {
    r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' })
    r.write(`retry: 1500\n\n${event('goals')}${event('chat')}`)
    pages.add(r)
    q.on('close', () => { pages.delete(r); if (!pages.size) out({ watch: null }) })
    return
  }
  if (at === '') {
    const nonce = crypto.randomBytes(16).toString('base64')
    return end(200, fs.readFileSync(path.join(HERE, 'page.html'), 'utf8').replace('<script type="module">', `<script type="module" nonce="${nonce}">`), {
      'content-type': 'text/html; charset=utf-8',
      'content-security-policy': `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'` })
  }
  if (at.startsWith('fonts/')) {
    const name = at.slice(6)
    if (!Object.hasOwn(FACES, name)) return end(404)
    return font(name).then(b => end(200, b, { 'content-type': 'font/otf' }), () => end(404))
  }
  const file = /^[\w-]+\.(webp|png)$/.test(at) ? path.join(HERE, at) : null
  try { end(200, fs.readFileSync(file), { 'content-type': TYPES[path.extname(file)] }) } catch { end(404) }
})

// the same address after a reload, so an open page finds its way back; another when that one is taken
let tries = 0
server.on('error', e => {
  if (e.code !== 'EADDRINUSE') { process.stderr.write(`${e.message}\n`); process.exit(1) }
  if (++tries > 8) port = 0
  setTimeout(() => server.listen(port, '127.0.0.1'), 250)
})
server.on('listening', () => { port = server.address().port; out({ url: `http://127.0.0.1:${port}/${token}/`, port, token }) })
setInterval(() => { for (const p of pages) p.write(': \n\n') }, 25_000)

readline.createInterface({ input: process.stdin }).on('line', l => {
  let m
  try { m = JSON.parse(l) } catch { return }
  if (!token) { token = m.token || crypto.randomBytes(24).toString('hex'); port = m.port || 0; server.listen(port, '127.0.0.1'); return }
  for (const k of ['goals', 'chat']) if (m[k]) { now[k] = m[k]; for (const p of pages) p.write(event(k)) }
}).on('close', () => process.exit(0))
