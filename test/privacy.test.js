import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn, spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'

const canary='SECRET'+randomUUID()
const header='departure_date,departure_airport,arrival_airport,status,flight_number'
const data=header+'\n2020-01-01,HND,SIN,flown,'+canary
const input='.private/'+canary+'.csv'
function setup(t) {
  const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'atlas-test-')))
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}))
  const at=name=>path.join(root,name)
  for(const f of ['atlas','bin','reference','examples','.gitignore','.npmrc','package.json','NOTICES.md','LICENSE']) {
    fs.cpSync(f,at(f),{recursive:true})
  }
  fs.symlinkSync(path.resolve('node_modules'),at('node_modules'),'dir')
  for(const dir of ['.private','public/data','dist/data']) fs.mkdirSync(at(dir),{recursive:true})
  for(const f of [input,'public/data/flights.csv','dist/data/flights.csv']) fs.writeFileSync(at(f),data)
  const call=(cmd,args,ok=true)=>{
    const r=spawnSync(cmd,args,{cwd:root,encoding:'utf8',timeout:15000})
    assert(!((r.stdout??'')+(r.stderr??'')).includes(canary),'canary in output')
    assert.equal(r.status===0,ok,JSON.stringify(args.slice(0,2))+' status '+r.status)
    return r.stdout
  }
  const cli=(args,ok=true)=>call(process.execPath,['bin/cli.js',...args],ok)
  async function serve(name) {
    const child=spawn(process.execPath,['bin/cli.js',name,'--port','0'],{cwd:root})
    t.after(()=>child.kill())
    let output=''
    child.stderr.on('data',d=>{output+=d})
    const timer=setTimeout(()=>child.kill(),10000)
    for await(const chunk of child.stdout) {
      output+=chunk
      const match=output.match(/http:\/\/127\.0\.0\.1:\d+\/\S*/)
      if(match) {
        clearTimeout(timer)
        assert(!output.includes(canary))
        return match[0]
      }
    }
    throw Error('No loopback server')
  }
  return {at,call,cli,serve}
}
const build=['build','--input',input]
test('legacy isolation, safe inventory, Git guard, no path leaks and fail closed',async t=>{
  const {at,call,cli,serve}=setup(t)
  const git=(...args)=>call('git',args)
  git('init','-q')
  git('add','--','.gitignore','examples/demo.csv')
  git('-c','user.name=Example','-c','user.email=test@example.invalid','commit','-qm','fixture')
  assert.equal(git('ls-files'),'.gitignore\nexamples/demo.csv\n')
  assert(!git('log','--all','-p').includes(canary))
  call('npm',['run','profile','--','--input',input])
  call('npm',['run','build','--','--input',input])
  const backup=fs.readdirSync(at('.caelum')).find(n=>n.startsWith('saved-'))
  assert.equal(fs.readFileSync(at('.caelum/'+backup+'/tree/data/flights.csv'),'utf8'),data)
  assert.equal(fs.readFileSync(at('public/data/flights.csv'),'utf8'),data)
  const assets=fs.readdirSync(at('dist')).sort()
  assert.deepEqual(assets,['atlas.css','atlas.js','index.html','locale.js','notices.txt','routes.json'])
  for(const asset of assets) {
    const content=fs.readFileSync(at('dist/'+asset),'utf8')
    assert(!content.includes(canary) && !content.includes('2020-01-01') && !content.includes(at('')))
  }
  const url=await serve('preview')
  assert.equal((await fetch(url)).status,200)
  fs.writeFileSync(at(input),'invalid,'+canary+'\n"')
  call('npm',['run','build','--','--input',input],false)
  assert.equal((await fetch(url)).status,503)
  cli(['preview'],false)
  assert(!fs.existsSync(at('dist')))
  git('add','-f','--',input)
  call(process.execPath,['bin/guard.js'],false)
  cli(build,false)
})
test('root, subpath, dev isolation, denied URLs and same-size running mutation',async t=>{
  const {at,cli,serve}=setup(t)
  for(const base of ['../','//foreign/','/bad/../','/%2e/','/foo?']) cli([...build,'--base',base],false)
  cli([...build,'--base','/flights/'])
  cli(['verify'])
  const url=await serve('preview')
  assert(url.endsWith('/flights/'))
  assert((await (await fetch(url)).text()).includes('/flights/atlas.js'))
  const dev=await serve('dev')
  for(const base of [url,dev]) {
    assert.equal((await fetch(base)).status,200)
    assert(!(await (await fetch(base+'routes.json')).text()).includes(canary))
    for(const route of ['data/flights.csv','/public/data/flights.csv','/data/airports.csv','/@fs/','/.git/config',
      '%2e%2e%2f.private/input.csv','atlas.js.map','../.caelum/current.json','routes.json?x=1']) {
      const response=await fetch(new URL(route,base))
      assert.equal(response.status,404)
      assert(!(await response.text()).includes(canary))
    }
  }
  const locale=at('dist/locale.js')
  const original=fs.readFileSync(locale)
  assert.deepEqual(Buffer.from(await (await fetch(url+'locale.js')).arrayBuffer()),original)
  const modified=Buffer.from(original)
  modified[0]^=1
  fs.writeFileSync(locale,modified)
  cli(['verify'],false)
  assert.equal((await fetch(url+'locale.js')).status,503)
  fs.writeFileSync(locale,original)
  const target=at('dist/atlas.css')
  const bytes=fs.readFileSync(target)
  const changed=Buffer.from(bytes)
  changed.write(canary)
  fs.writeFileSync(target,changed)
  cli(['preview'],false)
  const response=await fetch(url+'atlas.css')
  assert.equal(response.status,503)
  assert(!(await response.text()).includes(canary))
  fs.writeFileSync(target,bytes)
  fs.writeFileSync(at('dist/extra'),'extra')
  cli(['verify'],false)
  fs.unlinkSync(at('dist/extra'))
  fs.unlinkSync(target)
  fs.symlinkSync(at(input),target)
  cli(['verify'],false)
})
test('links, interrupted generation, existing backups and recovery',t=>{
  const {at,cli}=setup(t)
  fs.mkdirSync(at('.caelum'),{mode:0o700})
  fs.mkdirSync(at('.caelum/saved-existing'))
  fs.writeFileSync(at('.caelum/saved-existing/tree'),canary)
  fs.symlinkSync(at(input),at('alias.csv'))
  cli(['build','--input','alias.csv'],false)
  assert.equal(fs.readFileSync(at('.caelum/saved-existing/tree'),'utf8'),canary)
  cli(build)
  fs.writeFileSync(at('.caelum/attempt'),'interrupted')
  cli(['verify'],false)
  cli(build,false)
  fs.renameSync(at('.caelum/attempt'),at('.caelum/old-lock'))
  cli(build)
  cli(['verify'])
  fs.renameSync(at('dist'),at('old'))
  fs.symlinkSync(at('old'),at('dist'),'dir')
  cli(build,false)
  assert(fs.existsSync(at('old/routes.json')))
  assert.equal(fs.readFileSync(at(input),'utf8'),data)
})

