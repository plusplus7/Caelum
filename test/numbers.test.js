import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fixture,sandbox} from './synthetic.js'
import {spawnSync} from 'node:child_process'
import {claim,prepare} from '../bin/owner.js'
import {aggregateReviewed,aggregate} from '../bin/import.js'
import {start,finish,render} from '../bin/release.js'
import {openOwner,openDemo} from '../bin/numbers.js'

function project(values,opts) {
  fixture(values,opts)
  let request
  start(()=>{request=claim(true);return request.scope})
  try { return aggregateReviewed(request,Date.UTC(2025,0,1)) }
  finally { finish() }
}
test('raw Unicode, duplicate, rank, exclusion and public noninterference oracles',async t=>{
  const spec=fs.readFileSync('openspec/changes/refine-flight-display/specs/local-flight-numbers/spec.md','utf8')
  const [bad,literal]=[...spec.split('#### Scenario: Malformed evidence')[1].matchAll(/`(\[.*?\])`/g)].map(m=>JSON.parse(m[1]))
  assert.deepEqual(bad.flatMap((s,i)=>Array.from(s,(c,j)=>[i,j,c.codePointAt(0)]).filter(v=>[10,9,13,160,8203,92].includes(v[2]))),
    [[7,3,10],[8,0,9],[9,2,9],[10,3,13],[11,0,160],[14,3,8203]])
  assert.deepEqual(literal.map(v=>v.indexOf('\\')),[3,0,2,3,0,3])
  t.after(sandbox())
  let baseline
  for (const mapped of [false,true]) for (const reverse of [false,true]) {
    const opts={mapped,reverse}
    for (const token of [...bad,...literal]) for (const excluded of [[],[1]]) {
      assert.throws(()=>project(['NH1',token],{...opts,excluded}),/^Error: REVIEW$/)
    }
    const values=['nh01a','NH2',' NH 0001A ','NH10','NH01','NH01','','   ','NH01A','NH01a','N12','NH0','NH91','NH92']
    const {slots,data}=project(values,{...opts,excluded:[12],days:{13:'2030-01-01'}})
    assert.deepEqual(slots[0],['N12','NH 0001A','NH0','NH01','NH01','NH01A','NH01a','NH10','NH2','nh01a','',''].map(number=>number?{number}:{}))
    assert.deepEqual(project(['',''],{...opts,omit:true}).slots,[[{},{}]])
    const days=['2020-01-01','2020-01-01','2020-02-01','2020-02-01','2020-03-01','2020-03-01']
    const repeats=[['exact',0,1],['compatible',2,3],['compatible',4,5]]
    assert.deepEqual(project(['NH7','NH7',' NH 07a','NH 07a ','','NH8'],{...opts,days,repeats}).slots,
      [[{number:'NH 07a'},{number:'NH7'},{number:'NH8'}]])
    for (const other of ['nh7','NH 7']) assert.throws(()=>project(['NH7',other],{...opts,days,repeats:[['compatible',0,1]]}),/CONFLICT/)
    for (const canary of ['ZX0001X','ZX9999Y']) {
      project([canary],opts)
      const ordinary=aggregate(fs.readFileSync('.private/input.csv'),mapped?{spec:JSON.parse(fs.readFileSync('.private/import.mapping.json'))}:{})
      const files=await render(ordinary,'/')
      assert.equal(Object.keys(files).length,6)
      for(const bytes of Object.values(files)) assert(!/ZX0001X|ZX9999Y|X-Slots|X-Confirm|data-slot|Synthetic demo/.test(bytes.toString()))
      baseline??=files
      assert.deepEqual(files,baseline)
    }
    assert.equal(data.groups[0].count,12)
  }
})

test('number permission cannot cross modes or survive evidence and grant changes',async t=>{
  t.after(sandbox())
  fixture(['NH7'])
  assert.throws(()=>claim(),/REVIEW/)
  fixture(['NH7'])
  fs.unlinkSync('.private/numbers.json')
  await assert.rejects(openOwner([]))
  for(const file of ['numbers.json','input.csv','review.json','grant.json']) {
    fixture(['NH7'])
    const session=await openOwner([])
    t.after(session.revoke)
    const url=session.url+'view'
    const headers={origin:new URL(url).origin,'sec-fetch-site':'same-origin','x-slots':'[0]'}
    const post=()=>fetch(url,{method:'POST',headers})
    assert.equal((await post()).status,403)
    headers.authorization='Bearer '+session.secret
    const result=await (await post()).json()
    assert.deepEqual(result.rows,[{key:0,number:'NH7'}])
    headers['x-confirm']=result.challenge
    assert.equal((await post()).status,200)
    assert.equal((await post()).status,403)
    const path='.private/'+file,previous=fs.readFileSync(path)
    fs.appendFileSync(path,' ')
    assert.equal(await post().then(r=>r.ok,()=>false),false)
    fs.writeFileSync(path,previous)
    assert.equal(await post().then(r=>r.ok,()=>false),false)
    await assert.rejects(openOwner([]))
  }
  const demo=await openDemo('/flights/')
  t.after(demo.revoke)
  assert.equal((await fetch(demo.url+'view')).status,404)
})

