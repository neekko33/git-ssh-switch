import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import os from 'node:os'
import { join } from 'node:path'
import type { GitAccount } from '../src/types'

export const work = {
  username: 'Work User',
  email: 'work@example.com',
  sshKey: '/keys/work key',
  host: 'work.github.com',
}

export const personal = {
  username: 'personal',
  email: 'me@example.com',
  sshKey: '/keys/personal',
  host: 'personal.github.com',
}

export function temporaryHome() {
  const home = mkdtempSync(join(os.tmpdir(), 'gits-test-'))
  const config = join(home, '.gss', 'config.json')
  const ssh = join(home, '.ssh', 'config')
  jest.spyOn(os, 'homedir').mockReturnValue(home)
  return {
    home, config, ssh,
    writeAccounts(accounts: GitAccount[]) {
      mkdirSync(join(home, '.gss'), { recursive: true })
      writeFileSync(config, JSON.stringify(accounts))
    },
    writeSsh(text: string) {
      mkdirSync(join(home, '.ssh'), { recursive: true })
      writeFileSync(ssh, text)
    },
    cleanup() {
      rmSync(home, { recursive: true, force: true })
    },
  }
}
