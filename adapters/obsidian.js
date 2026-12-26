import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const read = name => readFileSync('integrations/obsidian/' + name, 'utf8')
const template = () => ['variables','editor','workspace','diagrams']
  .map(name => read(name + '.css.tmpl')).join('')

// Resolve through token names so equally colored roles can diverge later.
export function obsidianTheme(entries, values) {
  const source = template()
  const names = new Map()
  for (const [,name,path] of source.matchAll(/(--ph-[\w-]+): \{\{(palette\.\w+)\}\};/g)) {
    names.set(path, name)
  }
  const css = source.replace(/\{\{(?:(ref|em|rgb) )?([\w.-]+)\}\}/g, (_,format,path) => {
    assert(Object.hasOwn(values,path), 'Missing Obsidian token ' + path)
    const value = values[path]
    if (!format) return value
    // Headings scale with the editor's font preference, not the app root.
    if (format === 'em') {
      assert(value.endsWith('rem'), 'Expected rem for '+path)
      return value.replace(/rem$/, 'em')
    }
    assert(entries.get(path).type === 'color', 'Expected color for '+path)
    if (format === 'rgb') return value.slice(1).match(/../g).map(c=>parseInt(c,16)).join(', ')
    let target = path
    while (!names.has(target)) {
      const alias = entries.get(target).value
      if (typeof alias !== 'string') return value
      target = alias.slice(1,-1)
    }
    return 'var(' + names.get(target) + ')'
  })
  assert(!css.includes('{{'), 'Unresolved Obsidian template')
  for (const [,name] of css.matchAll(/var\((--ph-[\w-]+)\)/g)) {
    assert(css.includes(name+':'), 'Unknown Obsidian variable '+name)
  }
  const manifest = read('manifest.json')
  assert.equal(JSON.parse(manifest).name,'Phosphene')
  return {'obsidian/theme.css':css, 'obsidian/manifest.json':manifest}
}
