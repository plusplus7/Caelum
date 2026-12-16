// A network-disabled reader container reaches only its own disposable owner
// listener. Forward requests over anonymous pipes, never via a published port.
import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {request} from 'node:http'
import {openOwner} from '../bin/numbers.js'
import {sandbox,fixture} from './synthetic.js'
import assert from 'node:assert/strict'

const [reader,lang]=process.argv.slice(2)
assert(/^[a-f0-9]{64}$/.test(reader) && ['en','zh-CN'].includes(lang))
const cleanup=sandbox()
let session,child
try {
  fixture(['NH007'])
  session=await openOwner([])
  const url=new URL(session.url)
  child=spawn('docker',['exec','-i','-e','LOCAL_READER=code','-e','PAGING='+lang,
    reader,'sh','-ec',`
      mkdir -p output
      mkfifo output/orca-debug.log
      python3 test/dispatch.py </dev/null &
      exec /opt/atlas-reader/start python3 test/speech.py`],{stdio:['pipe','pipe','ignore']})
  const exit=new Promise(resolve=>child.once('exit',resolve))
  child.stdin.write(JSON.stringify([url.port,session.secret])+'\n')
  let wrong=0,accepted=0,confirmed=0,samples
  for await (const line of createInterface({input:child.stdout})) {
    if (!line.startsWith('[')) continue
    const [method,path,headers]=JSON.parse(line)
    if (method==='verified') {
      assert(!samples && Array.isArray(path) && path.length===3 &&
        path.every(n=>Number.isSafeInteger(n) && n>3200 && n<=160000))
      samples=path
      continue
    }
    if (headers.authorization) {
      assert(['correct','wrong'].includes(headers.authorization))
      const wrongCode=session.secret==='0'.repeat(48)?'1'.repeat(48):'0'.repeat(48)
      headers.authorization='Bearer '+(headers.authorization==='correct'?session.secret:wrongCode)
    }
    assert(['GET','POST'].includes(method) && /^\/[a-z.]*$/.test(path))
    const response=await new Promise((resolve,reject)=>{
      request(url,{method,path,headers},resolve).on('error',reject).end()
    })
    const {statusCode,headers:fields}=response
    if (path==='/') assert(fields['content-security-policy'].includes("form-action 'none'"))
    if (method==='POST') {
      if (statusCode===401) wrong++
      else if (statusCode===200) {
        accepted++
        if (headers['x-confirm']) confirmed++
      }
    }
    const chunks=[]
    for await (const chunk of response) chunks.push(chunk)
    child.stdin.write(JSON.stringify([statusCode,fields,Buffer.concat(chunks).toString('base64')])+'\n')
  }
  assert.equal(await exit,0)
  assert(wrong && accepted && confirmed && samples)
  console.log(lang,'three corrections, active samples',...samples,'no prompt, rejection and confirmation verified')
} catch {
  console.error('Isolated reader verification failed')
  process.exitCode=1
} finally {
  child?.kill()
  session?.revoke()
  cleanup()
}
