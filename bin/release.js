import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import { check, validate } from '../atlas/schema.js'

const vault = '.caelum'
const current = vault+'/current.json'
// Separate directory entries let either revocation survive a permission failure
// in the other directory. This private ticket never belongs in dist.
const ticket = '.caelum-preview'
const ticketFor = generation => 'Caelum preview v1 '+generation
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const stat = name => fs.lstatSync(name,{throwIfNoEntry:false})
const types = {
  'index.html':'text/html', 'atlas.js':'text/javascript', 'locale.js':'text/javascript', 'atlas.css':'text/css',
  'routes.json':'application/json','notices.txt':'text/plain'
}
const names = Object.keys(types).sort()

export function regular(file) {
  const info = stat(file)
  check(info?.isFile() && info.nlink === 1 && fs.realpathSync(file) === path.resolve(file),'FILE')
  return fs.readFileSync(file)
}

function privateDirectory() {
  if (!stat(vault)) fs.mkdirSync(vault,{mode:0o700})
  check(stat(vault).isDirectory() && !(stat(vault).mode & 0o077),'STORAGE')
}

// The preallocated record can be changed without creating, renaming or
// unlinking any directory entry. It is unique even for identical asset bytes.
function permitPath(generation) {
  check(typeof generation === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(generation),'INTEGRITY')
  return vault+'/permit-'+generation
}
const permitFor = generation => Buffer.from('1 '+generation)

function invalidatePermit() {
  if (!stat(current)) return
  const {generation}=JSON.parse(regular(current))
  const file=permitPath(generation)
  if (!stat(file)) return
  const active=permitFor(generation)
  // Never follow a link or modify unrecognized content. Check the opened
  // descriptor as well so the write is bound to the bytes we inspected.
  check(regular(file).equals(active),'INTEGRITY')
  const fd=fs.openSync(file,fs.constants.O_RDWR | fs.constants.O_NOFOLLOW)
  try {
    const info=fs.fstatSync(fd)
    check(info.isFile() && info.nlink===1 && fs.readFileSync(fd).equals(active),'INTEGRITY')
    check(fs.writeSync(fd,Buffer.from('0'),0,1,0)===1,'STORAGE')
    fs.fsyncSync(fd)
  } finally { fs.closeSync(fd) }
}

export function start(reserve=randomUUID) {
  // A missing, invalid or read-only permit must never prevent the two
  // independent directory revocations. A failed directory update aborts build.
  try { invalidatePermit() } catch { /* Continue to revoke ticket and manifest. */ }
  let ticketFailed=false
  try {
    if (stat(ticket)) {
      check(/^Caelum preview v1 [a-f0-9-]{36}$/.test(regular(ticket).toString()),'STORAGE')
      fs.unlinkSync(ticket)
    }
  } catch { ticketFailed=true }
  try {
    privateDirectory()
    if (stat(current)) {
      check(stat(current).isFile(),'STORAGE')
      fs.renameSync(current,vault+'/revoked-'+randomUUID()+'.json')
    }
  } catch { throw new Error('STORAGE') }
  check(!ticketFailed,'STORAGE')
  const generation = reserve()
  check(!stat(permitPath(generation)),'STORAGE')
  fs.writeFileSync(vault+'/attempt',generation,{mode:0o600,flag:'wx'})
  try {
    if (stat('dist')) {
      check(stat('dist').isDirectory(),'STORAGE')
      const backup = fs.mkdtempSync(vault+'/saved-')
      fs.renameSync('dist',backup+'/tree')
    }
    return generation
  } catch (error) {
    finish()
    throw error
  }
}

export function finish() {
  fs.unlinkSync(vault+'/attempt')
}

export function mount(base) {
  check(typeof base === 'string' && /^\/(?:[A-Za-z0-9_-]+\/)*$/.test(base),'BASE')
  return base
}

function inventory(files) {
  check(JSON.stringify(Object.keys(files).sort()) === JSON.stringify(names),'INVENTORY')
  return Object.fromEntries(names.map(name=>[name,digest(files[name])]))
}

