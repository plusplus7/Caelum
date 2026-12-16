// Served from memory only by the separate loopback viewer.
;(()=>{
  const panel=document.getElementById('local')
  const deadline=Number(panel.dataset.until)
  const demo=!deadline
  const text=(en,zh)=>document.documentElement.lang==='zh-CN'?zh:en
  function element(tag,parent=panel) {
    const node=document.createElement(tag)
    parent.append(node)
    return node
  }
  panel.style.cssText='display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;padding:12px 0;overflow-wrap:anywhere'
  const mode=element('strong'), clock=element('span'), form=element('div')
  const field=element('input',form), enter=element('button',form), status=element('span')
  status.setAttribute('role','status')
  field.type='password'
  // This temporary code has no account or form submission to save.
  field.autocomplete='one-time-code'
  enter.type='button'
  const correction=element('span')
  correction.setAttribute('aria-hidden','true')
  field.style.cssText='max-width:100%;min-height:44px;font:inherit'
  enter.style.textDecoration='underline'
  form.hidden=demo
  const fallback=()=>text(' For the verified number-free preview, follow the separate launch terminal instructions.',
    ' 如需已验证的无航班号预览，请按启动终端中的独立说明操作。')
  const states={
    ready:()=>'',checking:()=>text('Checking access, please wait','正在验证权限，请稍候'),
    locked:()=>text('Numbers hidden. Sign in again or use the number-free preview.','航班号已隐藏。请重新登录或使用无航班号预览。'),
    typo:()=>text('Incorrect sign-in code. Check the original launch terminal and try again.','登录码错误。请核对原启动终端中的登录码并重试。'),
    unavailable:()=>text('Numbers hidden. The owner server is unreachable.','航班号已隐藏。无法连接所有者服务器。')+fallback(),
    ended:()=>text('Numbers hidden. Start a new reviewed owner session.','航班号已隐藏。请重新审核并启动所有者会话。')+fallback(),
    failed:()=>text('Synthetic numbers unavailable.','模拟航班号不可用。')
  }
  let state='ready',credential='',epoch=0,controller,expiry,renew,queued=false,paused=false
  let ticker,probe,checkAgain,closed=false
  const shown=[]
  let exposed=[]
  function report(value) {
    state=value
    status.classList.toggle('sr',value==='checking')
    const label=states[value]()
    // One focus announcement, even on repeated rejection. Keep the visual
    // copy out of the competing live region.
    const typo=value==='typo'
    correction.hidden=!typo
    if (typo) correction.textContent=label
    const name=typo ? field.placeholder+'. '+label : field.placeholder
    if (field.getAttribute('aria-label')!==name) field.setAttribute('aria-label',name)
    if (status.textContent!==(typo?'':label)) status.textContent=typo?'':label
  }
  function countdown() {
    if (demo || closed) return
    const left=Math.max(0,Math.ceil((deadline-Date.now())/1000))
    const value=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
    const label=text(value+' remaining','剩余 '+value)+' · '+new Date(deadline).toISOString()
    if (label!==clock.textContent) clock.textContent=label
    if (!left) lock('ended')
  }
  function language() {
    mode.textContent=demo?text('Synthetic demo','模拟演示'):text('Owner','所有者')
    enter.textContent=text('Sign in','登录')
    field.placeholder=text('Local sign-in code','本机登录码')
    report(state)
    countdown()
  }
  function scrub() {
    ++epoch
    exposed=[]
    clearTimeout(expiry)
    clearTimeout(renew)
    controller?.abort()
    controller=null
    for (const {badge,target,original,label} of shown.splice(0)) {
      badge.remove()
      if (target.getAttribute('aria-label')===label) target.setAttribute('aria-label',original)
    }
  }
  function cancelCheck() {
    clearTimeout(checkAgain)
    probe?.abort()
    probe=null
  }
  function restoreFocus() {
    const active=document.activeElement
    if (active===document.body || active.closest('[hidden]')) document.getElementById('year').focus()
    else active.scrollIntoView({block:'nearest'})
  }
  function lock(reason) {
    if (closed) return
    scrub()
    cancelCheck()
    credential=field.value=''
    if (demo) { report('failed'); return }
    form.hidden=true
    if (reason==='locked' || reason==='typo') {
      report('checking')
      checkInstance(reason)
      return
    }
    closed=true
    clearInterval(ticker)
    clock.textContent=''
    clock.hidden=true
    report(reason)
    restoreFocus()
  }
  // A timeout is not proof that the original listener is still available.
  // Probe the verified, non-sensitive entry without sending a credential.
  async function checkInstance(next) {
    cancelCheck()
    if (closed || demo || !foreground()) return
    const attempt=probe=new AbortController()
    const timer=setTimeout(()=>attempt.abort(),1800)
    try {
      const response=await fetch('index.html',{cache:'no-store',redirect:'error',signal:attempt.signal})
      if (probe!==attempt) return
      if (!response.ok || !panel.dataset.instance ||
          response.headers.get('X-Atlas-Instance')!==panel.dataset.instance || Date.now()>=deadline) {
        lock('ended')
        return
      }
      if (next) {
        form.hidden=false
        report(next)
        if (next==='typo') field.focus()
        else restoreFocus()
      }
      checkAgain=setTimeout(()=>checkInstance(),2000)
    } catch {
      if (probe===attempt) lock('unavailable')
    } finally { clearTimeout(timer) }
  }
  const foreground=()=>demo || (!paused && document.visibilityState==='visible' && document.hasFocus())
  const current=id=>id===epoch && foreground() && (demo || (credential && Date.now()<deadline))
  // Panning text inside a ticket cannot reveal another ticket. Removing its
  // badge would widen the strip, clamping its native horizontal offset to zero.
  // Keep the existing lease only for an identical, already authorized view.
  function schedule(event) {
    if ((event?.type==='scroll' || event?.type==='pointerdown' && event.pointerType==='touch') &&
        event.target?.closest?.('.carrierStrip') && exposed.length && current(epoch) &&
        matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const live=presented()
      if (live.length===exposed.length && exposed.every(([n,key],i)=>live[i]===n && n.dataset.slot===key)) return
    }
    scrub()
    if (queued || !foreground() || (!demo && !credential)) return
    queued=true
    queueMicrotask(()=>{
      queued=false
      if (foreground() && (demo || credential)) present()
    })
  }
  async function request(headers,signal) {
    const response=await fetch('view',{method:'POST',cache:'no-store',signal,
      headers:{...headers,...(demo?{}:{Authorization:'Bearer '+credential})}})
    if (response.status===401) throw new Error('typo')
    if (!response.ok) throw new Error('denied')
    return response.json()
  }
  function elapsed(start,mono) {
    const wall=Date.now()-start,delta=performance.now()-mono
    return wall<0 || Math.abs(wall-delta)>1000 ? Infinity : Math.max(wall,delta)
  }
  function intersects(node) {
    const box=node.getBoundingClientRect()
    const view=window.visualViewport
    const x=view?.offsetLeft??0,y=view?.offsetTop??0
    let left=Math.max(x,box.left),top=Math.max(y,box.top)
    let right=Math.min(x+(view?.width??innerWidth),box.right)
    let bottom=Math.min(y+(view?.height??innerHeight),box.bottom)
    for (let parent=node.parentElement;parent;parent=parent.parentElement) {
      const style=getComputedStyle(parent)
      if (style.overflowX==='visible' && style.overflowY==='visible') continue
      const rect=parent.getBoundingClientRect()
      if (style.overflowX!=='visible') {
        left=Math.max(left,rect.left+parent.clientLeft)
        right=Math.min(right,rect.left+parent.clientLeft+parent.clientWidth)
      }
      if (style.overflowY!=='visible') {
        top=Math.max(top,rect.top+parent.clientTop)
        bottom=Math.min(bottom,rect.top+parent.clientTop+parent.clientHeight)
      }
    }
    return left<right && top<bottom
  }
  function presented() {
    const chooser=document.getElementById('chooser')
    return [...document.querySelectorAll('[data-slot]')].filter(n=>{
      if (!n.dataset.slot || n.closest('[hidden]')) return false
      if (demo) return true
      if (!chooser.hidden && !chooser.contains(n)) return false
      return n.id==='detail' || n===document.activeElement || intersects(n)
    })
  }
  async function present(heartbeat=false) {
    const id=epoch
    if (!current(id)) return
    const start=Date.now(), mono=performance.now()
    if (!heartbeat) {
      controller=new AbortController()
      if (!demo) expiry=setTimeout(()=>lock(Date.now()>=deadline?'ended':'locked'),Math.min(5000,deadline-start))
    }
    const {signal}=controller
    try {
      if (heartbeat) {
        const result=await request({'X-Live':'1'},signal)
        if (Object.keys(result).length) throw Error()
      } else {
        const targets=presented()
        const keys=[...new Set(targets.map(n=>Number(n.dataset.slot)))]
        if (!keys.length && demo) return
        if (!demo) report('checking')
        const result=await request(keys.length?{'X-Slots':JSON.stringify(keys)}:{'X-Live':'1'},signal)
        if (!current(id)) return
        if (keys.length) {
          const {rows,challenge}=result
          if (Object.keys(result).sort().join()!=='challenge,rows' || typeof challenge!=='string' ||
            !Array.isArray(rows) || rows.length!==keys.length) throw Error()
          for (const [i,row] of rows.entries()) {
            if (row.key!==keys[i] || !['key','key,number'].includes(Object.keys(row).sort().join()) ||
              ('number' in row && (typeof row.number!=='string' || !/^[A-Za-z0-9]{2} ?[0-9]{1,4}[A-Za-z]?$/.test(row.number)))) throw Error()
          }
          const ok=await request({'X-Confirm':challenge},signal)
          if (Object.keys(ok).length) throw Error()
          if (!current(id)) return
          if (elapsed(start,mono)>=5000) throw Error('timeout')
          const live=presented()
          if (live.length!==targets.length || live.some((n,i)=>targets[i]!==n)) return schedule()
          exposed=targets.map(n=>[n,n.dataset.slot])
          for (const n of targets) {
            const number=rows[keys.indexOf(Number(n.dataset.slot))].number
            if (!number) continue
            const detail=n.id==='detail'
            const target=detail?document.getElementById('close'):n
            const original=target.getAttribute('aria-label')
            const caption=text('Flight ','航班号 ')+number
            const label=original.replace(/( · (?:Copy |副本 ).*)?$/,(_,copy)=>' · '+caption+(copy??''))
            const badge=document.createElement(detail?'p':'strong')
            badge.textContent=n.closest('#list')?number:caption
            badge.className='caption'
            const parent=detail?document.getElementById('summary'):n.lastElementChild
            parent.append(badge)
            target.setAttribute('aria-label',label)
            shown.push({target,badge,original,label})
          }
        }
        report('ready')
      }
      if (!current(id) || demo) return
      const age=elapsed(start,mono)
      if (age>=5000) throw Error('timeout')
      clearTimeout(expiry)
      expiry=setTimeout(()=>lock(Date.now()>=deadline?'ended':'locked'),Math.min(5000-age,deadline-Date.now()))
      renew=setTimeout(()=>present(true),Math.max(0,2000-age))
    } catch (error) {
      if (id!==epoch) return
      if (error.message==='timeout' || error.message==='typo') lock(error.message==='typo'?'typo':'locked')
      else lock(error instanceof TypeError?'unavailable':'ended')
    }
  }
  field.onkeydown=e=>{
    if (e.key==='Enter' && !e.isComposing) {
      e.preventDefault()
      if (!e.repeat) enter.click()
    }
  }
  enter.onclick=()=>{
    if (closed || form.hidden || !field.value || Date.now()>=deadline) return
    cancelCheck()
    // Match the listener's 24-byte lowercase hex encoding exactly. Fetch
    // rejects non-ByteString headers and strips trailing ASCII whitespace.
    if (!/^[0-9a-f]{48}$/.test(field.value)) return lock('typo')
    credential=field.value
    field.value=''
    form.hidden=true
    document.getElementById('year').focus()
    schedule()
  }
  // Invalidate before focus or any application action can reuse an old name.
  for (const event of ['pointerdown','keydown','click','focus','change','input','popstate','hashchange']) {
    window.addEventListener(event,e=>{
      if (e.target!==window && panel.contains(e.target)) return
      schedule(e)
    },true)
  }
  const update=new MutationObserver(records=>{
    if (records.some(record=>record.attributeName==='lang')) language()
    schedule()
  })
  update.observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
  update.observe(document.getElementById('app'),{subtree:true,attributes:true,attributeFilter:['data-slot']})
  function suspend() {
    if (demo) return
    paused=true
    cancelCheck()
    field.value=''
    scrub()
  }
  function resume() {
    if (demo) return
    paused=false
    countdown()
    if (!credential && !closed) checkInstance(form.hidden?'locked':undefined)
    schedule()
  }
  window.addEventListener('blur',suspend)
  window.addEventListener('focus',resume)
  window.addEventListener('pagehide',suspend)
  window.addEventListener('pageshow',resume)
  document.addEventListener('freeze',suspend)
  document.addEventListener('resume',resume)
  document.addEventListener('visibilitychange',()=>document.hidden?suspend():resume())
  language()
  if (!demo) {
    if (!closed) ticker=setInterval(countdown,250)
    checkInstance()
    window.addEventListener('scroll',schedule,true)
    window.addEventListener('resize',schedule)
    window.visualViewport?.addEventListener('resize',schedule)
    window.visualViewport?.addEventListener('scroll',schedule)
    const layout=new ResizeObserver(schedule)
    for (const id of ['app','list','picks']) layout.observe(document.getElementById(id))
  }
  schedule()
})()
