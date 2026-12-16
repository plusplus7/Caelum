import { readReview, numberPermission, historicalReview } from './owner.js'
import { distinct,resolveFamilies } from './review.js'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { geoDistance } from 'd3-geo'
import { check, validate, maxGroup, maxFlights } from '../atlas/schema.js'

function reference(file, digest) {
  const bytes = readFileSync(new URL('../reference/' + file + '.json', import.meta.url))
  check(createHash('sha256').update(bytes).digest('hex') === digest, 'REFERENCE')
  return JSON.parse(bytes)
}
export const airports = reference('airports', '5ca60ea4cebe45a7a781234324accabf2604f23e20bbfdf429861faa35506522')
export const carriers = reference('carriers', '14d95a71ac7e4eae7e1097b5727efb9a52cf65f410d59f75e096db43d5e0b5bb')
const fields = ['departure_date','departure_airport','arrival_airport','status','departure_time','arrival_date','arrival_time','airline','flight_number','distance_km']
const statuses = ['flown','booked','cancelled','unknown','scheduled','no_show','refunded']
const statusHeader = /status|flown|cancel|ticket.state|travel.state|状态|已飞|取消|乘机情况/i
const statusValue = /^(flown|cancelled|canceled|booked|refunded|unknown|scheduled|no.show|已飞|已使用|取消|未使用|退票)$/i
const datePattern = /^\d{4}-\d\d-\d\d$/
const numeric = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/
const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/
const own = (x,k) => Object.hasOwn(x,k)
const object = x => x && Object.getPrototypeOf(x) === Object.prototype

// Reject dangling quotes, stray delimiters and embedded control characters.
export function parse(bytes,{preserve=false}={}) {
  const text = new TextDecoder('utf-8', {fatal:true}).decode(bytes)
  check(text && !/[\0-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text), 'CSV')
  const rows = []
  let row = [], value = '', quoted = false, closed = false
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i]
    if (quoted) {
      check(ch !== undefined, 'CSV')
      if (ch !== '"') value += ch
      else if (text[i+1] === '"') { value += '"'; i++ }
      else { quoted = false; closed = true }
    } else if (ch === ',' || ch === '\n' || ch === '\r' || ch === undefined) {
      if (ch === undefined && !row.length && !value && !closed) break
      row.push(preserve && rows.length ? value : value.trim())
      value = ''
      closed = false
      if (ch !== ',') {
        if (ch === '\r' && text[i+1] === '\n') i++
        check(!rows.length || rows[0].length === row.length, 'CSV')
        rows.push(row)
        row = []
      }
    } else if (ch === '"' && !value && !closed) quoted = true
    else {
      check(ch !== '"' && !closed, 'CSV')
      value += ch
    }
  }
  const headers = rows.shift()
  check(headers?.every(Boolean) && new Set(headers.map(h=>h.toLowerCase())).size === headers.length, 'HEADERS')
  // Evidence follows CSV unquoting, before any whitespace normalization.
  if (preserve) return {headers,rows:rows.map(row=>row.map(v=>v.trim())),evidence:rows}
  return {headers, rows}
}

export function profile(bytes) {
  const {headers,rows} = parse(bytes)
  return headers.map((h,i) => {
    const samples = rows.map(row=>row[i]).filter(Boolean)
    const matches = pattern => samples.length && samples.every(v=>pattern.test(v))
    return {header: fields.includes(h) ? h : 'column_' + (i+1),
      type: matches(datePattern) ? 'date' : matches(time) ? 'time' : matches(numeric) ? 'number' : 'text'}
  })
}

