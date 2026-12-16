import { parseArgs } from 'node:util'
import { resolve,relative } from 'node:path'
import * as owner from './owner.js'
import { check, validate } from '../atlas/schema.js'
import { regular, start, finish, render, commit, verified, serve, mount } from './release.js'
import { guard, verifyDemo } from './guard.js'

const command = process.argv[2]
const now = Date.now()
const messages = {
  REVIEW:'Check the independent local grant and prepare a fresh generation / 请核对本机独立授权并重新申请构建',
  STATUS:'Resolve original status or confirm a genuinely status-free import locally',
  AIRPORT:'Resolve the airport code locally', CARRIER:'Map the airline to a catalog entry locally',
  HEADERS:'Check v1 columns or the reviewed positional mapping', MAPPING:'Review the local mapping',
  DATE:'Check local calendar dates', TIME:'Check local times', DISTANCE:'Check group distances and total (max 90071992547409.91 km) / 请检查分组里程和总计，均不得超过 90071992547409.91 公里',
  GROUP_LIMIT:'Check the source and rebuild a smaller collection (512 per group) / 请核对原始数据并缩小范围后重新构建，每组最多 512 班',
  TOTAL_LIMIT:'Check the source and rebuild a smaller collection (4096 total) / 请核对原始数据并缩小范围后重新构建，共计最多 4096 班',
  UNIT:'Choose km or mi explicitly', CONFLICT:'Resolve conflicting or duplicate legs locally',
  INDEX:'Review the Git index', CSV:'Check CSV quoting and field counts',
  BASE:'Use a local mount such as /flights/', STORAGE:'Check private storage and recovery instructions',
  FILE:'Check the regular input file and local permissions', INTEGRITY:'Rebuild and verify locally',
  REFERENCE:'Verify the reference snapshot', INVENTORY:'Check the expected six public assets'
}
function options() {
  const keys = {build:['input','map','all-flown','base'],profile:['input'],'profile:local':['input'],dev:['port'],preview:['port'],verify:[],
    'owner-prepare':['mapped','base'],'owner-build':['all-flown'],'owner-verify':['generation'],'owner-preview':['port','generation']}
  check(Object.hasOwn(keys,command))
  return parseArgs({args:process.argv.slice(3),options:Object.fromEntries(keys[command].map(k=>[k,
    {type:['all-flown','mapped'].includes(k)?'boolean':'string'}]))}).values
}
function input(file) {
  const local = relative(process.cwd(),resolve(file))
  check(!/^(dist|public|atlas|\.caelum|\.git|node_modules)(\/|$)/i.test(local),'FILE')
  return regular(file)
}
async function run() {
  const local=command?.startsWith('owner-')
  if (local) owner.isolated()
  let request
  const generation=command==='owner-build' ? start(()=>{
    request=owner.claim()
    return request.scope
  }) : command==='build' && start()
  try {
    const args = options()
    guard()
    const {aggregate,aggregateReviewed,profile,airports,carriers} = await import('./import.js')
    if (command === 'profile' || command === 'profile:local') {
      console.log(JSON.stringify(profile(input(args.input ?? '.private/input.csv'))))
      return
    }
    if (command==='owner-prepare') {
      owner.prepare(args)
      console.log('Review the request privately before supplying a grant')
      return
    }
    if (command==='owner-build') {
      const {data,receipt}=aggregateReviewed(request,now,args['all-flown'])
      const files=await render(data,request.base)
      const id=commit(files,request.base,generation,digest=>owner.seal(generation,receipt,digest))
      console.log('Owner SHA-256 '+id+' — verify locally with owner-verify')
      return
    }
    if (command === 'build') {
      const base = mount(args.base ?? '/')
      const spec = args.map ? JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(input(args.map))) : undefined
      const data = aggregate(input(args.input),{spec,attest:args['all-flown'],now})
      const files = await render(data,base)
      const id = commit(files,base,generation)
      console.log('Verified SHA-256 '+id+' — review locally with npm run preview')
      return
    }
    const port = Number(args.port ?? (command==='dev' ? 5173 : 4173))
    check(Number.isInteger(port) && port>=0 && port<=65535)
    if (command === 'dev') {
      const demo = aggregate(verifyDemo(regular('examples/demo.csv')),{now})
      serve({base:'/',files:await render(demo,'/')},port)
      return
    }
    if (args.generation!==undefined) check(args.generation,'REVIEW')
    const snapshot = verified(args.generation)
    check(snapshot.owner===local,'REVIEW')
    const authorize=tree=>validate(JSON.parse(tree.files['routes.json']),airports,
      local?owner.authorize(tree,carriers,args.generation):carriers)
    authorize(snapshot)
    console.log('Verified SHA-256 '+snapshot.id)
    if (command==='preview' || command==='owner-preview') serve(snapshot,port,authorize)
  } finally {
    if (generation) finish()
  }
}
run().catch(error=>{
  process.exitCode=1
  if (command === 'profile') return
  const code = Object.hasOwn(messages,error.message) ? error.message : 'INVALID'
  console.error(code+' — '+(messages[code] ?? 'Check local input, mapping and verified output'))
})
