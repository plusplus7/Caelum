// In-memory assembly only. The private writer owns destination and authority.
import {createHash} from 'node:crypto'
import {check} from '../atlas/schema.js'
import {checkSlots} from '../atlas/slots.js'
import {render} from './release.js'

const hash=bytes=>createHash('sha256').update(bytes).digest('base64')
const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const notice=`<aside id="privateNotice">
<p lang="zh-CN">私人副本 · 拥有此文件的任何人都能永久查看航班号，副本无法撤销。</p>
<p lang="en">Private copy · Anyone with this file can read flight numbers indefinitely. Copies cannot be revoked.</p>
</aside>
<section id="recoveryText">
<p lang="zh-CN">无法显示地图时，请离线使用 Safari 27.2 或 Firefox 153.9 ESR 打开完整的本地副本。如果没有完整副本，请重新申请审核并导出。</p>
<p lang="en">If the atlas does not open, open an intact local copy offline in Safari 27.2 or Firefox 153.9 ESR. If none remains, request a new approved export.</p>
</section>`

export async function offlineDocument(data,slots) {
  checkSlots(data,slots)
  const payload=Buffer.from(JSON.stringify({data,slots}))
  const files=await render(data,'/',false,true)
  const script=files['atlas.js'].toString().replaceAll('__PAYLOAD_HASH__',JSON.stringify(hash(payload)))
  const css=files['atlas.css'].toString()+`
#privateNotice,#recoveryText{margin-top:14px;padding:10px 14px;background:#f1e7d5;border-left:3px solid #944826;font-size:14px;overflow-wrap:anywhere}
#privateNotice p+p,#recoveryText p+p{margin-top:4px}
#licenses{overflow-wrap:anywhere;margin-bottom:18px}
#licenses pre{white-space:pre-wrap}
#licenses summary{cursor:pointer;padding-block:10px}`
  check(!/<\/script/i.test(script) && !/<\/style/i.test(css))
  // WebKit adds this exact attribute to its native select control.
  const selectStyle=hash('text-overflow:inherit')
  const csp=`default-src 'none'; script-src 'sha256-${hash(script)}'; style-src 'sha256-${hash(css)}'; style-src-attr 'unsafe-hashes' 'sha256-${selectStyle}'; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'`
  const shell=files['index.html'].toString().split('<body>')[1].split('<script')[0]
    .replace(/<a href="\/notices.txt".*?<\/a>/,'')
  const licenses=escape(files['notices.txt'].toString())
  return Buffer.from(`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Caelum · 飞行地图</title><style>${css}</style></head>
<body>${notice}<div id="privateView" hidden>${shell}
<details id="licenses"><summary data-zh="数据与许可">Data &amp; licenses</summary><pre>${licenses}</pre></details></div>
<div id="payload" hidden>${payload.toString('base64')}</div>
<script>${script}</script></body></html>`)
}

// Invoked over private pipes by the writer after claiming an approval.
export async function assemble() {
  const {historicalProjection}=await import('./import.js')
  const parts=[]
  for await (const part of process.stdin) parts.push(part)
  const {csv,plan,mapping,pairs,cutoff,attest}=JSON.parse(Buffer.concat(parts))
  const {data,slots}=historicalProjection(Buffer.from(csv,'base64'),plan,mapping??undefined,pairs,cutoff,attest)
  process.stdout.write(await offlineDocument(data,slots))
}
