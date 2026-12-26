import { input } from '@inquirer/prompts'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { greenBright } from 'yoctocolors-cjs'
import { printAccountInfo } from '../utils/account'
import { readAccounts, saveAccounts } from '../utils/config'
import { requireConfirmation } from '../utils/confirm'
import {
  isInvalidText, isInvalidEmail, isInvalidFilePath, isInvalidHostName, resolveKeyPath,
} from '../utils/validate'

export default async function addAction() {
  const accounts = await readAccounts()
  const username = (await input({
    message: 'Git username (also used for user.name):',
    validate: value => isInvalidText(value) ? 'Enter a username.' : true,
  })).trim()
  const email = (await input({
    message: 'Git email:',
    validate: value => isInvalidEmail(value.trim()) ? 'Enter a valid email address.' : true,
  })).trim()
  const sshKey = resolveKeyPath(await input({
    message: 'Path to the SSH private key:',
    default: join(homedir(), '.ssh', 'id_rsa'),
    prefill: 'editable',
    validate: value => isInvalidFilePath(value) ? 'Enter the path to an existing file.' : true,
  }))
  const host = (await input({
    message: 'SSH host alias (e.g. work.github.com):',
    default: `${username}.github.com`,
    prefill: 'editable',
    validate: value => isInvalidHostName(value) ? 'Use an alias ending in .github.com.' : true,
  })).toLowerCase()

  if (accounts.some(a => a.username !== username && a.host.toLowerCase() === host)) {
    throw new Error(`Host ${host} is already assigned to another account.`)
  }

  const account = { username, email, sshKey, host }
  printAccountInfo(account)
  const existing = accounts.some(a => a.username === username)
  await requireConfirmation(existing ? `Replace account ${username}?` : 'Add this account?', !existing)
  const others = accounts.filter(a => a.username !== username)
  await saveAccounts(accounts, [...others, account])
  console.log(greenBright(`Saved account ${username}.`))
}
