// Only generated fixtures, in a disposable non-Git root with real loopback checks.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {openOwner} from '../bin/numbers.js'
import {fixture,sandbox} from './synthetic.js'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME})
const cleanup=sandbox()
async function run(chooser,zh) {
  fixture(['Z0 0123A','Z0 0124A'],{carrier:'North Pacific Cargo',base:chooser?'/flights/':'/'})
  const session=await openOwner([])
  const p=await browser.newPage({viewport:{width:320,height:812},hasTouch:true})
  const q=s=>p.locator(s)
  const area=chooser?'#chooser':'.ledger'
  const row=q(area+' .ticket').first(), strip=row.locator('.carrierStrip')
  const badge=row.locator('.caption'), pause=q(area+' .pauseCarrier')
  let renewals=0,disclosures=0
  p.on('request',r=>{
    if(r.headers()['x-live']) renewals++
    if(r.headers()['x-slots']) disclosures++
  })
  p.setDefaultTimeout(6000)
  try {
    await p.clock.install({time:new Date(session.deadline-120000)})
    await p.goto(session.url+(zh?'#zh-CN':''))
    await q('#local input').fill(session.secret)
    await q('#local input').press('Enter')
    await q('#list button').first().press('Enter')
    await q('#summary .caption').waitFor()
    if (chooser) {
      await q('#flat').click()
      const point=await q('#map').evaluate(c=>{
        const w=c.clientWidth,h=c.clientHeight,k=Math.min((w-28)/360,(h-106)/180)
        return {x:w/2+103.99*k,y:h/2+11-1.36*k}
      })
      await q('#map').tap({position:point})
    }
    await pause.scrollIntoViewIfNeeded()
    await badge.waitFor()
    await pause.focus()
    await p.waitForTimeout(300)
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.waitForTimeout(150)
    const retained=await pause.evaluate(n=>{
      const b=n.getBoundingClientRect()
      return n===document.activeElement && b.width>0 && b.top>=0 && b.bottom<=innerHeight &&
        getComputedStyle(n).visibility==='visible' && getComputedStyle(n).outlineStyle!=='none'
    })
    console.log(area,zh?'zh':'en','retained pause focus',retained)
    assert(retained)
    await p.keyboard.press('Shift+Tab')
    assert(await p.evaluate(()=>document.activeElement.id===(document.querySelector('#chooser').hidden?'home':'cancel')))
    await p.emulateMedia({reducedMotion:'no-preference'})
    await pause.focus()
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.keyboard.press('Tab')
    assert(await p.evaluate(()=>document.activeElement===(document.querySelector('#chooser').hidden?
      document.querySelector('#close'):document.querySelector('#picks button'))))
    await row.focus()
    await strip.scrollIntoViewIfNeeded()
    await badge.waitFor()
    await p.waitForTimeout(350)
    const start=await badge.boundingBox()
    const box=await strip.boundingBox()
    const initial=await strip.evaluate(n=>({
      max:n.scrollWidth-n.clientWidth,
      width:n.scrollWidth,room:n.clientWidth+n.parentElement.querySelector('.caption').offsetWidth
    }))
    assert(initial.max>0 && initial.width<=initial.room,JSON.stringify(initial))
    const cdp=await p.context().newCDPSession(p)
    const reads=disclosures,beats=renewals
    const touch=(type,dx)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:
      [{x:box.x+box.width-6-dx,y:box.y+box.height/2}]})
    await touch('touchStart',0)
    for(let i=1;i<=8;i++) await touch('touchMove',i*(box.width-12)/8)
    await touch('touchEnd',0)
    await p.waitForTimeout(450)
    const atEnd=()=>strip.evaluate(n=>n.scrollWidth-n.clientWidth>0 &&
      n.scrollLeft>=n.scrollWidth-n.clientWidth-1 && !n.getAnimations({subtree:true}).length)
    console.log(area,zh?'zh':'en','touch end',await strip.evaluate(n=>[n.scrollLeft,n.scrollWidth-n.clientWidth]))
    assert(await atEnd())
    await p.clock.runFor(2400)
    await p.waitForTimeout(300)
    assert(renewals>beats)
    assert.equal(disclosures,reads)
    assert(await atEnd())
    assert.deepEqual(await badge.boundingBox(),start)
    assert(await row.evaluate(n=>n===document.activeElement))
    assert.equal(await q('#list .ticket').first().getAttribute('aria-pressed'),'true')
    assert.equal(await badge.innerText(),(chooser?(zh?'航班号 ':'Flight '):'')+'Z0 0123A')
    if (zh) await p.clock.fastForward(130000)
    else {
      fs.unlinkSync('.private/numbers.json')
      await p.clock.runFor(2500)
    }
    await p.waitForFunction(()=>!document.querySelector('.caption'))
    assert(!/Z0 012/.test(await p.locator('body').ariaSnapshot()))
    assert(!/Z0 012/.test(await p.content()))
    console.log('PASS',area,zh?'zh expiry':'en revocation')
  } finally {session.revoke();await p.close()}
}
try {
  for(const chooser of [false,true]) for(const zh of [false,true]) await run(chooser,zh)
} finally {await browser.close();cleanup()}
