import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const demoHash='9b3e6a3d278fa4c3f9253115a23356b716085365afc66d9f42ca476e94c898cc'
export function verifyDemo(bytes) {
  if (createHash('sha256').update(bytes).digest('hex')!==demoHash) throw new Error('INDEX')
  return bytes
}
export function guard() {
  if (!existsSync('.git')) return
  const git = (...args) => execFileSync('git', args, {encoding:'utf8',stdio:['ignore','pipe','ignore']})
  const paths = git('ls-files','-z').split('\0')
  for (const path of paths) {
    if (path === 'examples/demo.csv') {
      verifyDemo(execFileSync('git',['show',':examples/demo.csv'],{stdio:['ignore','pipe','ignore']}))
      continue
    }
    if (path === '.caelum-preview' || /^(public|dist|\.caelum|\.private)\/|\.(csv|tsv|xlsx|mapping\.json|log)$|(^|\/)\.env/i.test(path)) {
      throw new Error('INDEX')
    }
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { guard(); console.log('Index check passed') }
  catch { console.error('INDEX — review staged files locally before continuing'); process.exitCode=1 }
}
