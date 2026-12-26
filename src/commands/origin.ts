import { execFileSync } from 'node:child_process'
import { greenBright } from 'yoctocolors-cjs'
import { setLocalAccount } from '../utils/account'
import { gitOutput, selectRemote } from '../utils/git'

export default async function originAction(repository: string) {
  const remotes = gitOutput('remote').split(/\r?\n/)
  const { account, url } = await selectRemote(repository)
  const operation = remotes.includes('origin') ? 'set-url' : 'add'
  execFileSync('git', ['remote', operation, 'origin', url], { stdio: 'inherit' })
  console.log(greenBright(`Remote origin set to ${url}`))
  setLocalAccount(account, process.cwd())
}
