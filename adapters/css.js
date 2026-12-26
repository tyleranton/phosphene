export const cssName = path => '--ph-'+path.replaceAll('.','-').replace(/[A-Z]/g,c=>'-'+c.toLowerCase())
export function css(values, groups) {
  const rows=Object.entries(values).filter(([key])=>groups.includes(key.split('.')[0]))
  const names=new Set()
  return ':root {\n'+rows.map(([key,value])=>{
    const name=cssName(key)
    if(names.has(name)) throw Error('Duplicate CSS variable '+name)
    names.add(name)
    return '  '+name+': '+value+';'
  }).join('\n')+'\n}\n'
}
