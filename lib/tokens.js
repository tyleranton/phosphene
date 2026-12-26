import { readFileSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'

// DTCG subset used here. Flatten groups while inheriting their types.
export function load(root = 'tokens') {
  const entries = new Map()
  function visit(item, path, inherited) {
    const type = item.$type ?? inherited
    if ('$value' in item) {
      assert(!entries.has(path), 'Duplicate token ' + path)
      entries.set(path, { type, value: item.$value })
      return
    }
    for (const [key, child] of Object.entries(item)) {
      if (key.startsWith('$')) continue
      assert(/^[a-zA-Z][\w-]*$/.test(key), 'Invalid key ' + key)
      visit(child, path ? path + '.' + key : key, type)
    }
  }
  for (const file of readdirSync(root, { recursive: true }).sort()) {
    if (file.endsWith('.tokens.json')) visit(JSON.parse(readFileSync(root+'/'+file, 'utf8')), '')
  }
  return entries
}

function literal(type, v, path) {
  switch (type) {
    case 'color': {
      assert(v.colorSpace === 'srgb' && v.components.length === 3 && (v.alpha ?? 1) === 1, path)
      const hex = '#' + v.components.map(c => {
        assert(Number.isFinite(c) && c >= 0 && c <= 1, path)
        return Math.round(c*255).toString(16).padStart(2,'0')
      }).join('')
      if (v.hex) assert.equal(hex, v.hex.toLowerCase(), 'Stale fallback for '+path)
      return hex
    }
    case 'dimension':
      assert(['px','rem'].includes(v.unit) && Number.isFinite(v.value) && v.value>=0, path)
      return v.value + v.unit
    case 'fontFamily':
      assert(Array.isArray(v) && v.length && v.every(name=>/^[\w -]+$/.test(name)), path)
      return v.map(name=>name.includes(' ')?JSON.stringify(name):name).join(', ')
    case 'fontWeight':
      assert(Number.isInteger(v) && v>=1 && v<=1000, path)
      return v
    case 'number':
      assert(Number.isFinite(v), path)
      return v
    default: throw Error('Unsupported type for '+path)
  }
}

export function resolve(entries) {
  const result = Object.create(null)
  function read(path, stack=[]) {
    if (path in result) return result[path]
    assert(!stack.includes(path), 'Cycle: '+[...stack,path].join(' -> '))
    const token = entries.get(path)
    assert(token, 'Missing token '+path)
    const { type, value } = token
    const ref = typeof value === 'string' && value.match(/^\{([^{}]+)\}$/)
    if (!ref) return result[path] = literal(type, value, path)
    const resolved = read(ref[1], [...stack,path])
    assert.equal(entries.get(ref[1]).type,type,'Type mismatch at '+path)
    return result[path] = resolved
  }
  for (const path of entries.keys()) read(path)
  return result
}