export async function render(data,base,local=false,offline=false) {
  mount(base)
  const {airports,catalogFor}=await import('./import.js')
  validate(data,airports,catalogFor(data))
  const source=regular('reference/places.json')
  check(digest(source)==='44f702fdb82941db2d1f7da397e9983ec6ef73716b5625dd0fa144c6dca5ba06','REFERENCE')
  const catalog=JSON.parse(source)
  const places=Object.fromEntries(Object.keys(data.airports).filter(code=>catalog[code]).map(code=>[code,catalog[code]]))
  const { build } = await import('esbuild')
  const bundle = await build({
    absWorkingDir:process.cwd(), entryPoints:['atlas/main.js'], write:false, bundle:true, minify:true,
    sourcemap:false, platform:'browser', logLevel:'silent', legalComments:'none',
    target:'es2022', tsconfigRaw:{}, define:{
      'process.env.NODE_ENV':'"production"',
      __OFFLINE__:String(offline), __LOCAL__:String(local), __PLACES__:JSON.stringify(places), __PORTS__:JSON.stringify(data.airports), __CARRIERS__:JSON.stringify(data.carriers)
    }
  })
  check(bundle.outputFiles.length === 1,'BUNDLE')
  return {
    'atlas.js':Buffer.from(bundle.outputFiles[0].contents),
    'atlas.css':regular('atlas/style.css'),
    'locale.js':regular('atlas/locale.js'),
    'index.html':Buffer.from(regular('atlas/index.html').toString().replaceAll('__BASE__',base)),
    'routes.json':Buffer.from(JSON.stringify(data)),
    'notices.txt':Buffer.concat([regular('LICENSE'),regular('NOTICES.md')])
  }
}

function readTree(root,hashes) {
  check(stat(root)?.isDirectory(),'INVENTORY')
  check(JSON.stringify(fs.readdirSync(root).sort()) === JSON.stringify(names),'INVENTORY')
  const files = Object.fromEntries(names.map(name=>[name,regular(root+'/'+name)]))
  check(JSON.stringify(inventory(files)) === JSON.stringify(hashes),'INTEGRITY')
  return files
}

export function commit(files,base,generation,seal) {
  const hashes = inventory(files)
  const staging = fs.mkdtempSync(vault+'/building-')
  for (const name of names) fs.writeFileSync(staging+'/'+name,files[name],{flag:'wx'})
  readTree(staging,hashes)
  check(!stat('dist') && regular(vault+'/attempt').toString() === generation,'STORAGE')
  const manifest = {generation,base,hashes}
  if (seal) {
    seal(digest(JSON.stringify(hashes)))
    manifest.owner=true
  }
  fs.renameSync(staging,'dist')
  fs.writeFileSync(current,JSON.stringify(manifest),{flag:'wx',mode:0o600})
  fs.writeFileSync(ticket,ticketFor(generation),{flag:'wx',mode:0o600})
  fs.writeFileSync(permitPath(generation),permitFor(generation),{flag:'wx',mode:0o600,flush:true})
  return digest(JSON.stringify(hashes))
}

export function verified(generation) {
  privateDirectory()
  check(!stat(vault+'/attempt'),'INTEGRITY')
  const token = regular(current)
  const m = JSON.parse(token)
  const authorized = () => regular(ticket).toString() === ticketFor(m.generation) &&
    regular(permitPath(m.generation)).equals(permitFor(m.generation))
  check(authorized() && (!generation || generation === m.generation),'INTEGRITY')
  const files = readTree('dist',m.hashes)
  validate(JSON.parse(files['routes.json']))
  check(!stat(vault+'/attempt') && regular(current).equals(token) && authorized(),'INTEGRITY')
  const owner=!!stat(vault+'/owner-'+m.generation)
  check(owner===(m.owner===true),'INTEGRITY')
  return {generation:m.generation,base:mount(m.base),files,id:digest(JSON.stringify(m.hashes)),owner}
}

export function serve(snapshot,port,authorize) {
  const {generation,base} = snapshot
  const server = createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    res.setHeader('Referrer-Policy','no-referrer')
    const name = req.url === base ? 'index.html' : names.find(n=>req.url === base+n)
    if (!name || req.method !== 'GET' || req.headers.host !== '127.0.0.1:'+server.address().port) {
      res.writeHead(404).end()
      return
    }
    try {
      const currentTree = generation ? verified(generation) : snapshot
      check(currentTree.id===snapshot.id,'INTEGRITY')
      check(currentTree.owner===snapshot.owner,'INTEGRITY')
      if (currentTree.owner) authorize(currentTree)
      const {files}=currentTree
      res.writeHead(200,{'Content-Type':types[name]+'; charset=utf-8'}).end(files[name])
    } catch { res.writeHead(503).end() }
  })
  server.on('error',()=>{console.error('PREVIEW — check the local port'); process.exitCode=1})
  server.listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+base))
}
