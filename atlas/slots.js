import {check} from './schema.js'

// The projection is positional. Never infer a number from an adjacent occurrence.
export function checkSlots(data,slots) {
  check(Array.isArray(slots) && slots.length===data.groups.length)
  slots.forEach((group,i)=>{
    check(Array.isArray(group) && group.length===data.groups[i].count)
    let last=''
    for (const item of group) {
      check(item && Object.getPrototypeOf(item)===Object.prototype)
      const keys=Object.keys(item)
      if (!keys.length) {last=null; continue}
      const value=item.number
      check(keys.length===1 && keys[0]==='number' && typeof value==='string' &&
        /^[A-Za-z0-9]{2} ?[0-9]{1,4}[A-Za-z]?$/.test(value) && last!==null && last<=value)
      last=value
    }
  })
}