function mapping(headers, rows, spec, attest, catalog) {
  const m = spec === undefined ? {columns:headers} : spec
  check(object(m) && Object.keys(m).every(k=>['version','columns','dateFormat','unit','statuses','carriers'].includes(k)), 'MAPPING')
  check(!own(m,'version') || m.version === 1,'MAPPING')
  const cols = m.columns
  check(Array.isArray(cols) && cols.length === headers.length && cols.every(k=>fields.includes(k)), 'HEADERS')
  check(new Set(cols).size === cols.length && fields.slice(0,3).every(k=>cols.includes(k)), 'HEADERS')
  for (const [i,h] of headers.entries()) {
    if (fields.includes(h)) check(cols[i] === h, 'MAPPING')
    if (statusHeader.test(h) || rows.some(r=>statusValue.test(r[i]))) check(cols[i] === 'status','STATUS')
  }
  check(!own(m,'dateFormat') || ['YMD','DMY','MDY'].includes(m.dateFormat),'MAPPING')
  check(!own(m,'unit') || ['km','mi'].includes(m.unit),'MAPPING')
  if (spec && cols.includes('distance_km')) check(['km','mi'].includes(m.unit), 'UNIT')
  for (const name of ['statuses','carriers']) {
    if (!own(m,name)) continue
    check(object(m[name]), 'MAPPING')
    for (const [k,v] of Object.entries(m[name])) {
      check(k.trim() && typeof v === 'string', 'MAPPING')
      if (name === 'statuses') {
        check(statuses.includes(v) && cols.includes('status'), 'STATUS')
        if (statuses.includes(k.toLowerCase())) check(v === k.toLowerCase(), 'STATUS')
        if (/cancel|未使用|退票|取消|no.show|refund|booked|scheduled|unknown/i.test(k)) check(v !== 'flown','STATUS')
      } else {
        check(own(catalog,v) && cols.includes('airline'),'CARRIER')
        const known=Object.keys(catalog).find(code=>code===k.toUpperCase() || catalog[code].toUpperCase()===k.toUpperCase())
        check(!known || known===v,'CARRIER')
        check(!Object.keys(m.carriers).some(alias=>alias.toUpperCase()===k.toUpperCase() && m.carriers[alias]!==v),'CARRIER')
      }
    }
  }
  check(cols.includes('status') ? !attest : attest === true, 'STATUS')
  return m
}

function day(value, format) {
  if (format === 'DMY' || format === 'MDY') {
    check(/^\d\d\/\d\d\/\d{4}$/.test(value), 'DATE')
    const [a,b,y] = value.split('/')
    value = format === 'DMY' ? [y,b,a].join('-') : [y,a,b].join('-')
  }
  check(datePattern.test(value) && value[0] !== '0', 'DATE')
  const ms = Date.parse(value+'T00:00:00Z')
  check(Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === value, 'DATE')
  return ms / 86400000
}

function carrier(value, aliases, catalog) {
  if (!value) return '-'
  const code = own(aliases,value) ? aliases[value] : value.toUpperCase()
  if (own(catalog,code)) return code
  const match = Object.keys(catalog).find(k=>catalog[k] === value)
  check(match, 'CARRIER')
  return match
}

// Keep decimal coefficients private. Convert mi exactly, then round the group once.
function contribute(group, value, miles, estimates) {
  if (value.startsWith('-') || !/[1-9]/.test(value)) {
    group.anyEstimated=true
    const pair=group.from+group.to
    if (!estimates.has(pair)) estimates.set(pair,
      String(geoDistance(airports[group.from],airports[group.to])*6371.0088))
    value=estimates.get(pair)
    miles=false
  }
  const [decimal, exponent='0']=value.split('e')
  const [whole, fraction='']=decimal.split('.')
  const scale=fraction.length-Number(exponent)+(miles?6:0)
  const digits=BigInt(whole+fraction)*(miles?1609344n:1n)
  const target=Math.max(group.scale,scale)
  group.sum=group.sum*10n**BigInt(target-group.scale)+digits*10n**BigInt(target-scale)
  group.scale=target
}

export function aggregate(bytes, options={}) {
  return project(bytes,options,carriers)
}

// Only the isolated owner command supplies a separately verified review.
const grants=new WeakMap()
export function aggregateReviewed(request,now,attest=false) {
  const {input,spec,review,receipt}=readReview(request,airports,carriers)
  const permission=request.purpose==='numbers' ? numberPermission(request) : null
  const slots=permission ? [] : undefined
  const data=project(input,{spec,now,attest},review.catalog,review,slots)
  grants.set(data,review.catalog)
  return {data,receipt,slots,permission}
}

export function catalogFor(data) {
  return grants.get(data) ?? carriers
}

// Fixed synthetic source. No parameters, filesystem override or owner authority.
export function numberedExample() {
  const input=Buffer.from(`departure_date,departure_airport,arrival_airport,status,airline,flight_number
2022-01-01,HND,SIN,flown,NH,NH 081A
2022-02-02,HND,SIN,flown,NH,NH083
2022-02-03,SIN,HND,flown,SQ,SQ012
2023-03-01,SYD,AKL,flown,QF,QF109
2023-03-04,AKL,SFO,flown,NZ,
2024-05-01,LHR,JFK,flown,BA,BA 007
2024-06-01,HKG,HND,flown,CX,CX312
2024-07-01,HND,SFO,flown,UA,UA109`)
  check(createHash('sha256').update(input).digest('hex')==='8af7742da7e7ab8ccc6aaf478a693fe03af2572a815df13a3732349c43f3c6ed','INDEX')
  const slots=[]
  const data=project(input,{now:Date.UTC(2025,0,1)},carriers,null,slots)
  return {data,slots}
}

function designator(value='') {
  const text=value.replace(/^ +| +$/g,'')
  check(!text || /^[A-Za-z0-9]{2} ?[0-9]{1,4}[A-Za-z]?$/.test(text),'REVIEW')
  return text
}