test('manifest rename denied revokes both previews beyond permission restoration',async t=>{
  const {at,cli,serve}=setup(t)
  cli(build)
  const url=await serve('preview')
  const original=fs.readFileSync(at('dist/routes.json'))
  const token=fs.readFileSync(at('.caelum/current.json'))
  const denied=async()=>{
    const response=await fetch(url+'routes.json')
    assert.equal(response.status,503)
    assert.equal(await response.text(),'')
    cli(['verify'],false)
    cli(['preview'],false)
  }
  assert.equal((await fetch(url)).status,200)
  fs.chmodSync(at('.caelum'),0o500)
  try {
    // Inject the same rename failure under privileged test runners.
    if (process.getuid?.()===0) {
      const code="import fs from 'node:fs'; fs.renameSync=()=>{throw Error('denied')}; process.argv.splice(1,0,'bin/cli.js'); await import('./bin/cli.js')"
      const result=spawnSync(process.execPath,['--input-type=module','-e',code,...build],{cwd:at('.')})
      assert.equal(result.status,1)
    } else cli(build,false)
    assert.deepEqual(fs.readFileSync(at('.caelum/current.json')),token)
    assert.deepEqual(fs.readFileSync(at('dist/routes.json')),original)
    await denied()
  } finally { fs.chmodSync(at('.caelum'),0o700) }
  await denied()
  cli(build)
  cli(['verify'])
  assert.equal((await fetch(url)).status,503)
  assert.equal((await fetch(await serve('preview'))).status,200)
})

