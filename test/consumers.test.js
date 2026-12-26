import test from 'node:test'
import assert from 'node:assert/strict'
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,dirname} from 'node:path'
import {syncTarget} from '../lib/sync.js'
import {compile} from '../lib/build.js'
import {load,resolve} from '../lib/tokens.js'
import {waybarTheme} from '../adapters/gtk.js'

for (const [app,marker,output,artifact] of [
  ['website','index.html','assets/style.css','website.css'],
  ['waybar','config','theme.css','waybar/theme.css']
]) {
  test(app+' sync only owns the generated pair',t=>{
    const root=mkdtempSync(join(tmpdir(),'phosphene-'))
    t.after(()=>rmSync(root,{recursive:true,force:true}))
    const markerPath=join(root,marker)
    mkdirSync(dirname(markerPath),{recursive:true})
    writeFileSync(markerPath,'untouched')
    const {files}=compile()
    const sync=write=>syncTarget(files,app,{root,css:output,json:"colors.json"},write,join(root,'.state'))
    assert.equal(sync(false).differences.length,2)
    sync(true)
    assert.equal(readFileSync(join(root,output),'utf8'),files[artifact])
    assert.deepEqual(sync(false).differences,[])
    writeFileSync(join(root,output),'local change')
    assert.throws(()=>sync(true),/local edits/)
    assert.equal(readFileSync(markerPath,'utf8'),'untouched')
  })
}

test('consumer destinations stay under the configured root',()=>{
  const {files}=compile()
  for(const css of ['/outside.css','../outside.css','a/../../b.css','.git/hooks/x.css','wrong.json']) {
    assert.throws(()=>syncTarget(files,'website',{root:tmpdir(),css,json:'colors.json'},false),/relative/)
  }
})

test('website HTML, cards and browser styles receive the same colors',()=>{
  const {files}=compile()
  const web=JSON.parse(files['website.json'])
  for(const key of ['background','gold','link','heading','body','metadata','marker']) {
    assert(files['website.css'].includes('--ph-website-'+key+': '+web[key]+';'))
  }
})

test('changing a Waybar role leaves unrelated GTK uses of the same swatch intact',()=>{
  const entries=load()
  entries.get('waybar.connectedBluetooth').value='{palette.cyan}'
  const template=readFileSync('integrations/waybar/style.css.tmpl','utf8')
  const theme=waybarTheme(entries,resolve(entries),template)
  assert.match(theme,/#bluetooth.connected \{\s*color: @cyan;/)
  assert.match(theme,/#disk.low \{\s*color: @phosphor;/)
})
