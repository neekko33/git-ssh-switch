import { confirm, select } from '@inquirer/prompts'
import { readFileSync } from 'node:fs'
import removeAction from '../../src/commands/remove'
import { readAccounts, saveAccounts } from '../../src/utils/config'
import { work, personal, temporaryHome } from '../fixtures'

jest.mock('@inquirer/prompts', () => ({ confirm: jest.fn(), select: jest.fn() }))
let files: ReturnType<typeof temporaryHome>

beforeEach(async () => {
  files = temporaryHome()
  await saveAccounts([], [work, personal])
  jest.mocked(select).mockResolvedValue(0)
})
afterEach(() => files.cleanup())

test('cancelling leaves the account intact', async () => {
  jest.mocked(confirm).mockResolvedValue(false)
  await expect(removeAction()).rejects.toThrow('cancelled')
  expect(await readAccounts()).toEqual([work, personal])
})

test('removes only the selected account and its alias', async () => {
  jest.mocked(confirm).mockResolvedValue(true)
  await removeAction()
  expect(await readAccounts()).toEqual([personal])
  const ssh = readFileSync(files.ssh, 'utf8')
  expect(ssh).not.toContain(work.host)
  expect(ssh).toContain(personal.host)
})