function project(bytes,{spec,attest=false,now=Date.now()},catalog,review,slots) {
  const today = Math.floor(now / 86400000)
  const {headers,rows,evidence} = parse(bytes,{preserve:!!review || !!slots})
  const m = mapping(headers,rows,spec,attest,catalog)
  const seen = new Map(), buckets = new Map(), estimates=new Map()
  let remaining=maxFlights
  const trim=raw=>Object.fromEntries(m.columns.map(k=>[k,raw[k].trim()]))
  function inspect(raw) {
    const normalized=review ? trim(raw) : raw
    const r=review?.normalize ? review.normalize(normalized) : normalized
    const source = r.status ?? 'flown'
    const status = own(m.statuses ?? {},source) ? m.statuses[source] : source.toLowerCase()
    check(source && statuses.includes(status),'STATUS')
    const dep = day(r.departure_date,m.dateFormat)
    const arr = r.arrival_date ? day(r.arrival_date,m.dateFormat) : dep
    check(arr >= dep-1, 'DATE')
    for (const t of [r.departure_time,r.arrival_time]) check(!t || time.test(t),'TIME')
    const from = r.departure_airport.toUpperCase(), to = r.arrival_airport.toUpperCase()
    check(own(airports,from) && own(airports,to) && from !== to,'AIRPORT')
    const airline = carrier(r.airline,m.carriers ?? {},catalog)
    const distance = r.distance_km || '0'
    check(numeric.test(distance) && Number.isFinite(+distance),'DISTANCE')
    const identity = [dep,from,to].join('/')
    const number = r.flight_number?.toUpperCase().replace(/\s+/g,'')
    return {raw,identity,number,time:r.departure_time,status,dep,arr,from,to,airline,distance}
  }
  const originals=(evidence??rows).map(values=>Object.fromEntries(m.columns.map((k,i)=>[k,values[i]])))
  const numbers=new Map()
  if (slots) for (const row of originals) designator(row.flight_number)
  const legs=review ? resolveFamilies(originals.map(inspect),review.repeats,
    raw=>review.merge ? review.merge(trim(raw)) : trim(raw)) : originals
  for (const row of legs) {
    const record=inspect(row)
    const {identity,status,dep,arr,from,to,airline,distance}=record
    const previous=seen.get(identity) ?? []
    for (const prior of previous) check(distinct(record,prior),'CONFLICT')
    previous.push(record)
    seen.set(identity,previous)
    if (status !== 'flown' || dep > today || arr > today) continue
    const year = new Date(dep*86400000).getUTCFullYear()
    const key = [year,airline,from,to].join('/')
    const g = buckets.get(key) ?? {year,airline,from,to,count:0,anyEstimated:false,sum:0n,scale:2}
    check(g.count<maxGroup,'GROUP_LIMIT')
    check(remaining>0,'TOTAL_LIMIT')
    remaining--
    if (slots) {
      if (!numbers.has(key)) numbers.set(key,[])
      numbers.get(key).push(designator(row.flight_number))
    }
    g.count++
    contribute(g,distance,m.unit==='mi',estimates)
    buckets.set(key,g)
  }
  const result = {version:2,groups:[],airports:{},carriers:{}}
  for (const key of [...buckets.keys()].sort()) {
    const {sum,scale,...g} = buckets.get(key)
    const divisor=10n**BigInt(scale-2)
    const amount=(sum+divisor/2n)/divisor
    g.km=String(amount/100n)+'.'+String(amount%100n).padStart(2,'0')
    if (slots) {
      const values=numbers.get(key).sort((a,b)=>a===b?0:!a?1:!b?-1:a<b?-1:1)
      check(values.length===g.count,'REVIEW')
      slots.push(values.map(number=>number?{number}:{}))
    }
    result.groups.push(g)
  }
  const sorted=values=>[...new Set(values)].sort()
  for (const code of sorted(result.groups.flatMap(g=>[g.from,g.to]))) result.airports[code]=airports[code]
  for (const id of sorted(result.groups.map(g=>g.airline))) result.carriers[id]=id==='-'?'Unspecified':catalog[id]
  return validate(result,airports,catalog)
}

// Use the same projection and conflict checks as the isolated numbered viewer.
export function historicalProjection(input,plan,spec,pairs,cutoff,attest) {
  const now=Date.parse(cutoff+'T00:00:00Z')
  check(new Date(now).toISOString().slice(0,10)===cutoff && now<=Date.now(),'REVIEW')
  const review=historicalReview(plan,spec,pairs,airports,carriers)
  const slots=[]
  const data=project(input,{spec,now,attest},review.catalog,review,slots)
  grants.set(data,review.catalog)
  return {data,slots}
}
