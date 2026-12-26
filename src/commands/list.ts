import { greenBright, yellowBright } from 'yoctocolors-cjs'
import { printAccountInfo } from '../utils/account'
import { readAccounts } from '../utils/config'

export default async function listAction() {
  const accounts = await readAccounts()
  if (!accounts.length) {
    console.log(yellowBright('No Git accounts found.'))
    return
  }
  console.log(greenBright(`Found ${accounts.length} Git account(s):\n`))
  accounts.forEach(printAccountInfo)
}
