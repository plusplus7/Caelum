// Only canonical public codes enter this table. Fallback colours may repeat.
const fixed={
  NZ:'#ffca69', NH:'#76cbff', SQ:'#ff9d86', CX:'#f3a7d3',
  QF:'#83e5c4', BA:'#c9b4ff', UA:'#dceb82', '-':'#d2dde5'
}
const fallback=['#9cdef9','#fdb59c','#bee7a3','#d5bcff','#ffe08c','#8de5db','#ffb3d0']
export function carrierColor(code) {
  return fixed[code] ?? fallback[(code.charCodeAt(0)*31+code.charCodeAt(1))%fallback.length]
}

export const ink='#0a2530', ivory='#fffdf0'
export function routeColor(code,muted) {
  const hex=carrierColor(code)
  // Opaque muted ink prevents coincident paths accumulating opacity.
  if (!muted) return hex
  return '#'+[1,3,5].map((i,k)=>Math.round(
    parseInt(hex.slice(i,i+2),16)*.65+[102,135,145][k]*.35
  ).toString(16).padStart(2,'0')).join('')
}
