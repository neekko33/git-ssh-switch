import { existsSync, readFileSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import fs from 'node:fs/promises'
import { readAccounts, saveAccounts } from '../../src/utils/config'
import { work, personal, temporaryHome } from '../fixtures'

let files: ReturnType<typeof temporaryHome>
beforeEach(() => { files = temporaryHome() })
afterEach(() => files.cleanup())

test('a missing file means no accounts', async () => {
  expect(await readAccounts()).toEqual([])
  expect(existsSync(files.config)).toBe(false)
})

test.each(['', 'bad JSON', '{}', '[null]', '[{"host":"work.github.com"}]'])(
  'invalid data fails without overwriting the file: %s', async raw => {
    files.writeAccounts([])
    writeFileSync(files.config, raw)
    await expect(readAccounts()).rejects.toThrow()
    expect(readFileSync(files.config, 'utf8')).toBe(raw)
  }
)

test('checks saved aliases before use', async () => {
  files.writeAccounts([{ ...work, host: 'bad host.github.com' }])
  await expect(readAccounts()).rejects.toThrow('Invalid account data')
})

test('refuses stale updates', async () => {
  files.writeAccounts([personal])
  await expect(saveAccounts([], [work])).rejects.toThrow('changed')
  expect(await readAccounts()).toEqual([personal])
  expect(existsSync(files.ssh)).toBe(false)
})

test('refuses to discard edits inside the managed block', async () => {
  await saveAccounts([], [work])
  const edited = readFileSync(files.ssh, 'utf8').replace('Port 443', 'Port 22')
  files.writeSsh(edited)
  await expect(saveAccounts([work], [])).rejects.toThrow('Managed SSH block')
  expect(readFileSync(files.ssh, 'utf8')).toBe(edited)
  expect(await readAccounts()).toEqual([work])
})

test('writes private files and leaves no temporary files', async () => {
  await saveAccounts([], [work])
  for (const path of [files.ssh, files.config]) {
    expect(statSync(path).mode & 0o777).toBe(0o600)
  }
  expect(await fs.readdir(files.home + '/.ssh')).toEqual(['config'])
  expect(await fs.readdir(files.home + '/.gss')).toEqual(['config.json'])
})

test('rolls SSH config back when committing account data fails', async () => {
  files.writeSsh('Host home\n')
  const rename = fs.rename
  jest.spyOn(fs, 'rename').mockImplementation(async (from, to) => {
    if (to === files.config) throw new Error('write failed')
    await rename(from, to)
  })
  await expect(saveAccounts([], [work])).rejects.toThrow('write failed')
  expect(readFileSync(files.ssh, 'utf8')).toBe('Host home\n')
  expect(existsSync(files.config)).toBe(false)
})

test('does not replace a symbolic link', async () => {
  files.writeSsh('custom')
  await fs.rename(files.ssh, files.ssh + '.real')
  symlinkSync(files.ssh + '.real', files.ssh)
  await expect(saveAccounts([], [work])).rejects.toThrow('symbolic link')
  expect(readFileSync(files.ssh, 'utf8')).toBe('custom')
})
