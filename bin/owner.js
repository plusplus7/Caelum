// Trusted local workspace only. No owner files are imported into the browser.
import fs from 'node:fs'
import path from 'node:path'
import { createHash, randomUUID } from 'node:crypto'
import { regular, mount } from './release.js'
import { check } from '../atlas/schema.js'
import { reviewedCatalog } from './review.js'

const pending='.caelum/owner-request.json'
const claims=new WeakSet()
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const json=bytes=>JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
const write=(file,value)=>fs.writeFileSync(file,JSON.stringify(value),{flag:'wx',mode:0o600,flush:true})
const fields=(o,keys)=>check(o && Object.getPrototypeOf(o)===Object.prototype &&
  JSON.stringify(Object.keys(o).sort())===JSON.stringify(keys),'REVIEW')

export function isolated() {
  for(let dir=process.cwd();;dir=path.dirname(dir)) {
    check(!fs.existsSync(path.join(dir,'.git')),'STORAGE')
    if (dir===path.dirname(dir)) break
  }
  for (const dir of ['.','.private']) {
    const s=fs.lstatSync(dir)
    check(s.isDirectory() && !(s.mode & 0o077) && s.uid===process.getuid(),'STORAGE')
  }
}

function sources(mapped,base) {
  const input=regular('.private/input.csv')
  const plan=regular('.private/review.json')
  const map=mapped?regular('.private/import.mapping.json'):null
  const commitment=sha(JSON.stringify([process.cwd(),base,sha(input),sha(plan),map && sha(map)]))
  return {input,plan,map,commitment}
}

export function prepare({mapped=false,base='/'},numbers=false) {
  isolated()
  mount(base)
  const {commitment}=sources(mapped,base)
  if (!fs.existsSync('.caelum')) fs.mkdirSync('.caelum',{mode:0o700})
  const vault=fs.lstatSync('.caelum')
  check(vault.isDirectory() && !(vault.mode & 0o077),'STORAGE')
  const request={scope:randomUUID(),mapped,base,commitment}
  if (numbers) request.purpose='numbers'
  check(!fs.existsSync(pending),'REVIEW')
  write('.caelum/reserved-'+request.scope,sha(JSON.stringify(request)))
  write(pending,request)
}

