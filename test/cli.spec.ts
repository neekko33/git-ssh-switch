import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { saveAccounts } from '../src/utils/config'
import { temporaryHome, work } from './fixtures'

const cli = resolve(__dirname, '../dist/bin/git-ssh-switch.js')
let files: ReturnType<typeof temporaryHome>
let env: NodeJS.ProcessEnv

beforeEach(() => {
  files = temporaryHome()
  files.writeAccounts([work])
  env = {
    PATH: process.env.PATH,
    HOME: files.home,
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_ALLOW_PROTOCOL: 'file',
    GIT_CEILING_DIRECTORIES: dirname(files.home),
  }
})
afterEach(() => files.cleanup())

function git(...args: string[]) {
  return execFileSync('git', args, { cwd: files.home, env, encoding: 'utf8' }).trim()
}

function run(cwd: string, ...args: string[]) {
  return execFileSync(process.execPath, [cli, ...args], {
    cwd, env, input: '\n', encoding: 'utf8', stdio: 'pipe', timeout: 15000,
  })
}

test('clone forwards options with no directory and sets identity in the new repo', () => {
  git('init', '--quiet', '--bare', 'source.git')
  git('config', '--global', `url.file://${files.home}/.insteadOf`, 'git@work.github.com:org/')
  run(files.home, 'clone', 'git@github.com:org/source.git', '--depth', '1')
  expect(git('-C', 'source', 'config', '--local', 'user.name')).toBe(work.username)
  expect(git('-C', 'source', 'config', '--local', 'user.email')).toBe(work.email)
  expect(git('-C', 'source', 'config', 'remote.origin.url')).toBe('git@work.github.com:org/source.git')
})

test('origin keeps upstream settings, and local works in a subdirectory without changing origin', () => {
  git('init', '--quiet')
  git('remote', 'add', 'origin', 'old')
  git('config', 'branch.main.remote', 'origin')
  git('config', 'branch.main.merge', 'refs/heads/main')
  git('config', 'remote.origin.pushurl', 'separate-push-url')
  run(files.home, 'origin', 'git@github.com:org/project.git')
  expect(git('config', 'branch.main.remote')).toBe('origin')
  expect(git('config', 'remote.origin.pushurl')).toBe('separate-push-url')
  expect(git('config', '--local', 'user.name')).toBe(work.username)

  const subdir = join(files.home, 'subdir')
  mkdirSync(subdir)
  git('config', '--local', 'user.name', 'different')
  run(subdir, 'local')
  expect(git('config', '--local', 'user.name')).toBe(work.username)
  expect(git('config', 'remote.origin.url')).toBe('git@work.github.com:org/project.git')
})

test('OpenSSH resolves the alias and keeps unrelated host settings', async () => {
  files.writeSsh('ServerAliveInterval 60\nHost other\n  User alice\nHost *\n  Port 22\n')
  await saveAccounts([work], [work])
  const settings = (host: string) => execFileSync('ssh', ['-G', '-F', files.ssh, host], {
    env, encoding: 'utf8', stdio: 'pipe',
  })
  const alias = settings(work.host)
  expect(alias).toContain('hostname ssh.github.com\n')
  expect(alias).toContain('port 443\n')
  expect(alias).toContain('user git\n')
  expect(alias).toContain('identitiesonly yes\n')
  expect(alias).toContain(`identityfile ${work.sshKey}\n`)
  const other = settings('other')
  expect(other).toContain('user alice\n')
  expect(other).toContain('port 22\n')
  expect(other).toContain('serveraliveinterval 60\n')
  expect(other).not.toContain(work.sshKey)
})
