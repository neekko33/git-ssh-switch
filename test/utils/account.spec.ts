import { select } from '@inquirer/prompts'
import { execFileSync } from 'node:child_process'
import { printAccountInfo, selectAccount, setLocalAccount } from '../../src/utils/account'
import { work, personal } from '../fixtures'

jest.mock('@inquirer/prompts', () => ({ select: jest.fn() }))
jest.mock('node:child_process', () => ({ execFileSync: jest.fn() }))

test('prints account information', () => {
  printAccountInfo(work)
  expect(jest.mocked(console.log).mock.calls.flat().join(' ')).toContain(work.username)
})

test('returns the selected account even for duplicate usernames', async () => {
  jest.mocked(select).mockResolvedValue(1)
  expect(await selectAccount([{ ...work, username: personal.username }, personal])).toBe(personal)
})

test('fails when there is no valid selection', async () => {
  await expect(selectAccount([])).rejects.toThrow(/No Git accounts found/)
  jest.mocked(select).mockResolvedValue(2)
  await expect(selectAccount([work])).rejects.toThrow('Selected account not found')
})

test('passes names literally and restricts Git updates to the repository', () => {
  const username = 'Dev "Tools" $USER'
  setLocalAccount({ ...work, username }, '/repo dir')
  const options = { cwd: '/repo dir', stdio: 'inherit' }
  expect(execFileSync).toHaveBeenCalledWith('git', ['config', '--local', 'user.name', username], options)
  expect(execFileSync).toHaveBeenCalledWith('git', ['config', '--local', 'user.email', work.email], options)
})

test('propagates git errors', () => {
  jest.mocked(execFileSync).mockImplementationOnce(() => { throw new Error('failed') })
  expect(() => setLocalAccount(work, '/repo')).toThrow('failed')
})
