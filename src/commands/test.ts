import { spawnSync } from 'node:child_process'
import { blueBright, yellowBright } from 'yoctocolors-cjs'
import { readAccounts } from '../utils/config'

export default async function testAction() {
  const accounts = await readAccounts()
  if (!accounts.length) {
    console.log(yellowBright('No Git accounts found.'))
    return
  }

  const failed: string[] = []
  for (const { username, host } of accounts) {
    console.log(blueBright(`\nTesting connection for account: ${username}`))
    const result = spawnSync('ssh', ['-T', host], { stdio: 'inherit' })
    if (result.error) throw result.error
    // GitHub denies interactive shells and returns 1 after authenticating.
    if (result.status !== 0 && result.status !== 1) failed.push(host)
  }
  if (failed.length) throw new Error(`SSH connection failed for: ${failed.join(', ')}.`)
}
