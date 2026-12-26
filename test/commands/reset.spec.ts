import { confirm } from '@inquirer/prompts'
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import resetAction from '../../src/commands/reset'
import { saveAccounts } from '../../src/utils/config'
import { personal, temporaryHome } from '../fixtures'

jest.mock('@inquirer/prompts', () => ({ confirm: jest.fn() }))
let files: ReturnType<typeof temporaryHome>
const legacy = `# >>> Created by git-ssh-switch. Do not edit this line manually! <<<

Host personal.github.com
  HostName ssh.github.com
  User git
  IdentityFile /keys/personal
  Port 443

`

beforeEach(() => {
  files = temporaryHome()
  jest.mocked(confirm).mockResolvedValue(true)
})
afterEach(() => files.cleanup())

test('cancelling does not modify files', async () => {
  files.writeAccounts([personal])
  jest.mocked(confirm).mockResolvedValue(false)
  await expect(resetAction()).rejects.toThrow('cancelled')
  expect(existsSync(files.config)).toBe(true)
})

test('preserves later edits outside the block, backups and unrelated files', async () => {
  files.writeSsh('# original\n')
  await saveAccounts([], [personal])
  appendFileSync(files.ssh, 'Host extra\n  User me')
  const other = join(files.home, '.gss', 'keep')
  writeFileSync(other, 'keep')
  await resetAction()
  expect(readFileSync(files.ssh, 'utf8')).toBe('# original\nHost extra\n  User me')
  expect(existsSync(other)).toBe(true)
  expect(existsSync(files.config)).toBe(false)
})

test('reset is safe with no backup and can be repeated', async () => {
  await saveAccounts([], [personal])
  await resetAction()
  await resetAction()
  expect(readFileSync(files.ssh, 'utf8')).toBe('')
  expect(existsSync(files.config)).toBe(false)
})

test('offers to restore the latest numeric backup for a legacy file', async () => {
  files.writeAccounts([personal])
  files.writeSsh(legacy)
  writeFileSync(files.ssh + '.backup-9', 'older')
  writeFileSync(files.ssh + '.backup-10', 'newest')
  writeFileSync(files.ssh + '.backup-other', 'unrelated')
  await resetAction()
  expect(readFileSync(files.ssh, 'utf8')).toBe('newest')
  expect(existsSync(files.ssh + '.backup-10')).toBe(true)
})

test('refuses to replace a manually modified legacy config', async () => {
  files.writeAccounts([personal])
  files.writeSsh(legacy + 'Host other\n')
  await expect(resetAction()).rejects.toThrow('legacy SSH config')
  expect(existsSync(files.config)).toBe(true)
  expect(readFileSync(files.ssh, 'utf8')).toContain('Host other')
})

test('resetting an unmodified legacy config needs no backup', async () => {
  files.writeAccounts([personal])
  files.writeSsh(legacy)
  await resetAction()
  expect(readFileSync(files.ssh, 'utf8')).toBe('')
  expect(existsSync(files.config)).toBe(false)
})
