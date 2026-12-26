import {readFileSync} from 'node:fs'

export function sessionTheme(values) {
  const read = name => readFileSync('integrations/session/'+name,'utf8')
  const colors = Object.fromEntries(Object.entries(values)
    .filter(([key])=>key.startsWith('session.'))
    .map(([key,color])=>[key.slice(8),color]))
  const family = values['typography.family']
  const css = read('gtklock.css.tmpl').replace(/\{\{(\w+)\}\}/g, (_,key)=>{
    if(key==='family') return family
    if(!Object.hasOwn(colors,key)) throw Error('Missing session color '+key)
    return colors[key]
  })
  const qml=read('sddm/Main.qml')
  for(const [,key] of qml.matchAll(/config\.(\w+)/g)) {
    if(key!=='fontFamily' && !Object.hasOwn(colors,key)) throw Error('Unknown SDDM color '+key)
  }
  const settings={...colors,fontFamily:family.split(',')[0].replaceAll('"','')}
  return {
    'session/gtklock.css':css,
    'session/sddm/Main.qml':qml,
    'session/sddm/metadata.desktop':read('sddm/metadata.desktop'),
    'session/sddm/theme.conf':'[General]\n'+Object.entries(settings).map(([k,v])=>k+'='+v+'\n').join('')
  }
}