test('Skill npm entry emits only the sanitized array or silent failure on both streams',t=>{
  const {at}=setup(t)
  const file=at('.private/input.csv')
  const invoke=(owner=false)=>spawnSync('npm',owner?['run','profile:local']:['run','--silent','profile'],{
    cwd:at('.'),encoding:'utf8',timeout:10000
  })
  fs.writeFileSync(file,canary+',departure_date\n'+canary+',2020-01-01')
  const success=invoke()
  assert.equal(success.status,0)
  assert.equal(success.stderr,'')
  assert.equal(success.stdout,JSON.stringify([{header:'column_1',type:'text'},{header:'departure_date',type:'date'}])+'\n')
  for (const [source,reason] of [[canary+'\n"broken','CSV'],[canary+','+canary,'HEADERS'],[null,'FILE']]) {
    if (source===null) fs.unlinkSync(file)
    else fs.writeFileSync(file,source)
    const result=invoke()
    assert.equal(result.status,1)
    assert.equal(result.stdout,'')
    assert.equal(result.stderr,'')
    const owner=invoke(true)
    assert.equal(owner.status,1)
    assert(owner.stderr.startsWith(reason+' — '))
    assert(!owner.stderr.includes(canary))
  }
})

for (const probeDuringDenial of [true,false]) {
  test('both directories deny updates, '+(probeDuringDenial?'probe immediately':'first probe after restoration'),
    {skip: process.getuid?.()===0 ? 'requires an unprivileged account for real directory permission denial' : false}, async t=>{
    const {at,cli,serve}=setup(t)
    cli(build)
    const url=await serve('preview')
    const asset='routes.json'
    const previous=fs.readFileSync(at('dist/'+asset))
    const manifest=fs.readFileSync(at('.caelum/current.json'))
    const ticket=fs.readFileSync(at('.caelum-preview'))
    const originalMode=fs.statSync(at('.')).mode & 0o777
    const refused=async()=>{
      const response=await fetch(url+asset)
      assert.equal(response.status,503)
      assert.equal((await response.arrayBuffer()).byteLength,0)
      cli(['verify'],false)
      cli(['preview','--port','0'],false)
    }
    assert.equal((await fetch(url+asset)).status,200)
    try {
      for (const dir of ['.caelum','.']) {
        fs.chmodSync(at(dir),0o500)
        assert.throws(()=>fs.writeFileSync(at(dir+'/probe'),'x',{flag:'wx'}),{code:'EACCES'})
      }
      cli(build,false)
      assert.deepEqual(fs.readFileSync(at('.caelum/current.json')),manifest)
      assert.deepEqual(fs.readFileSync(at('.caelum-preview')),ticket)
      assert.deepEqual(fs.readFileSync(at('dist/'+asset)),previous)
      if (probeDuringDenial) await refused()
    } finally {
      fs.chmodSync(at('.'),originalMode)
      fs.chmodSync(at('.caelum'),0o700)
    }
    await refused()
    cli(build)
    cli(['verify'])
    assert.notEqual(JSON.parse(fs.readFileSync(at('.caelum/current.json'))).generation,JSON.parse(manifest).generation)
    assert.deepEqual(fs.readFileSync(at('dist/'+asset)),previous)
    const newUrl=await serve('preview')
    assert.deepEqual(Buffer.from(await (await fetch(newUrl+asset)).arrayBuffer()),previous)
    const stale=await fetch(url+asset)
    assert.equal(stale.status,503)
    assert.equal((await stale.arrayBuffer()).byteLength,0)
  })
}

