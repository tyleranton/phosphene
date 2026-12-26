import assert from 'node:assert/strict'

function rgb(hex) {
  assert(/^#[a-f0-9]{6}$/.test(hex), 'Expected an sRGB color, got '+hex)
  return hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255)
}
function luminance(hex) {
  return rgb(hex).reduce((sum,c,i)=>sum+[.2126,.7152,.0722][i]*
    (c<=.04045?c/12.92:((c+.055)/1.055)**2.4),0)
}
export function contrast(a,b) {
  const x=luminance(a),y=luminance(b)
  return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
function composite(fg,bg,opacity) {
  const base=rgb(bg)
  return '#'+rgb(fg).map((c,i)=>Math.round(255*(opacity*c+(1-opacity)*base[i])).toString(16).padStart(2,'0')).join('')
}

export function check(entries,v) {
  for(const [name,parent] of Object.entries({activeTab:'note',breadcrumbs:'note',topBar:'sidebar',ribbon:'sidebar'}))
    assert.equal(entries.get('obsidian.'+name)?.value,'{obsidian.'+parent+'}',name+' must follow '+parent)
  assert(luminance(v['obsidian.note'])<luminance(v['obsidian.sidebar']),'Keep the note darker than the sidebar')
  assert.equal(v['website.background'],v['palette.void'],'Preserve the website canvas')
  assert.equal(new Set(['internalLink','externalLink','unresolvedLink'].map(k=>v['obsidian.'+k])).size,3,'Distinct link colors')
  const rows=[]
  function pair(fg,bg,min=4.5,background=v[bg]) {
    const ratio=contrast(v[fg],background)
    assert(ratio>=min,fg+' on '+bg+' is '+ratio.toFixed(3)+' below '+min)
    rows.push({fg,bg,ratio,min,background})
  }
  for(const key of ['body','heading','metadata','link']) pair('website.'+key,'website.background')
  pair('website.focus','website.background',3)
  for(const key of ['text.body','text.strong','obsidian.internalLink','obsidian.externalLink','obsidian.unresolvedLink']) pair(key,'obsidian.note')
  for(const bg of ['sidebar','hover','selection']) {
    pair('obsidian.navigation','obsidian.'+bg)
    pair('obsidian.focus','obsidian.'+bg,3)
  }
  pair('obsidian.status','obsidian.statusBackground')
  pair('semantic.link','obsidian.selection')
  pair('ghostty.foreground','ghostty.background')
  pair('ghostty.selection-foreground','ghostty.selection-background')
  const minimum=v['ghostty.minimum-contrast']
  assert(minimum>=1 && minimum<=21,'Invalid Ghostty minimum contrast')
  pair('ghostty.cursor-text','ghostty.cursor-color')
  pair('ghostty.cursor-color','ghostty.background',3)
  // ANSI black is used as text on bright labels and as a background.
  pair('ghostty.ansi0','ghostty.ansi11')
  pair('ghostty.ansi15','ghostty.ansi0')
  for(let i=1;i<16;i++) pair('ghostty.ansi'+i,'ghostty.background')
  for(const role of ['content','chrome','raised']) {
    for(const text of ['body','secondary']) pair('gtk.'+text,'gtk.'+role)
    pair('gtk.focus','gtk.'+role,3)
  }
  pair('gtk.selectedText','gtk.selection')
  pair('gtk.accentText','gtk.accent')
  pair('gtk.accent','gtk.content',3)
  pair('gtk.link','gtk.content')
  pair('gtk.warning','gtk.content')
  for(const role of ['heading','body','secondary','accent','warning','error']) pair('session.'+role,'session.panel')
  pair('session.heading','session.field')
  pair('session.accent','session.selected')
  pair('session.canvas','session.active')
  for(const role of ['border','focus','active']) pair('session.'+role,'session.panel',3)
  const opacity=v['waybar.opacity']
  const tint=v["waybar.criticalOpacity"]
  assert(tint>=0 && tint<=1,"Invalid tint opacity")
  assert(opacity>=0 && opacity<=1,'Invalid bar opacity')
  // White wallpaper gives the lightest possible background under this dark bar.
  const base=composite(v['waybar.base'],'#ffffff',opacity)
  for(const name of ['tasks','emptyTasks','idleCpu','lowUsage','mediumUsage','highUsage','criticalUsage','connectedBluetooth','network','workspace','emptyWorkspace','clock','disabled','disconnected']) {
    const critical=name==='criticalUsage'
    pair('waybar.'+name,critical?'critical tint':'bar over white',4.5,critical?composite(v["waybar.criticalTint"],base,tint):base)
  }
  return rows
}
