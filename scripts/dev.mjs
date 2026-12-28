import { spawn } from 'node:child_process'
import { createServer } from 'node:net'

const ports = [5173, 8787]
for (const port of ports) {
  await new Promise((resolve, reject) => {
    const server = createServer()
    server.once('error', () => reject(new Error(`端口 ${port} 已被占用，请先停止占用该端口的进程。`)))
    server.listen(port, '127.0.0.1', () => server.close(resolve))
  })
}

const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
const children = ['worker:dev', 'dev:client'].map(script =>
  spawn(npm, ['run', script], { stdio: 'inherit' })
)
let stopping = false
function stop(code = 0) {
  if (stopping) return
  stopping = true
  for (const child of children) child.kill('SIGTERM')
  process.exitCode = code
}
for (const child of children) {
  child.on('error', error => { console.error(error.message); stop(1) })
  child.on('exit', code => { if (!stopping) stop(code || 1) })
}
process.on('SIGINT', () => stop())
process.on('SIGTERM', () => stop())
