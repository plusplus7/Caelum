// Only used from a dedicated test process. Never inspect the caller's workspace.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import * as owner from '../bin/owner.js'

export function sandbox() {
  const root=fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(),'number-tests-')))
  const cwd=process.cwd()
  for (const f of ['atlas','bin','reference','package.json','LICENSE','NOTICES.md']) fs.cpSync(f,path.join(root,f),{recursive:true})
  fs.symlinkSync(path.resolve('node_modules'),path.join(root,'node_modules'))
  process.chdir(root)
  fs.mkdirSync('.private',{mode:0o700})
  return ()=>{ process.chdir(cwd); fs.rmSync(root,{recursive:true,force:true}) }
}

export function fixture(numbers,{mapped=false,reverse=false,excluded=[],base='/',repeats=[],days=[],omit=false,carrier=null}={}) {
  const columns=['departure_date','departure_airport','arrival_airport','status','airline']
  if (!omit) columns.push('flight_number')
  const rows=numbers.map((value,i)=>{
    const date=days[i]??new Date(Date.UTC(2020,0,i+1)).toISOString().slice(0,10)
    return [date,'HND','SIN',excluded.includes(i)?'cancelled':'flown',carrier?'Z0':'NH',...(omit?[]:[value])]
  })
  const plan={pairs:carrier?[['Z0',carrier]]:[],repeats:repeats.map(([kind,...indices])=>({kind,rows:indices.map(i=>
    Object.fromEntries(columns.map((key,j)=>[key,rows[i][j]])))}))}
  const write=(name,data)=>fs.writeFileSync('.private/'+name+'.json',JSON.stringify(data))
  write('review',plan)
  if (mapped) write('import.mapping',{columns})
  const header=mapped?columns.map((_,i)=>'col'+i):columns
  if (reverse) rows.reverse()
  fs.writeFileSync('.private/input.csv',[header.join(','),...rows.map(row=>row.map(x=>'"'+x.replaceAll('"','""')+'"').join(','))].join('\n'))
  owner.prepare({mapped,base},true)
  const {scope,purpose,commitment}=JSON.parse(fs.readFileSync('.caelum/owner-request.json'))
  write('grant',{scope,pairs:carrier?[['Z0',carrier]]:[]})
  write('numbers',{scope,purpose,commitment,allow:true})
}
