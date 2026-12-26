import { spawnSync } from 'node:child_process'
import testAction from '../../src/commands/test'
import { readAccounts } from '../../src/utils/config'
import { work, personal } from '../fixtures'

jest.mock('node:child_process', () => ({ spawnSync: jest.fn() }))
jest.mock('../../src/utils/config')

beforeEach(() => {
  jest.clearAllMocks()
  jest.mocked(readAccounts).mockResolvedValue([work, personal])
})

test('skips SSH when there are no accounts', async () => {
  jest.mocked(readAccounts).mockResolvedValue([])
  await testAction()
  expect(spawnSync).not.toHaveBeenCalled()
})

test('accepts GitHub shell refusal after authentication', async () => {
  jest.mocked(spawnSync).mockReturnValue({ status: 1 } as ReturnType<typeof spawnSync>)
  await testAction()
  expect(spawnSync).toHaveBeenCalledTimes(2)
  expect(spawnSync).toHaveBeenCalledWith('ssh', ['-T', work.host], { stdio: 'inherit' })
})

test('continues after connection errors and reports failed aliases', async () => {
  jest.mocked(spawnSync)
    .mockReturnValueOnce({ status: 255 } as ReturnType<typeof spawnSync>)
    .mockReturnValueOnce({ status: 0 } as ReturnType<typeof spawnSync>)
  await expect(testAction()).rejects.toThrow(work.host)
  expect(spawnSync).toHaveBeenCalledTimes(2)
})
