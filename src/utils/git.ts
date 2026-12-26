import { execFileSync } from 'node:child_process'
import { selectAccount } from './account'
import { isInvalidRepoUrl } from './validate'

export function gitOutput(...args: string[]): string {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim()
}

export async function selectRemote(repository: string) {
  if (isInvalidRepoUrl(repository)) {
    throw new Error('Expected a GitHub SSH URL like git@github.com:owner/repo.git.')
  }
  const account = await selectAccount()
  const url = repository.replace('git@github.com:', `git@${account.host}:`)
  return { account, url }
}
