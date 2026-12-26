import { existsSync } from 'node:fs'
import listAction from '../../src/commands/list'
import { temporaryHome, work } from '../fixtures'

test('listing accounts never initializes the config or changes SSH settings', async () => {
  const files = temporaryHome()
  try {
    await listAction()
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('No Git accounts'))
    expect(existsSync(files.config)).toBe(false)
    files.writeAccounts([work])
    await listAction()
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('Found 1 Git account'))
    expect(jest.mocked(console.log).mock.calls.flat().join(' ')).toContain(work.email)
    expect(existsSync(files.ssh)).toBe(false)
  } finally {
    files.cleanup()
  }
})