// Consume even a refused attempt. A copied request cannot reuse a spent scope.
export function claim(numbers=false) {
  const request=json(regular(pending))
  fs.unlinkSync(pending)
  const {scope,mapped,base,commitment}=request
  check(typeof scope==='string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(scope),'REVIEW')
  check(json(regular('.caelum/reserved-'+scope))===sha(JSON.stringify(request)),'REVIEW')
  write('.caelum/spent-'+scope,true)
  fields(request,['base','commitment','mapped',...(numbers?['purpose']:[]),'scope'])
  if (numbers) check(request.purpose==='numbers','REVIEW')
  check(typeof mapped==='boolean' && sources(mapped,mount(base)).commitment===commitment,'REVIEW')
  claims.add(request)
  return Object.freeze(request)
}

function grant() {
  const bytes=regular('.private/grant.json')
  const approval=json(bytes)
  fields(approval,['pairs','scope'])
  return {approval,hash:sha(bytes)}
}

// Optional explicit local format. Keep the original values intact for repeat evidence.
function localTimes(raw) {
  const r={...raw}
  for(const field of ['departure_time','arrival_time']) {
    if (['--','—'].includes(r[field])) r[field]=''
    if (/^\d:\d\d$/.test(r[field])) r[field]='0'+r[field]
  }
  return r
}

function offline(aliases,ports,pinned,catalog) {
  const lookup=new Map()
  for(const [name,code] of aliases) {
    check(typeof name==='string' && name && typeof code==='string' && Object.hasOwn(ports,code) &&
      !lookup.has(name) && (!Object.hasOwn(ports,name.toUpperCase()) || name.toUpperCase()===code),'AIRPORT')
    lookup.set(name,code)
  }
  return raw=>{
    const r=localTimes(raw)
    for(const field of ['departure_airport','arrival_airport']) r[field]=lookup.get(r[field])??r[field]
    if (r.distance_km) {
      check(/^\d+(?:\.\d+)?公里$/.test(r.distance_km),'DISTANCE')
      r.distance_km=r.distance_km.slice(0,-2)
    }
    // Display restrictions say nothing about whether a source name is missing.
    // Only this format's empty field and explicit placeholders permit fallback.
    const supplied=r.airline??''
    const explicit=supplied.toUpperCase()
    if (Object.hasOwn(catalog,explicit)) r.airline=explicit
    else if (!Object.values(catalog).includes(supplied)) {
      check(['','--','—'].includes(supplied),'CARRIER')
      const code=/^([A-Z0-9]{2})\s*\d{1,4}[A-Z]?$/.exec(r.flight_number?.toUpperCase())?.[1]
      check(code && Object.hasOwn(pinned,code),'CARRIER')
      r.airline=code
    }
    return r
  }
}

// Number permission is independent of the ordinary carrier receipt.
export function numberPermission(request) {
  isolated()
  const {mapped,base,commitment,scope,purpose}=request
  check(purpose==='numbers' && sources(mapped,base).commitment===commitment,'REVIEW')
  const bytes=regular('.private/numbers.json')
  const approval=json(bytes)
  fields(approval,['allow','commitment','purpose','scope'])
  check(approval.scope===scope && approval.purpose===purpose &&
    approval.commitment===commitment && approval.allow===true,'REVIEW')
  return sha(bytes)
}

export function readReview(request,ports,pinned) {
  check(claims.delete(request),'REVIEW')
  const {mapped,base,scope,commitment}=request
  check(regular('.caelum/attempt').toString()===scope,'REVIEW')
  const current=sources(mapped,base)
  check(current.commitment===commitment,'REVIEW')
  const plan=json(current.plan)
  const spec=mapped?json(current.map):undefined
  const legacy=Object.hasOwn(plan,'airportAliases')
  fields(plan,legacy?['airportAliases','pairs','repeats']:['pairs','repeats'])
  check(Array.isArray(plan.repeats) && Array.isArray(plan.pairs),'REVIEW')
  if (legacy) check(Array.isArray(plan.airportAliases) && spec?.unit==='km' && !spec.carriers,'REVIEW')
  const {approval,hash}=grant()
  const catalog=reviewedCatalog(pinned,approval,scope,plan.pairs)
  const normalize=legacy?offline(plan.airportAliases,ports,pinned,catalog):null
  return {input:current.input,spec,review:{catalog,repeats:plan.repeats,normalize,merge:legacy?localTimes:undefined},
    receipt:{hash,pairs:plan.pairs}}
}

export function seal(scope,{hash,pairs},id,numbered=false) {
  check(grant().hash===hash,'REVIEW')
  write('.caelum/owner-'+scope,{hash,pairs,id,root:sha(process.cwd()),...(numbered?{numbered:true}:{})})
}

export function authorize(snapshot,pinned,expected) {
  isolated()
  const {generation,id}=snapshot
  const receipt=json(regular('.caelum/owner-'+generation))
  if (receipt.numbered) check(expected===generation,'REVIEW')
  const {approval,hash}=grant()
  check(receipt.id===id && receipt.hash===hash && receipt.root===sha(process.cwd()),'REVIEW')
  return reviewedCatalog(pinned,approval,generation,receipt.pairs)
}

// Offline export receives an independent historical receipt, never a live grant.
export function historicalReview(plan,spec,pairs,ports,pinned) {
  const legacy=Object.hasOwn(plan,'airportAliases')
  fields(plan,legacy?['airportAliases','pairs','repeats']:['pairs','repeats'])
  check(Array.isArray(plan.repeats) && Array.isArray(plan.pairs),'REVIEW')
  if (legacy) check(Array.isArray(plan.airportAliases) && spec?.unit==='km' && !spec.carriers,'REVIEW')
  const catalog=reviewedCatalog(pinned,{scope:'historical',pairs},'historical',plan.pairs)
  return {catalog,repeats:plan.repeats,normalize:legacy?offline(plan.airportAliases,ports,pinned,catalog):null,
    merge:legacy?localTimes:undefined}
}