test('number listener refuses cross-origin, wrong host, tamper and failed replacement',async t=>{
  t.after(sandbox())
  for(const failure of ['tamper','replacement','expiry']) {
    fixture(['NH7'])
    const session=await openOwner([])
    t.after(session.revoke)
    const url=session.url+'view'
    const headers={origin:new URL(url).origin,'sec-fetch-site':'same-origin','x-slots':'[0]',authorization:'Bearer '+session.secret}
    const post=extra=>fetch(url,{method:'POST',headers:{...headers,...extra}})
    assert.equal((await post({origin:'http://localhost:1'})).status,403)
    assert.equal((await post({'sec-fetch-site':'cross-site'})).status,403)
    const {request}=await import('node:http')
    const status=await new Promise((resolve,reject)=>{
      request(url,{headers:{host:'localhost'}},r=>{r.resume();resolve(r.statusCode)}).on('error',reject).end()
    })
    assert.equal(status,404)
    assert.equal((await post()).status,200)
    if (failure==='tamper') {
      const file='dist/atlas.css',bytes=fs.readFileSync(file)
      bytes[0]^=1
      fs.writeFileSync(file,bytes)
    } else if (failure==='replacement') {
      await assert.rejects(openOwner([]))
    } else {
      const clock=t.mock.method(Date,'now',()=>session.deadline-60000)
      assert.equal((await post()).status,200)
      clock.mock.mockImplementation(()=>session.deadline)
    }
    assert(!await post().then(r=>r.ok,()=>false))
    if(failure==='expiry') t.mock.restoreAll()
    assert(!await post().then(r=>r.ok,()=>false))
  }
})

test('kilometre adapter has identical eligibility with and without number permission',t=>{
  t.after(sandbox())
  const write=(name,value)=>fs.writeFileSync('.private/'+name+'.json',JSON.stringify(value))
  const columns=['departure_date','departure_airport','arrival_airport','status','airline','flight_number','distance_km']
  write('review',{airportAliases:[],pairs:[],repeats:[]})
  write('import.mapping',{columns,unit:'km'})
  for (const [supplied,number,expected] of [['--','NH001','NH'],['—','NH002','NH'],['','ZZ999',null],['SQ','NH001','SQ'],['All Nippon Airways','ZZ999','NH']]) {
    const source=['a,b,c,d,e,f,g','2020-01-01,HND,SIN,flown,NH,NH010,5公里',
      '2020-02-01,HND,SIN,flown,'+supplied+','+number+',6公里']
    fs.writeFileSync('.private/input.csv',source.join('\n'))
    let original
    for(const numbered of [false,true]) {
      prepare({mapped:true},numbered)
      const {scope,purpose,commitment}=JSON.parse(fs.readFileSync('.caelum/owner-request.json'))
      write('grant',{scope,pairs:[]})
      if(numbered) write('numbers',{scope,purpose,commitment,allow:true})
      let request
      start(()=>{request=claim(numbered);return request.scope})
      try {
        const read=()=>aggregateReviewed(request,Date.UTC(2025,0,1))
        if (!expected) { assert.throws(read,/CARRIER/);continue }
        const {data,slots}=read()
        assert.deepEqual(data.groups.map(g=>[g.airline,g.count]),expected==='NH'?[['NH',2]]:[['NH',1],['SQ',1]])
        if (numbered) {assert.deepEqual(data,original);assert.equal(slots.flat().length,2)}
        else original=data
      } finally { finish() }
    }
  }
})

test('fallback requires matching launch generation even with identical public bytes',async t=>{
  t.after(sandbox())
  const launch=async()=>{
    fixture(['NH7'])
    const session=await openOwner([])
    t.after(session.revoke)
    return session
  }
  const first=await launch()
  first.revoke()
  const next=await launch()
  assert.equal(first.id,next.id)
  assert.notEqual(first.generation,next.generation)
  const run=(...args)=>spawnSync(process.execPath,['bin/cli.js',...args],{encoding:'utf8',timeout:4000})
  for (const command of ['owner-verify','owner-preview']) for(const expected of [[],['--generation',first.generation]]) {
    const result=run(command,...expected)
    assert.equal(result.status,1)
    assert.doesNotMatch(result.stdout,/http:|Verified/)
  }
  const generation=['--generation',next.generation]
  const busy=run('owner-preview',...generation,'--port',new URL(next.url).port)
  assert.equal(busy.status,1)
  assert.doesNotMatch(busy.stdout,/http:/)
  fs.unlinkSync('.private/numbers.json')
  assert.equal(run('owner-verify',...generation).status,0)
})
