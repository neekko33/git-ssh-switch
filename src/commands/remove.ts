import { greenBright } from 'yoctocolors-cjs'
import { selectAccount } from '../utils/account'
import { readAccounts, saveAccounts } from '../utils/config'
import { requireConfirmation } from '../utils/confirm'

export default async function removeAction() {
  const accounts = await readAccounts()
  const selected = await selectAccount(accounts)
  await requireConfirmation(`Remove account ${selected.username} and its SSH alias?`)
  await saveAccounts(accounts, accounts.filter(account => account !== selected))
  console.log(greenBright(`Removed account ${selected.username}.`))
}
