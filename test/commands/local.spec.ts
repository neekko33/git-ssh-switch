import localAction from '../../src/commands/local'
import { selectAccount, setLocalAccount } from '../../src/utils/account'
import { gitOutput } from '../../src/utils/git'
import { work } from '../fixtures'

jest.mock('../../src/utils/account')
jest.mock('../../src/utils/git')

test('checks the repository before asking for an account', async () => {
  jest.mocked(gitOutput).mockImplementationOnce(() => { throw new Error('not a repository') })
  await expect(localAction()).rejects.toThrow('not a repository')
  expect(selectAccount).not.toHaveBeenCalled()
})

test('sets the selected account in the current repository', async () => {
  jest.mocked(selectAccount).mockResolvedValue(work)
  await localAction()
  expect(setLocalAccount).toHaveBeenCalledWith(work, process.cwd())
})
