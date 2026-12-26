import { selectAccount, setLocalAccount } from '../utils/account'
import { gitOutput } from '../utils/git'

export default async function localAction() {
  gitOutput('rev-parse', '--git-dir')
  setLocalAccount(await selectAccount(), process.cwd())
}
