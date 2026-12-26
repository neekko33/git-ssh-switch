import { execFileSync } from 'node:child_process'
import cloneAction from '../../src/commands/clone'
import { selectAccount, setLocalAccount } from '../../src/utils/account'
import { work } from '../fixtures'

jest.mock('node:child_process', () => ({ execFileSync: jest.fn() }))
jest.mock('../../src/utils/account')
const repo = 'git@github.com:me/repo.git'
const remote = 'git@work.github.com:me/repo.git'
const identity = ['--config', 'user.name=Work User', '--config', 'user.email=work@example.com']

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(selectAccount).mockResolvedValue(work)
})

test('rejects invalid URLs before prompting', async () => {
  await expect(cloneAction('https://x', [])).rejects.toThrow('GitHub SSH URL')
  expect(selectAccount).not.toHaveBeenCalled()
})

test.each([
  { args: [], dir: 'repo', gitArgs: [...identity, '--', remote] },
  { args: ['--depth', '1'], dir: 'repo', gitArgs: ['--depth', '1', ...identity, '--', remote] },
  { args: ['my dir', '-b', 'main'], dir: 'my dir', gitArgs: ['-b', 'main', ...identity, '--', remote, 'my dir'] },
  { args: ['--bare'], dir: 'repo.git', gitArgs: ['--bare', ...identity, '--', remote] },
])('forwards $args and configures $dir', async ({ args, gitArgs }) => {
  await cloneAction(repo, args)
  expect(execFileSync).toHaveBeenCalledWith('git', ['clone', ...gitArgs], { stdio: 'inherit' })
})

test('does not write user configuration when cloning fails', async () => {
  jest.mocked(execFileSync).mockImplementationOnce(() => { throw new Error('clone failed') })
  await expect(cloneAction(repo, [])).rejects.toThrow('clone failed')
  expect(setLocalAccount).not.toHaveBeenCalled()
})
