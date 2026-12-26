import { execFileSync } from 'node:child_process'
import originAction from '../../src/commands/origin'
import { selectAccount, setLocalAccount } from '../../src/utils/account'
import { work } from '../fixtures'

jest.mock('node:child_process', () => ({ execFileSync: jest.fn() }))
jest.mock('../../src/utils/account')
const repo = 'git@github.com:me/repo.git'

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(selectAccount).mockResolvedValue(work)
  jest.mocked(execFileSync).mockReturnValue('')
})

test('rejects invalid URLs before making changes', async () => {
  await expect(originAction('https://x')).rejects.toThrow('GitHub SSH URL')
  expect(selectAccount).not.toHaveBeenCalled()
})

test.each([['upstream\n', 'add'], ['upstream\norigin\n', 'set-url']])(
  'uses git remote %s -> %s', async (remotes, operation) => {
    jest.mocked(execFileSync).mockReturnValueOnce(remotes)
    await originAction(repo)
    expect(execFileSync).toHaveBeenLastCalledWith(
      'git', ['remote', operation, 'origin', 'git@work.github.com:me/repo.git'], { stdio: 'inherit' }
    )
    expect(setLocalAccount).toHaveBeenCalledWith(work, process.cwd())
  }
)

test('does not change identity after a failed remote update', async () => {
  jest.mocked(execFileSync).mockReturnValueOnce('origin').mockImplementationOnce(() => {
    throw new Error('update failed')
  })
  await expect(originAction(repo)).rejects.toThrow('update failed')
  expect(setLocalAccount).not.toHaveBeenCalled()
})
