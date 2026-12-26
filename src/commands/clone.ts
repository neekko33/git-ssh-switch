import { execFileSync } from 'node:child_process'
import { blueBright } from 'yoctocolors-cjs'
import { selectRemote } from '../utils/git'

export default async function cloneAction(repository: string, args: string[]) {
  const { account, url } = await selectRemote(repository)
  const [first, ...rest] = args
  const directory = first && !first.startsWith('-') ? first : undefined
  const options = directory ? rest : args
  console.log(blueBright(`Cloning ${url} using account ${account.username}...`))

  // Let Git write the local identity so we never have to guess the destination.
  execFileSync('git', [
    'clone', ...options,
    '--config', `user.name=${account.username}`,
    '--config', `user.email=${account.email}`,
    '--', url, ...(directory ? [directory] : []),
  ], { stdio: 'inherit' })
}