test('only the active generation permit authorizes preview, never a missing, foreign or linked record',async t=>{
  const {at,cli,serve}=setup(t)
  const permit=()=>at('.caelum/permit-'+JSON.parse(fs.readFileSync(at('.caelum/current.json'))).generation)
  cli(build)
  const former=fs.readFileSync(permit())
  cli(build)
  const url=await serve('preview')
  const file=permit()
  const denied=async()=>{
    assert.equal((await fetch(url)).status,503)
    cli(['preview','--port','0'],false)
  }
  fs.writeFileSync(file,former)
  await denied()
  fs.writeFileSync(file,'invalid')
  await denied()
  fs.unlinkSync(file)
  await denied()
  fs.symlinkSync(at(input),file)
  await denied()
  cli(build)
  assert.equal(fs.readFileSync(at(input),'utf8'),data)
  cli(['verify'])
})

test('only eligible public places are bundled and the snapshot is pinned',t=>{
  const {at,cli}=setup(t)
  fs.writeFileSync(at(input),header+'\n'+[
    '2020-01-01,HND,SIN,flown,'+canary,
    '2020-01-02,RNS,SIN,cancelled,TEST2',
    '9999-01-01,ZKG,SIN,flown,TEST3'
  ].join('\n'))
  cli(build)
  const bundle=fs.readFileSync(at('dist/atlas.js'),'utf8')
  assert.match(bundle,/Tokyo/)
  assert.doesNotMatch(bundle,/Saint-Jacques-de-la-Lande|Golfe-du-Saint-Laurent/)
  assert(!bundle.includes(canary))
  assert(!fs.readFileSync(at('dist/routes.json'),'utf8').includes('Tokyo'))
  fs.appendFileSync(at('reference/places.json'),' ')
  cli(build,false)
  cli(['verify'],false)
})

test('even a matching inventory cannot authorize malformed v2 counts, catalog or amounts',async t=>{
  const {createHash}=await import('node:crypto')
  const {at,cli,serve}=setup(t)
  const target=at('dist/routes.json')
  for(const amount of ['90071992547409.90','90071992547409.91']) {
    fs.writeFileSync(at(input),header+',distance_km\n2020-01-01,HND,SIN,flown,synthetic,'+amount)
    cli(build)
    cli(['verify'])
    const url=await serve('preview')
    const result=await (await fetch(url+'routes.json')).json()
    assert.equal(result.groups[0].km,amount)
  }
  const original=JSON.parse(fs.readFileSync(target))
  const g=original.groups[0]
  const manifest=at('.caelum/current.json')
  const m=JSON.parse(fs.readFileSync(manifest))
  for(const changed of [
    {version:1},{legs:[]},{groups:[g,g]},{groups:[g,{...g,year:2021,km:'0.01'}]},
    {groups:Array.from({length:9},(_,i)=>({...g,year:1900+i,km:'1.00',count:i===8?1:512}))},
    ...[0,513,Number.MAX_SAFE_INTEGER].map(count=>({groups:[{...g,count}]})),
    ...['90071992547409.92','1.005',1].map(km=>({groups:[{...g,km}]})),
    {carriers:{'-':'Changed'}}
  ]) {
    const bytes=JSON.stringify({...original,...changed})
    fs.writeFileSync(target,bytes)
    m.hashes['routes.json']=createHash('sha256').update(bytes).digest('hex')
    fs.writeFileSync(manifest,JSON.stringify(m))
    cli(['verify'],false)
    cli(['preview','--port','0'],false)
  }
})

