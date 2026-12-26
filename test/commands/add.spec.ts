import { confirm, input } from '@inquirer/prompts'
import { readFileSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import addAction from '../../src/commands/add'
import { readAccounts, saveAccounts } from '../../src/utils/config'
import { personal, temporaryHome, work } from '../fixtures'

jest.mock('@inquirer/prompts', () => ({ input: jest.fn(), confirm: jest.fn() }))

let files: ReturnType<typeof temporaryHome>
beforeEach(() => {
  jest.clearAllMocks()
  files = temporaryHome()
})
afterEach(() => files.cleanup())

function answer(account = work, accept = true) {
  jest.mocked(input)
    .mockResolvedValueOnce(account.username)
    .mockResolvedValueOnce(account.email)
    .mockResolvedValueOnce(account.sshKey)
    .mockResolvedValueOnce(account.host)
  jest.mocked(confirm).mockResolvedValue(accept)
}

test('cancelling leaves both files untouched', async () => {
  answer(work, false)
  await expect(addAction()).rejects.toThrow('cancelled')
  expect(existsSync(files.config)).toBe(false)
  expect(existsSync(files.ssh)).toBe(false)
})

test('backs up the original and keeps its contents, including comments and global defaults', async () => {
  const original = '# My settings\r\nServerAliveInterval 60\r\nHost example\r\n  User me'
  files.writeSsh(original)
  answer()
  await addAction()
  expect(await readAccounts()).toEqual([work])
  const ssh = readFileSync(files.ssh, 'utf8')
  expect(ssh).toContain('Host work.github.com\n  HostName ssh.github.com')
  expect(ssh).toContain('IdentityFile "/keys/work key"')
  expect(ssh).toContain('IdentitiesOnly yes\nHost *\n')
  expect(ssh.endsWith(original)).toBe(true)
  const dir = dirname(files.ssh)
  const backup = readdirSync(dir).find(name => name.startsWith('config.backup-'))
  expect(readFileSync(join(dir, backup!), 'utf8')).toBe(original)
})

test('replacing by username can change both alias and key without deleting another account', async () => {
  await saveAccounts([], [work, personal])
  const replacement = { ...work, host: 'office.github.com', sshKey: personal.sshKey }
  answer(replacement)
  await addAction()
  expect(await readAccounts()).toEqual([personal, replacement])
  expect(readFileSync(files.ssh, 'utf8')).not.toContain('Host work.github.com')
  expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ default: false }))
})

test('rejects alias collisions across accounts', async () => {
  await saveAccounts([], [personal])
  answer({ ...work, host: personal.host.toUpperCase() })
  await expect(addAction()).rejects.toThrow('another account')
  expect(await readAccounts()).toEqual([personal])
})

test('does not overwrite an existing manual alias', async () => {
  const original = 'HOST = home "WORK.github.com" # custom\n  User other\n'
  files.writeSsh(original)
  answer()
  await expect(addAction()).rejects.toThrow('already exists')
  expect(readFileSync(files.ssh, 'utf8')).toBe(original)
  expect(existsSync(files.config)).toBe(false)
})
