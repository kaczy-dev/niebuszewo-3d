import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { lstat, open, readdir } from 'node:fs/promises'
import { delimiter, join, resolve } from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const root = fileURLToPath(new URL('../', import.meta.url))
const publicDir = join(root, 'public')
const localBpy = resolve(root, '../../work/bpy')
const run = promisify(execFile)
const inputSchema = { type: 'object', properties: {}, additionalProperties: false }
const tools = [
  { name: 'inspect_glb', description: 'Read mesh statistics for all local public/*.glb files.', inputSchema,
    annotations: { readOnlyHint: true, openWorldHint: false } },
  { name: 'rebuild_bike', description: 'Run the project Blender script assets/bike.py and overwrite the exported bike model.', inputSchema,
    annotations: { readOnlyHint: false, destructiveHint: true, openWorldHint: false } }
]

async function stats(name) {
  const file = await open(join(publicDir, name), 'r')
  try {
    const { size } = await file.stat()
    const header = Buffer.alloc(20)
    const { bytesRead } = await file.read(header, 0, 20, 0)
    const length = header.readUInt32LE(12)
    if (bytesRead !== 20 || header.toString('ascii', 0, 4) !== 'glTF' ||
        header.readUInt32LE(4) !== 2 || header.readUInt32LE(8) !== size ||
        header.toString('ascii', 16, 20) !== 'JSON' || length > size - 20 || length > 16 * 1024 * 1024)
      throw new Error('Invalid GLB 2.0 header or JSON chunk larger than 16 MiB')
    const chunk = Buffer.alloc(length)
    if ((await file.read(chunk, 0, length, 20)).bytesRead !== length) throw new Error('Truncated JSON chunk')
    const gltf = JSON.parse(chunk.toString('utf8'))
    let triangles = 0, primitives = 0
    for (const mesh of gltf.meshes ?? []) for (const p of mesh.primitives) {
      primitives++
      const count = gltf.accessors[p.indices ?? p.attributes.POSITION].count
      if (!Number.isSafeInteger(count) || count < 0) throw new Error('Invalid accessor count')
      if ((p.mode ?? 4) === 4) triangles += Math.floor(count / 3)
      if (p.mode === 5 || p.mode === 6) triangles += Math.max(0, count - 2)
    }
    return { name, bytes: size, meshes: gltf.meshes?.length ?? 0, primitives, triangles,
      materials: gltf.materials?.length ?? 0, nodes: gltf.nodes?.length ?? 0, animations: gltf.animations?.length ?? 0 }
  } finally { await file.close() }
}

async function inspect() {
  if (!(await lstat(publicDir)).isDirectory()) throw new Error('Expected local public directory')
  const files = []
  for (const entry of await readdir(publicDir, { withFileTypes: true })) {
    if (!entry.isFile() || !/\.glb$/i.test(entry.name)) continue
    try { files.push(await stats(entry.name)) }
    catch (error) { files.push({ name: entry.name, error: error.message }) }
  }
  return { files }
}

async function rebuild() {
  const script = join(root, 'assets', 'bike.py')
  if (!(await lstat(join(root, 'assets'))).isDirectory() || !(await lstat(script)).isFile() ||
      !(await lstat(publicDir)).isDirectory()) throw new Error('Missing local assets/bike.py or public directory')
  const target = join(publicDir, 'bike.glb')
  const old = await lstat(target).catch(error => {
    if (error.code !== 'ENOENT') throw error
  })
  if (old && (!old.isFile() || old.nlink > 1)) throw new Error('Expected regular local bike.glb')
  const env = { ...process.env }
  if (existsSync(join(localBpy, 'bpy')))
    env.PYTHONPATH = [localBpy, env.PYTHONPATH].filter(Boolean).join(delimiter)
  await run('python', [script], { cwd: root, env, windowsHide: true, timeout: 180000, maxBuffer: 4194304 })
  await stats('bike.glb')
  return inspect()
}

const send = response => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...response }) + '\n')
const fail = (id, code, message) => send({ id, error: { code, message } })
const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)

// Sequential processing prevents two simultaneous writes to the same asset.
for await (const line of createInterface({ input: process.stdin, crlfDelay: Infinity })) {
  if (!line.trim()) continue
  let req
  try { req = JSON.parse(line) }
  catch { fail(null, -32700, 'Parse error'); continue }
  if (!record(req) || req.jsonrpc !== '2.0' || typeof req.method !== 'string') {
    fail(null, -32600, 'Invalid request'); continue
  }
  const { id, method, params = {} } = req
  if (id === undefined) continue
  const reply = result => send({ id, result })
  if (!record(params)) { fail(id, -32602, 'Invalid params'); continue }
  if (method === 'initialize') {
    reply({ protocolVersion: versions.includes(params.protocolVersion) ? params.protocolVersion : versions[0],
      capabilities: { tools: {} }, serverInfo: { name: 'niebuszewo-blender', version: '1.0.0' } })
  } else if (method === 'ping') reply({})
  else if (method === 'tools/list') reply({ tools })
  else if (method === 'tools/call') {
    const { name, arguments: args = {} } = params
    if (!tools.some(t => t.name === name) || !record(args) || Object.keys(args).length) {
      fail(id, -32602, 'Unknown tool or unexpected arguments'); continue
    }
    try {
      const result = await (name === 'rebuild_bike' ? rebuild() : inspect())
      reply({ content: [{ type: 'text', text: JSON.stringify(result) }] })
    } catch (error) {
      reply({ isError: true, content: [{ type: 'text', text: String(error.stderr || error.message).slice(-2000) }] })
    }
  } else fail(id, -32601, 'Method not found')
}