// Each invocation drives unchanged production CLI binaries. Grant fixtures are
// independent of the proposed catalog and carry only a fresh request scope.
const columns=[...header.split(','),'airline','distance_km','departure_time']
const approved=[['Z0','示例航空'],['Z1','Unused Fixture']]
const proposed=[['Z1','Unused Fixture'],['Z0','示例航空']]
const leg=['2020-01-01','HND','SIN','flown',canary,'示例航空','12.345','07:15']
function ownerFixture(t) {
  const {at,cli,serve}=setup(t)
  fs.chmodSync(at('.private'),0o700)
  const save=(file,value)=>fs.writeFileSync(at(file),typeof value==='string'?value:JSON.stringify(value),{mode:0o600})
  const grant='.private/grant.json', source='.private/input.csv', review='.private/review.json'
  const spec={version:1,columns,unit:'km',carriers:{'private-alias':'Z0'}}
  const map='.private/import.mapping.json'
  const prepare=(mapped,rows=[leg],plan={pairs:proposed,repeats:[]},mapping=spec)=>{
    const quoted=rows.map(row=>row.map(v=>'"'+v.replaceAll('"','""')+'"').join(','))
    save(source,[mapped?columns.map((_,i)=>'c'+i):columns,...quoted].join('\n'))
    save(review,plan)
    save(map,mapping)
    cli(['owner-prepare',...mapped?['--mapped']:[]])
    return JSON.parse(fs.readFileSync(at('.caelum/owner-request.json')))
  }
  function issue(request,pairs=approved) {
    save(grant,{scope:request.scope,pairs})
  }
  function buildOwner(ok=true,expected={Z0:'示例航空'}) {
    const out=cli(['owner-build'],ok)
    if (!ok) {
      cli(['owner-verify'],false)
      return
    }
    const id=/SHA-256 ([a-f0-9]{64})/.exec(out)[1]
    assert(cli(['owner-verify']).includes(id))
    const files=Object.fromEntries(fs.readdirSync(at('dist')).map(name=>[name,fs.readFileSync(at('dist/'+name))]))
    assert.equal(Object.keys(files).length,6)
    const {scope}=JSON.parse(fs.readFileSync(at(grant)))
    assert.equal(JSON.parse(fs.readFileSync(at('.caelum/current.json'))).generation,scope)
    for(const bytes of Object.values(files)) {
      for(const hidden of [scope,canary,'private-alias','Unused Fixture','2020-01-0','07:15','grant.json','owner-request.json']) {
        assert(!bytes.includes(hidden),'private evidence reached output')
      }
    }
    const data=JSON.parse(files['routes.json'])
    assert.deepEqual(data.carriers,expected)
    return {id,files,data}
  }
  return {at,cli,serve,prepare,issue,buildOwner,grant,source,map,save}
}

test('owner CLI binds independent Unicode grants to one generation and rechecks live authority',async t=>{
  const h=ownerFixture(t)
  let first
  for(const mapped of [false,true]) {
    const sample=[...leg]
    if(mapped) sample[5]='private-alias'
    const request=h.prepare(mapped,[sample])
    const ordinary=['build','--input',h.source,...mapped?['--map',h.map]:[]]
    h.cli(ordinary,false)
    h.issue(request)
    const result=h.buildOwner()
    if(first) assert.deepEqual(result,first)
    first=result
    h.cli(['verify'],false)
    h.cli(['preview','--port','0'],false)
    const url=await h.serve('owner-preview')
    assert.deepEqual(await (await fetch(url+'routes.json')).json(),result.data)
    assert.equal((await fetch(url+h.grant)).status,404)
    for(const pairs of [[['Z0','Changed'],approved[1]],[['Z2','示例航空'],approved[1]]]) {
      h.issue(request,pairs)
      h.cli(['owner-verify'],false)
      h.cli(['owner-preview','--port','0'],false)
      assert.equal((await fetch(url)).status,503)
    }
    fs.unlinkSync(h.at(h.grant))
    h.cli(['owner-verify'],false)
    assert.equal((await fetch(url)).status,503)
    h.issue(request)
    h.save('.caelum/owner-request.json',request)
    h.buildOwner(false)
    h.cli(ordinary,false)
    for(const mismatch of ['missing','replay','changed','swapped','ambiguous','shadow','input']) {
      const pairs=mismatch==='ambiguous'?[...proposed,['Z2','示例航空']]:
        mismatch==='shadow'?[...proposed,['NH','Shadow']]:proposed
      const next=h.prepare(mapped,[sample],{pairs,repeats:[]})
      if (mismatch==='missing') fs.unlinkSync(h.at(h.grant))
      else if (mismatch==='replay') h.issue(request)
      else if (mismatch==='changed') h.issue(next,[['Z0','Changed'],approved[1]])
      else if (mismatch==='swapped') h.issue(next,[['Z2','示例航空'],approved[1]])
      else h.issue(next,pairs)
      if(mismatch==='input') fs.appendFileSync(h.at(h.source),'\n')
      h.buildOwner(false)
    }
  }
})

