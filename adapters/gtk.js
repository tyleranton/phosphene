// GTK color definitions for Waybar, not a general GTK theme.
export function waybar(v) {
  const rows=Object.entries(v).filter(([key,value])=>key.startsWith('waybar.') && String(value).startsWith('#'))
  return rows.map(([key,color])=>'@define-color ph_'+key.slice(7).replace(/[A-Z]/g,c=>'_'+c.toLowerCase())+' '+color+';').join('\n')+
    '\n@define-color ph_background alpha(@ph_base, '+v['waybar.opacity']+');\n'+
    '@define-color ph_critical_background alpha(@ph_critical_tint, '+v["waybar.criticalOpacity"]+');\n'
}

// Keep the consumer's existing GTK identifiers, including the brighter network blue.
export function waybarTheme(entries, values, source) {
  const names = new Map()
  for (const [,name,path] of source.matchAll(/@define-color (\w+)\s+\{\{(palette\.\w+)\}\}/g)) {
    names.set(path, name)
  }
  const css = source.replace(/\{\{(ref )?([\w.-]+)\}\}/g, (_,ref,path) => {
    if (!Object.hasOwn(values,path)) throw Error('Missing Waybar token '+path)
    if (!ref) return values[path]
    let target = path
    while (!names.has(target)) {
      const alias = entries.get(target).value
      if (typeof alias !== 'string') return values[path]
      target = alias.slice(1,-1)
    }
    return '@'+names.get(target)
  })
  if(css.includes('{{')) throw Error('Unresolved Waybar template')
  return css
}

function color(values,key) {
  const value=values[key]
  if(!/^#[a-f0-9]{6}$/.test(value)) throw Error('Expected GTK color '+key)
  return value
}

export function gtkStyles(values,source) {
  const css=source.replace(/\{\{(gtk\.\w+)\}\}/g,(_,key)=>color(values,key))
  if(css.includes('{{')) throw Error('Unresolved GTK template')
  return css
}

export function base16Scheme(values) {
  const scheme={}
  for(let i=0;i<16;i++) {
    const slot='base0'+i.toString(16).toUpperCase()
    scheme[slot]=color(values,'base16.'+slot).slice(1)
  }
  return JSON.stringify(scheme,null,2)+'\n'
}
