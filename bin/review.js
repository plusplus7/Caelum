// For offline owner review only. Neither a mapping nor a release can grant authority.
// An isolated builder must independently supply its fresh scope and pinned decision.
import { check, carrierLabel } from '../atlas/schema.js'

export function reviewedCatalog(pinned,approval,scope,pairs) {
  check(scope && approval?.scope===scope && Array.isArray(approval.pairs),'CARRIER')
  const catalog={...pinned}
  const names=new Set(['UNSPECIFIED',...Object.values(pinned).map(n=>n.toUpperCase())])
  const ordered=entries=>entries.map(pair=>JSON.stringify(pair)).sort()
  check(JSON.stringify(ordered(approval.pairs))===JSON.stringify(ordered(pairs)),'CARRIER')
  for (const pair of pairs) {
    check(Array.isArray(pair) && pair.length===2,'CARRIER')
    const [code,name]=pair
    check(typeof code==='string' && /^[A-Z0-9]{2}$/.test(code) && !Object.hasOwn(catalog,code),'CARRIER')
    check(carrierLabel(name),'CARRIER')
    check(!names.has(name.toUpperCase()),'CARRIER')
    names.add(name.toUpperCase())
    catalog[code]=name
  }
  for (const [code,name] of pairs) {
    check(!names.has(code) && !Object.hasOwn(catalog,name.toUpperCase()),'CARRIER')
  }
  return catalog
}

// Compare a complete candidate family to independent original-field evidence.
// Grouping and revalidation of the surviving rows remain mandatory in the caller.
const multiset=values=>values.map(r=>JSON.stringify(Object.keys(r).sort().map(k=>[k,r[k]]))).sort()
export function reviewedRepeat(rows,decision,normalize=r=>r) {
  check(rows.length>=2 && Array.isArray(decision?.rows),'CONFLICT')
  const actual=multiset(rows)
  check(JSON.stringify(actual)===JSON.stringify(multiset(decision.rows)),'CONFLICT')
  const exact=actual.every(x=>x===actual[0])
  check(decision.kind===(exact?'exact':'compatible'),'CONFLICT')
  const clean=rows.map(normalize)
  const merged={}
  for(const field of Object.keys(clean[0])) {
    const values=new Set(clean.map(r=>r[field]).filter(v=>v!==''))
    check(values.size<=1 && !values.has(undefined),'CONFLICT')
    merged[field]=[...values][0]??''
  }
  return merged
}

// A missing discriminator can connect multiple otherwise distinct records.
// Decide the whole connected component or reject it before status exclusions.
export function distinct(a,b) {
  return a.number && b.number ? a.number!==b.number :
    a.time && b.time && a.time!==b.time
}

export function resolveFamilies(records,decisions,normalize) {
  const approvals=new Map()
  for (const decision of decisions) {
    check(Array.isArray(decision?.rows) && decision.rows.length>=2,'CONFLICT')
    const key=JSON.stringify(multiset(decision.rows))
    check(!approvals.has(key),'CONFLICT')
    approvals.set(key,decision)
  }
  const days=new Map()
  for (const record of records) {
    if (!days.has(record.identity)) days.set(record.identity,[])
    days.get(record.identity).push(record)
  }
  const survivors=[]
  for (const bucket of days.values()) {
    const pending=new Set(bucket)
    for (const seed of pending) {
      pending.delete(seed)
      const family=[seed]
      for (const member of family) {
        for (const candidate of pending) {
          if (!distinct(member,candidate)) {
            family.push(candidate)
            pending.delete(candidate)
          }
        }
      }
      if (family.length===1) survivors.push(seed.raw)
      else {
        const rows=family.map(record=>record.raw)
        survivors.push(reviewedRepeat(rows,approvals.get(JSON.stringify(multiset(rows))),normalize))
      }
    }
  }
  return survivors
}