test('owner CLI evaluates original duplicate families before exclusions on both paths',t=>{
  const h=ownerFixture(t)
  const record=values=>Object.fromEntries(columns.map((k,i)=>[k,values[i]]))
  const other=[...leg]
  other[4]='Distinct'
  other[6]='10'
  const changed=(values,k,v)=>values.with(columns.indexOf(k),v)
  let expected
  for (const kind of ['exact','compatible']) {
    const a=kind==='exact'?leg:changed(leg,'distance_km','')
    const b=kind==='exact'?leg:changed(leg,'departure_time','')
    const decision={kind,rows:[record(a),record(b)]}
    for (const mapped of [false,true]) for(const reverse of [false,true]) {
      function run(rows,ok=true,repeats=[decision]) {
        const all=[...rows,other]
        const request=h.prepare(mapped,reverse?all.reverse():all,{pairs:proposed,repeats})
        h.issue(request)
        return h.buildOwner(ok)
      }
      const result=run([a,b])
      if(expected) assert.deepEqual(result,expected)
      expected=result
      assert.equal(result.data.groups[0].count,2)
      assert.equal(result.data.groups[0].km,'22.35')
      const split=run([a,changed(b,'departure_date','2020-01-02')])
      assert.equal(split.data.groups[0].count,3)
      assert.equal(split.data.groups[0].anyEstimated,kind==='compatible')
      run([a,b],false,[])
      run([a,b,a],false)
      run([a,changed(b,'status','cancelled')],false)
      run([a,changed(b,'distance_km','19')],false)
    }
  }
})

test('owner offline adapter preserves original evidence and revalidates normalized units',t=>{
  const h=ownerFixture(t)
  const raw=['2020-01-01','Local origin','Local destination','已飞','NH123','示例航空','12.345公里','7:15']
  const mate=raw.with(6,'').with(7,'--')
  const record=r=>Object.fromEntries(columns.map((k,i)=>[k,r[i]]))
  const plan={pairs:proposed,airportAliases:[['Local origin','HND'],['Local destination','SIN']],
    repeats:[{kind:'compatible',rows:[record(raw),record(mate)]}]}
  const mapping={columns,unit:'km',statuses:{'已飞':'flown'}}
  for(const [rows,ok] of [[[mate,raw],true],[[mate,raw.with(6,'12.345')],false],
    [[mate,raw.with(7,'07:15')],false],[[raw.with(5,'Unknown Airline')],false]]) {
    const request=h.prepare(true,rows,plan,mapping)
    h.issue(request)
    const result=h.buildOwner(ok)
    if(ok) {
      assert.equal(result.data.groups[0].count,1)
      assert.equal(result.data.groups[0].km,'12.35')
      for(const file of Object.values(result.files)) assert(!file.includes('Local origin') && !file.includes('NH123'))
    }
  }
})

