// Real disposable numbered listeners. No external URL or existing owner input.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {createRequire} from 'node:module'
import {openOwner} from '../bin/numbers.js'
import {fixture,sandbox} from './synthetic.js'

const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({executablePath:process.env.CHROME})
const cleanup=sandbox()
const canary=/NH7[0-9]{3}Z/
const numbers=Array.from({length:36},(_,i)=>'NH'+(7000+i)+'Z')

async function clean(p) {
  assert(!canary.test(await p.content()))
  assert(!canary.test(await p.locator('body').ariaSnapshot()))
}
async function scope(p,requests) {
  await p.waitForTimeout(200)
  const {expected,delivered}=await p.evaluate(()=>{
    const dialog=!document.querySelector('#chooser').hidden
    const expected=[],delivered=[]
    for (const el of document.querySelectorAll('[data-slot]')) {
      const key=+el.dataset.slot
      const badge=el.querySelector('.caption')
      const target=el.id==='detail'?document.querySelector('#close'):el
      const label=target.getAttribute('aria-label')??''
      if (badge) {
        if (!label.includes(badge.textContent.split(' ').at(-1))) throw Error('missing accessible number')
        delivered.push(key)
      } else if (/NH7[0-9]{3}Z/.test(label)) throw Error('unpresented number')
      if (el.closest('[hidden]') || dialog && !el.closest('#chooser')) continue
      const rect=el.getBoundingClientRect()
      const list=el.closest('ol')
      const clip=list?.getBoundingClientRect()
      if (el.id==='detail'||el===document.activeElement ||
          Math.max(0,rect.top,clip.top)<Math.min(innerHeight,rect.bottom,clip.bottom)) expected.push(key)
    }
    return {expected,delivered}
  })
  assert.deepEqual(delivered,expected)
  const keys=[...new Set(expected)]
  assert(keys.length<32)
  if(keys.length) assert.deepEqual(requests.at(-1),keys)
  assert(requests.every(r=>r.length<32))
}

