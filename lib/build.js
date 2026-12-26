import {obsidianTheme} from '../adapters/obsidian.js'
import {dirname} from 'node:path'
import {readFileSync, readdirSync, mkdirSync, writeFileSync} from 'node:fs'
import {load, resolve} from './tokens.js'
import {check} from './checks.js'
import {css,cssName} from '../adapters/css.js'
import {waybar,waybarTheme,gtkStyles,base16Scheme} from '../adapters/gtk.js'
import {sessionTheme} from '../adapters/session.js'
import {ghostty} from '../adapters/terminal.js'
const read = path=>readFileSync(path,'utf8')

export function compile() {
  const entries=load(), v=resolve(entries), rows=check(entries,v)
  const shared=css(v,['palette','text','semantic','surface','typography','spacing','radius'])
  const website=css(v,['website']).replace('}', '  --ph-website-selection: '+v['website.marker']+'52;\n}')
  const obsidian=css(v,['obsidian'])
  const components=['typography','controls','links'].map(k=>read('components/'+k+'.css')).join('\n')
  const style=shared+website+obsidian+css(v,['waybar','ghostty','gtk','session'])+components
  const preview=read('preview/index.html').replace('/* tokens */',()=>style)
    .replace('/* data */',()=> 'const tokens = '+JSON.stringify(v)+', checks = '+JSON.stringify(rows)+';')
  const defined=new Set(Object.keys(v).map(cssName))
  for(const [,key] of preview.matchAll(/var\((--ph-[\w-]+)/g)) {
    if (!defined.has(key)) throw Error('Unknown CSS token '+key)
  }
  const exportRoles = group => JSON.stringify(Object.fromEntries(Object.entries(v)
    .filter(([path])=>path.startsWith(group+"."))
    .map(([path,value])=>[path.slice(group.length+1),value])), null, 2)+"\n"
  const files={
    'gtk/base16.json':base16Scheme(v),
    'gtk/gtk3.css':gtkStyles(v,read('integrations/gtk/gtk3.css.tmpl')),
    'gtk/gtk4.css':gtkStyles(v,read('integrations/gtk/gtk4.css.tmpl')),
    "website.json":exportRoles("website"),
    "waybar/theme.css":waybarTheme(entries,v,read("integrations/waybar/style.css.tmpl")),
    "waybar/colors.json":exportRoles("waybar"),
    ...sessionTheme(v),
    ...obsidianTheme(entries,v),
    'phosphene.css':shared+components, 'website.css':website, 'obsidian.css':obsidian,
    'waybar.css':waybar(v), 'ghostty/Phosphene':ghostty(v), 'index.html':preview,
    'contrast.json': JSON.stringify(rows,null,2)+'\n'
  }
  for(const [file,body] of Object.entries(files)) {
    if(body.includes('undefined')) throw Error('Incomplete output '+file)
  }
  return {files,summary:entries.size+' tokens, '+rows.length+' contrast pairs'}
}

export function publish(files,write,dir='dist') {
  if(write) mkdirSync(dir,{recursive:true})
  for(const [file,body] of Object.entries(files)) {
    if(write) {
      mkdirSync(dirname(dir+"/"+file), {recursive:true})
      writeFileSync(dir+"/"+file,body)
    }
    else if(read(dir+'/'+file)!==body) throw Error('Stale '+file+'. Run phosphene build.')
  }
  const extra=readdirSync(dir,{recursive:true}).filter(name=>!Object.hasOwn(files,name) && !Object.keys(files).some(path=>path.startsWith(name+"/")))
  if(extra.length) throw Error('Unexpected output files: '+extra.join(', '))
}
