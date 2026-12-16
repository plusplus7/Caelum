// Private, short-lived overlay. Neither the client nor its payload enters dist.
import {createServer} from 'node:http'
import {randomBytes,randomUUID} from 'node:crypto'
import {writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {pathToFileURL} from 'node:url'
import {check,validate,maxGroup} from '../atlas/schema.js'
import {regular,start,finish,render,commit,verified,mount} from './release.js'
import {aggregateReviewed,airports,carriers,numberedExample} from './import.js'
import * as owner from './owner.js'
import {guard} from './guard.js'

const mime={'index.html':'text/html','atlas.js':'text/javascript','atlas.css':'text/css',
  'locale.js':'text/javascript','routes.json':'application/json','notices.txt':'text/plain','local.js':'text/javascript'}
const lifetime=900000

export async function openOwner(args) {
  const now=Date.now()
  owner.isolated()
  let request
  const generation=start(()=>{
    request=owner.claim(true)
    return request.scope
  })
  let result,id
  try {
    const {values}=parseArgs({args,options:{'all-flown':{type:'boolean'}}})
    result=aggregateReviewed(request,now,values['all-flown'])
    const files=await render(result.data,request.base)
    check(owner.numberPermission(request)===result.permission,'REVIEW')
    id=commit(files,request.base,generation,digest=>owner.seal(generation,result.receipt,digest,true))
  } finally { finish() }
  const {data,permission,slots}=result
  function current() {
    const tree=verified(generation)
    check(tree.owner && tree.id===id && tree.base===request.base,'REVIEW')
    validate(JSON.parse(tree.files['routes.json']),airports,owner.authorize(tree,carriers,generation))
    check(owner.numberPermission(request)===permission,'REVIEW')
  }
  return {...await listen(data,slots,request.base,current,now),generation,id}
}

export function openDemo(base='/') {
  const {data,slots}=numberedExample()
  return listen(data,slots,mount(base))
}

async function listen(data,slots,base,current,launch) {
  const files=await render(data,base,true)
  const secret=current?randomBytes(24).toString('hex'):''
  const deadline=current?launch+lifetime:0
  const originTime=performance.now()
  const remaining=current?deadline-Date.now():0
  // Public instance identity for credential-free liveness checks, never authority.
  const instance=randomUUID()
  const markup='<aside id="local" data-instance="'+instance+'" data-until="'+deadline+'"></aside><script defer src="'+base+'local.js"></script>'
  files['index.html']=Buffer.from(files['index.html'].toString().replace('<main>','<main>'+markup))
  files['local.js']=regular('atlas/local.js')
  let stopped=false,timer,monitor
  const challenges=new Map()
  function revoke() {
    if (stopped) return
    stopped=true
    slots.length=0
    challenges.clear()
    clearInterval(monitor)
    clearTimeout(timer)
    server.close()
    // Allow the triggering denial to flush, then retire outstanding connections.
    setImmediate(()=>server.closeAllConnections())
  }
  function verify() {
    check(!stopped)
    if (!current) return
    try {
      check(Date.now()<deadline && performance.now()-originTime<remaining)
      current()
    } catch (error) {
      revoke()
      throw error
    }
  }
  const server=createServer((req,res)=>{
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
    if (stopped) { res.writeHead(403).end(); return }
    const host='127.0.0.1:'+server.address().port
    const name=req.url===base?'index.html':req.url.startsWith(base)?req.url.slice(base.length):''
    const api=name==='view'
    if (req.headers.host!==host || (api?req.method!=='POST':req.method!=='GET'||!Object.hasOwn(mime,name))) {
      res.writeHead(404).end()
      return
    }
    try {
      verify()
      if (!api) {
        if (name==='index.html') res.setHeader('X-Atlas-Instance',instance)
        res.writeHead(200,{'Content-Type':mime[name]+'; charset=utf-8'}).end(files[name])
        return
      }
      check(req.headers.origin==='http://'+host && req.headers['sec-fetch-site']==='same-origin')
      if (current && req.headers.authorization!=='Bearer '+secret) {
        res.writeHead(req.headers.authorization?401:403).end()
        return
      }
      const confirmation=req.headers['x-confirm']
      let body={}
      if (confirmation) {
        const limit=challenges.get(confirmation)
        check(challenges.delete(confirmation) && Date.now()<limit)
      } else if (req.headers['x-slots']) {
        const keys=JSON.parse(req.headers['x-slots'])
        check(Array.isArray(keys) && keys.length<=65 && new Set(keys).size===keys.length)
        const rows=keys.map(key=>{
          check(Number.isSafeInteger(key) && key>=0)
          const value=slots[Math.floor(key/maxGroup)]?.[key%maxGroup]
          check(value)
          return {key,...value}
        })
        for (const [token,limit] of challenges) if (Date.now()>=limit) challenges.delete(token)
        check(challenges.size<256)
        const challenge=randomUUID()
        challenges.set(challenge,Date.now()+5000)
        body={challenge,rows}
      } else check(req.headers['x-live']==='1')
      verify()
      res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(body))
    } catch { if (!res.destroyed) res.writeHead(403).end() }
  })
  verify()
  await new Promise((resolve,reject)=>{
    server.once('error',reject)
    server.listen(0,'127.0.0.1',resolve)
  })
  if (current) {
    timer=setTimeout(revoke,Math.max(0,deadline-Date.now()))
    monitor=setInterval(()=>{try { verify() } catch { /* permanently stopped */ }},2000)
  }
  const url='http://127.0.0.1:'+server.address().port+base
  return {url,deadline,secret,revoke}
}

async function main() {
  const [command,...args]=process.argv.slice(2)
  guard()
  if (command==='owner') {
    check(process.stdout.isTTY,'REVIEW')
    const session=await openOwner(args)
    try {
      writeFileSync('/dev/tty','Sign-in code / 登录码 '+session.secret+'\n')
      console.log('Owner / 所有者',session.url,'Start / 启动',new Date(session.deadline-lifetime).toISOString(),
        'Expires / 到期',new Date(session.deadline).toISOString())
      console.log('15 min. Enter code locally. Retry only while live. Expired: fresh review required. / 15 分钟。请在本机输入登录码。仅在会话有效时重试，到期请重新审核。')
      console.log('Number-free fallback / 无航班号预览 — SHA-256',session.id)
      console.log('Verify separately / 请另行验证 node bin/cli.js owner-verify --generation '+session.generation)
      console.log('Start separately / 请另行启动 node bin/cli.js owner-preview --generation '+session.generation+' --port 0')
      console.log('Match both digests. Use only the address printed after startup. / 请核对两次摘要，仅使用启动成功后打印的地址。')
      console.log('If unavailable, verify the existing build locally. / 如预览不可用，请在本地验证现有构建。')
    } catch (error) { session.revoke(); throw error }
    return
  }
  const {values}=parseArgs({args,options:command==='prepare'?{mapped:{type:'boolean'},base:{type:'string'}}:{base:{type:'string'}}})
  if (command==='prepare') owner.prepare(values,true)
  else {
    check(command==='demo')
    console.log('Synthetic demo / 模拟演示',(await openDemo(values.base)).url)
  }
}
if (import.meta.url===pathToFileURL(process.argv[1]??'').href) {
  main().catch(()=>{ console.error('REVIEW — check local setup and permissions / 请检查本地设置及权限'); process.exitCode=1 })
}