async function exercise(base,lang,action,width=320) {
  fixture(numbers,{base,mapped:!!lang})
  const session=await openOwner([])
  const p=await browser.newPage({viewport:{width,height:812},hasTouch:true})
  p.setDefaultTimeout(6000)
  const q=s=>p.locator(s)
  const requests=[]
  let posts=0, probes=0, unsafe=false
  p.on('request',r=>{
    if (r.method()==='POST') posts++
    if (r.url().endsWith('/index.html')) {
      probes++
      unsafe ||= !!r.headers().authorization
    }
    const slots=r.headers()['x-slots']
    if (slots) requests.push(JSON.parse(slots))
  })
  try {
    await p.clock.install({time:new Date(session.deadline-60000)})
    await p.goto(session.url+lang)
    await q('#year').waitFor()
    const field=q('#local input')
    assert(await field.evaluate(n=>n.type==='password' && n.autocomplete==='one-time-code' && !n.form))
    const login=async (code,keyboard=false)=>{
      await field.fill(code)
      if (keyboard) await field.press('Enter')
      else await q('#local button').click()
      await p.waitForTimeout(220)
    }
    if (action.startsWith('probe')) {
      let release
      const gate=new Promise(resolve=>{release=resolve})
      await p.route('**/index.html',async route=>{
        await gate
        await route.continue().catch(()=>{})
      })
      await login('Ａ'.repeat(48))
      assert(!await q('#local input').isVisible())
      if (action==='probe-stop') session.revoke()
      else await p.clock.fastForward(action==='probe-expire'?120000:1900)
      release()
      await p.waitForFunction(()=>document.querySelector('#local span').hidden)
      assert.equal(posts,0)
      assert(!unsafe && !await q('#local input').isVisible())
      assert.match(await q('#local').innerText(),lang?/启动终端/:/launch terminal/)
      assert(await q('#year').evaluate(n=>document.activeElement===n))
      await clean(p)
      return
    }
    if (action==='timeout') {
      // NFKC or trimming would turn these malformed values into a valid code.
      const fullwidth=String.fromCharCode(session.secret.charCodeAt(0)+0xfee0)+session.secret.slice(1)
      const correction=async()=>{
        assert(await field.evaluate(n=>{
          const b=n.getBoundingClientRect()
          return document.activeElement===n && !n.value && b.top>=0 && b.bottom<=innerHeight &&
            b.left>=0 && b.right<=innerWidth && getComputedStyle(n).outlineStyle!=='none'
        }))
        assert.match(await field.getAttribute('aria-label'),lang?/登录码错误。请核对原启动终端中的登录码并重试/:/Incorrect sign-in code. Check the original launch terminal and try again/)
      }
      let keyboard=true
      for (const value of [fullwidth,fullwidth,' '+session.secret,session.secret+' ', 'mistyped']) {
        const before=probes
        await login(value,keyboard)
        keyboard=!keyboard
        assert.match(await q('#local').innerText(),lang?/登录码错误/:/Incorrect/)
        await correction()
        assert(probes>before && !unsafe)
        assert.equal(posts,0)
        await clean(p)
      }
      await login((session.secret[0]==='0'?'1':'0')+session.secret.slice(1))
      assert(posts>0)
      await correction()
      assert.match(await q('#local').innerText(),lang?/登录码错误/:/Incorrect/)
      await clean(p)
    }
    await login(session.secret,action==='timeout')
    if (width===320) {
      assert.equal(requests.length,0)
      await clean(p)
    }
    const first=q('#list button').first()
    await first.scrollIntoViewIfNeeded()
    await scope(p,requests)
    if (action==='scroll') {
      // A delayed payload for a previous scroll position must never reappear.
      let deliver
      const gate=new Promise(resolve=>{deliver=resolve})
      let held=false
      await p.route('**/view',async route=>{
        if (!held && route.request().headers()['x-slots']) {
          held=true
          const response=await route.fetch()
          await gate
          await route.fulfill({response}).catch(()=>{})
        } else await route.continue()
      })
      await q('#list button').nth(10).scrollIntoViewIfNeeded()
      await p.waitForTimeout(120)
      assert(held)
      await q('#list button').nth(18).scrollIntoViewIfNeeded()
      await scope(p,requests)
      deliver()
      await scope(p,requests)
      await first.evaluate(n=>n.focus({preventScroll:true}))
      await scope(p,requests)
      assert(requests.at(-1).includes(0))
      await q('#flat').click()
      const point=await q('#map').evaluate(c=>{
        const w=c.clientWidth,h=c.clientHeight,small=w<550
        const k=Math.min((w-(small?28:48))/360,(h-(small?106:48))/180)
        return {x:w/2+103.99*k,y:h/2+(small?11:0)-1.36*k}
      })
      await q('#map').tap({position:point})
      await q('#chooser').waitFor()
      await scope(p,requests)
      assert.equal(await q('#list .caption').count(),0)
      await q('#picks button').nth(14).scrollIntoViewIfNeeded()
      await scope(p,requests)
      fs.unlinkSync('.private/numbers.json')
      await q('#picks button').nth(26).scrollIntoViewIfNeeded()
      await p.waitForTimeout(350)
      await clean(p)
      return
    }
    await first.press('Enter')
    await q('#summary .caption').waitFor()
    if (action==='timeout') {
      let release
      const gate=new Promise(r=>{release=r})
      await p.route('**/view',async route=>{
        const response=await route.fetch()
        await gate
        await route.fulfill({response}).catch(()=>{})
      },{times:1})
      await p.clock.runFor(5100)
      await q('#local input').waitFor()
      release()
      await clean(p)
      assert.match(await q('#local').innerText(),lang?/重新登录/:/Sign in again/)
      await login(session.secret)
      await q('#summary .caption').waitFor()
    }
    if(action==='expiry') await p.clock.fastForward(120000)
    else session.revoke()
    await p.waitForFunction(()=>document.querySelector('#local input').parentElement.hidden &&
      !document.querySelector('#local span').textContent)
    await clean(p)
    const message=await q('#local').innerText()
    assert.match(message,lang?/启动终端/:/launch terminal/)
    assert.match(message,action==='expiry'?lang?/重新审核/:/new reviewed/:lang?/无法连接/:/unreachable/)
    assert.doesNotMatch(message,/remaining|剩余|Sign in again|重新登录/)
    assert(await p.evaluate(()=>{
      const el=document.activeElement,box=el.getBoundingClientRect()
      return ['close','year'].includes(el.id)&&box.top>=0&&box.bottom<=innerHeight
    }))
    await q('#list button').nth(2).press('Enter')
    assert.equal(await q('#list button').nth(2).getAttribute('aria-pressed'),'true')
    await clean(p)
    await q('#language').click()
    await clean(p)
    assert(!await q('#local input').isVisible())
  } finally { session.revoke();await p.close() }
}
try {
  for(const base of ['/','/flights/']) for(const lang of ['','#zh-CN']) {
    for(const action of ['shutdown','timeout','expiry','scroll','probe-stop','probe-hang','probe-expire']) {
      console.log(base,lang||'en',action)
      await exercise(base,lang,action)
    }
    await exercise(base,lang,'scroll',1360)
  }
  console.log('PASS 32 recovery and disclosure cases')
} finally { await browser.close();cleanup() }
