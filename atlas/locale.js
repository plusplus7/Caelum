// CSS :target decodes escapes. Match the raw fragment before the first paint,
// including navigation while the larger atlas bundle is still downloading.
{
  const bootLanguage=()=>{
    document.documentElement.lang=location.hash==='#zh-CN'?'zh-CN':'en'
  }
  bootLanguage()
  window.addEventListener('hashchange',bootLanguage)
  window.addEventListener('load',()=>window.removeEventListener('hashchange',bootLanguage),{once:true})
}