test('explicit numeric carrier and label outrank a conflicting marketing prefix',t=>{
  const h=ownerFixture(t)
  const pairs=[['98','星河航空']]
  const plan={pairs,repeats:[]}
  const mapping={version:1,columns,unit:'km'}
  let expected
  for (const value of ['98','星河航空','99','未核准航空','']) {
    for (const mode of ['direct','mapped','suffix']) {
      const suffix=mode==='suffix'
      if(!suffix && !value) continue
      const row=leg.with(4,'NH123').with(5,value).with(6,suffix?'12.345公里':'12.345')
      const request=h.prepare(mode!=='direct',[row],suffix?{...plan,airportAliases:[]}:plan,mapping)
      h.issue(request,pairs)
      if(value==='99'||value==='未核准航空') h.buildOwner(false)
      else if(!value) h.buildOwner(true,{NH:'All Nippon Airways'})
      else {
        const result=h.buildOwner(true,{'98':'星河航空'})
        assert.equal(result.data.groups[0].airline,'98')
        for(const bytes of Object.values(result.files)) assert(!bytes.includes('NH123'))
        if(expected) assert.deepEqual(result,expected)
        expected=result
      }
    }
  }
  const ambiguous=[...pairs,['97','星河航空']]
  const row=leg.with(4,'NH123').with(5,'星河航空').with(6,'12.345公里')
  const request=h.prepare(true,[row],{...plan,pairs:ambiguous,airportAliases:[]},mapping)
  h.issue(request,ambiguous)
  h.buildOwner(false)
})

test('quoted padding binds exact repeat evidence independently of normalized flight identity',t=>{
  const h=ownerFixture(t)
  const padded=leg.with(4,'  '+canary+'  ')
  const other=leg.with(4,'Distinct')
  const record=row=>Object.fromEntries(columns.map((k,i)=>[k,row[i]]))
  for (const mapped of [false,true]) for(const reverse of [false,true]) {
    function run(rows,evidence,ok) {
      const repeats=[{kind:'exact',rows:[record(evidence),record(evidence)]}]
      const request=h.prepare(mapped,reverse?[...rows].reverse():rows,{pairs:proposed,repeats})
      h.issue(request)
      return h.buildOwner(ok)
    }
    const result=run([padded,padded,other],padded,true)
    assert.equal(result.data.groups[0].count,2)
    run([padded,leg,other],padded,false)
    run([leg,leg,other],padded,false)
    assert.deepEqual(run([leg,leg,other],leg,true),result)
  }
})

test('unknown private carrier names cannot trigger marketing prefix fallback',t=>{
  const h=ownerFixture(t)
  const pairs=[['98','星河航空']]
  const mapping={version:1,columns,unit:'km'}
  const unresolved=['Aéro Exemple','Northstar Air, Ltd.','???','N/A']
  const missing=['','  ']
  const placeholders=['--','—']
  const verified=new Map()
  for(const value of [...unresolved,...missing,...placeholders,'98','星河航空']) {
    for(const mode of ['direct','mapped','suffix']) {
      const suffix=mode==='suffix'
      const row=leg.with(4,'NH372').with(5,value).with(6,suffix?'12.345公里':'12.345')
      const plan={pairs,repeats:[],...suffix?{airportAliases:[]}:{}}
      const request=h.prepare(mode!=='direct',[row],plan,mapping)
      h.issue(request,pairs)
      if(unresolved.includes(value) || (!suffix && placeholders.includes(value))) {
        const result=spawnSync(process.execPath,['bin/cli.js','owner-build'],
          {cwd:h.at('.'),encoding:'utf8',timeout:15000})
        assert.equal(result.status,1,mode)
        assert.equal(result.stdout,'')
        assert.equal(result.stderr,'CARRIER — Map the airline to a catalog entry locally\n')
        h.cli(['owner-verify'],false)
        continue
      }
      const code=missing.includes(value)||placeholders.includes(value) ? (suffix?'NH':'-') : '98'
      const label={'98':'星河航空',NH:'All Nippon Airways','-':'Unspecified'}[code]
      const result=h.buildOwner(true,{[code]:label})
      assert.deepEqual(result.data.groups,[{year:2020,from:'HND',to:'SIN',airline:code,
        count:1,km:'12.35',anyEstimated:false}])
      for(const bytes of Object.values(result.files)) {
        for(const hidden of ['NH372',...unresolved,'12.345公里']) assert(!bytes.includes(hidden))
        if(code!=='98') assert(!bytes.includes('星河航空'))
      }
      if(verified.has(code)) assert.deepEqual(result,verified.get(code))
      verified.set(code,result)
    }
  }
})
