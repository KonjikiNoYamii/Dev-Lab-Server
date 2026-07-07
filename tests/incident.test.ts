import { describe, it, expect, beforeAll } from 'vitest'
import {
  runIncidentChecks, calculateQualityScore,
  getDefaultIncidentState, applyInitialState,
} from '../src/engine/incident'
import type { IncidentState, IncidentCheck, IncidentScenarioDef } from '../src/engine/incident'

function baseState(): IncidentState {
  return JSON.parse(JSON.stringify(getDefaultIncidentState()))
}

describe('runIncidentChecks', () => {
  it('service_active: running service passes', () => {
    const state = baseState()
    state.services['nginx'] = 'running'
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Nginx berjalan', type: 'service_active', params: { service: 'nginx' }, score: 50 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
    expect(results[0].earned).toBe(50)
  })

  it('service_active: stopped service fails', () => {
    const state = baseState()
    state.services['nginx'] = 'stopped'
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Nginx berjalan', type: 'service_active', params: { service: 'nginx' }, score: 50 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(false)
    expect(results[0].earned).toBe(0)
  })

  it('port_listening: port in use with live process passes', () => {
    const state = baseState()
    state.ports[80] = 1250
    state.processes.push({ name: 'nginx', pid: 1250, user: 'root', cpu: 0.1, mem: 0.3, state: 'Ss' })
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Port 80 listen', type: 'port_listening', params: { port: 80 }, score: 25 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('port_listening: port not in use fails', () => {
    const state = baseState()
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Port 80 listen', type: 'port_listening', params: { port: 80 }, score: 25 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(false)
  })

  it('port_not_listening: port free passes', () => {
    const state = baseState()
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Port 80 free', type: 'port_not_listening', params: { port: 80 }, score: 25 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('port_not_listening: port in use fails', () => {
    const state = baseState()
    state.ports[80] = 1250
    state.processes.push({ name: 'nginx', pid: 1250, user: 'root', cpu: 0.1, mem: 0.3, state: 'Ss' })
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Port 80 free', type: 'port_not_listening', params: { port: 80 }, score: 25 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(false)
  })

  it('http_status: matching status passes', () => {
    const state = baseState()
    state.http['localhost'] = { status: 200, body: 'OK' }
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'HTTP 200', type: 'http_status', params: { url: 'http://localhost', expectedCode: 200 }, score: 25 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('http_status: wrong status fails', () => {
    const state = baseState()
    state.http['localhost'] = { status: 502, body: 'Error' }
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'HTTP 200', type: 'http_status', params: { url: 'http://localhost', expectedCode: 200 }, score: 25 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(false)
  })

  it('process_exists: running process passes', () => {
    const state = baseState()
    state.processes.push({ name: 'nginx', pid: 1250, user: 'root', cpu: 0.1, mem: 0.3, state: 'Ss' })
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Nginx running', type: 'process_exists', params: { name: 'nginx' }, score: 20 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('process_not_exists: killed process passes', () => {
    const state = baseState()
    // xmrig exists but is dead
    state.processes.push({ name: 'xmrig', pid: 0, user: 'root', cpu: 0, mem: 0, state: 'dead' })
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Miner stopped', type: 'process_not_exists', params: { name: 'xmrig' }, score: 20 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('file_content: matching content passes', () => {
    const state = baseState()
    state.files = state.files || {}
    state.files['/var/log/test.log'] = 'ERROR: something failed'
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Log checked', type: 'file_content', params: { file: '/var/log/test.log', contains: 'ERROR' }, score: 20 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('file_content: missing file fails', () => {
    const state = baseState()
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Log checked', type: 'file_content', params: { file: '/var/log/nonexistent.log', contains: 'ERROR' }, score: 20 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(false)
  })

  it('file_not_exists: removed file passes', () => {
    const state = baseState()
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'File removed', type: 'file_not_exists', params: { file: '/tmp/deleted.tar' }, score: 15 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('file_not_exists: existing file fails', () => {
    const state = baseState()
    state.files = state.files || {}
    state.files['/tmp/test.txt'] = 'still here'
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'File removed', type: 'file_not_exists', params: { file: '/tmp/test.txt' }, score: 15 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(false)
  })

  it('file_empty: emptied file passes', () => {
    const state = baseState()
    state.files = state.files || {}
    state.files['/tmp/test.txt'] = ''
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'File empty', type: 'file_empty', params: { file: '/tmp/test.txt' }, score: 15 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('dns_resolvable: systemd-resolved running passes', () => {
    const state = baseState()
    state.services['systemd-resolved'] = 'running'
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'DNS resolvable', type: 'dns_resolvable', params: { hostname: 'devlab.local' }, score: 20 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('firewall_active: ufw active passes', () => {
    const state = baseState()
    state.services['ufw'] = 'active'
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'Firewall active', type: 'firewall_active', params: {}, score: 20 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('file_size_check: small file passes', () => {
    const state = baseState()
    state.files = state.files || {}
    state.files['/var/log/small.log'] = 'test'
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'File small enough', type: 'file_size_check', params: { file: '/var/log/small.log', maxSize: '1M' }, score: 15 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(true)
  })

  it('file_size_check: large file fails', () => {
    const state = baseState()
    state.files = state.files || {}
    state.files['/var/log/big.log'] = 'x'.repeat(1024 * 1024 * 2) // 2MB
    const checks: IncidentCheck[] = [
      { id: 'c1', label: 'File not too big', type: 'file_size_check', params: { file: '/var/log/big.log', maxSize: '1MB' }, score: 15 },
    ]
    const results = runIncidentChecks(state, checks)
    expect(results[0].passed).toBe(false)
  })
})

describe('calculateQualityScore', () => {
  it('good diagnosis with cat+journalctl, curl, graceful kill scores positively', () => {
    const state = baseState()
    const score = calculateQualityScore([
      'cat /var/log/syslog',
      'journalctl -u nginx',
      'ps aux',
      'systemctl status nginx',
      'curl localhost',
      'kill 1234',
    ], state, 0)
    expect(score).toBeGreaterThanOrEqual(50)
  })

  it('kill -9 reduces quality', () => {
    const state = baseState()
    const scoreKill9 = calculateQualityScore(['kill -9 1234'], state, 0)
    const scoreGraceful = calculateQualityScore(['kill 1234'], state, 0)
    expect(scoreKill9).toBeLessThan(scoreGraceful)
  })

  it('hints used reduce quality', () => {
    const state = baseState()
    const commands = ['kill 1234']
    const withHints = calculateQualityScore(commands, state, 3)
    const withoutHints = calculateQualityScore(commands, state, 0)
    expect(withHints).toBeLessThan(withoutHints)
    expect(withHints).toBe(Math.max(0, withoutHints - 24))
  })

  it('irrelevant commands reduce quality', () => {
    const state = baseState()
    const clean = calculateQualityScore(['kill 1234'], state, 0)
    const spam = calculateQualityScore(['kill 1234', 'ls', 'whoami'], state, 0)
    expect(spam).toBeLessThan(clean)
  })

  it('empty commands returns 0', () => {
    expect(calculateQualityScore([], baseState(), 0)).toBe(0)
  })
})

describe('applyInitialState', () => {
  const scenario: IncidentScenarioDef = {
    slug: 'test-scenario',
    track: 'devops',
    title: 'Test',
    difficulty: 'beginner',
    timeLimit: 600,
    xpReward: 100,
    description: 'test',
    initialState: {
      services: { nginx: 'failed', sshd: 'running' },
      processes: [
        { name: 'nginx', pid: 0, user: 'root', cpu: 0, mem: 0, state: 'dead' },
        { name: 'bash', pid: 789, user: 'root', cpu: 0, mem: 0.1, state: 'Ss' },
      ],
      ports: {},
      http: { localhost: { status: 502, body: 'Error' } },
      files: { '/var/log/nginx/error.log': 'test error' },
    },
    checks: [],
    hints: [],
  }

  it('applies scenario state correctly', () => {
    const state = applyInitialState(scenario)
    expect(state.services['nginx']).toBe('failed')
    expect(state.services['sshd']).toBe('running')
    expect(state.files?.['/var/log/nginx/error.log']).toBe('test error')
    expect(state.http['localhost'].status).toBe(502)
  })

  it('merges processes by PID, replacing defaults', () => {
    const state = applyInitialState(scenario)
    const nginxPid0 = state.processes.find(p => p.name === 'nginx')
    expect(nginxPid0?.state).toBe('dead')
    // bash should still be there (merged by PID 789)
    const bash = state.processes.find(p => p.name === 'bash')
    expect(bash?.state).toBe('Ss')
  })
})

// Load all YAML scenarios and verify they parse correctly
describe('YAML scenarios', () => {
  it('all scenarios load without error', () => {
    const fs = require('fs')
    const path = require('path')
    const yaml = require('js-yaml')
    const dir = path.join(__dirname, '../scenarios')
    const dirs = fs.readdirSync(dir)
    let count = 0
    for (const d of dirs) {
      const files = fs.readdirSync(path.join(dir, d)).filter((f: string) => f.endsWith('.yaml'))
      for (const f of files) {
        const content = fs.readFileSync(path.join(dir, d, f), 'utf-8')
        const doc = yaml.load(content)
        expect(doc.slug).toBeDefined()
        expect(doc.track).toBeDefined()
        expect(doc.title).toBeDefined()
        expect(doc.difficulty).toBeDefined()
        expect(doc.timeLimit).toBeDefined()
        expect(doc.xpReward).toBeDefined()
        expect(doc.checks).toBeDefined()
        expect(Array.isArray(doc.checks)).toBe(true)
        expect(doc.hints).toBeDefined()
        expect(Array.isArray(doc.hints)).toBe(true)
        if (doc.checks.length > 0) {
          for (const check of doc.checks) {
            expect(check.id).toBeDefined()
            expect(check.label).toBeDefined()
            expect(check.type).toBeDefined()
            expect(check.score).toBeDefined()
          }
        }
        count++
      }
    }
    expect(count).toBeGreaterThanOrEqual(4)
    console.log(`   Validated ${count} YAML scenarios`)
  })
})
