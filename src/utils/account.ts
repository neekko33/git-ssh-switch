import { select } from '@inquirer/prompts'
import { execFileSync } from 'node:child_process'
import { cyanBright, greenBright, yellowBright } from 'yoctocolors-cjs'
import type { GitAccount } from '../types'
import { readAccounts } from './config'

export function printAccountInfo(account: GitAccount) {
  for (const [key, value] of Object.entries(account)) {
    console.log(yellowBright(`${key.charAt(0).toUpperCase() + key.slice(1)}:`), cyanBright(value))
  }
  console.log('')
}

export async function selectAccount(accounts?: GitAccount[]): Promise<GitAccount> {
  const choices = accounts ?? await readAccounts()
  if (!choices.length) {
    throw new Error('No Git accounts found. Run "gits add" first.')
  }
  const index = await select<number>({
    message: 'Select a Git account:',
    choices: choices.map((account, index) => ({
      name: `${account.username} (${account.host})`,
      value: index,
    })),
  })
  const account = choices[index]
  if (!account) throw new Error('Selected account not found.')
  return account
}

export function setLocalAccount({ username, email }: GitAccount, cwd: string) {
  const options = { cwd, stdio: 'inherit' } as const
  execFileSync('git', ['config', '--local', 'user.name', username], options)
  execFileSync('git', ['config', '--local', 'user.email', email], options)
  console.log(greenBright(`Set Git identity to ${username} <${email}> in ${cwd}.`))
}
