import { greenBright } from 'yoctocolors-cjs'
import { readAccounts, saveAccounts } from '../utils/config'
import { requireConfirmation } from '../utils/confirm'

export default async function resetAction() {
  const accounts = await readAccounts()
  await requireConfirmation('Delete all saved accounts and remove managed SSH aliases?')
  await saveAccounts(accounts, null)
  console.log(greenBright('Reset successful.'))
}
