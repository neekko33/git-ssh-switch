import { confirm } from '@inquirer/prompts'

export async function requireConfirmation(message: string, defaultAnswer = false) {
  if (!await confirm({ message, default: defaultAnswer })) {
    throw new Error('Operation cancelled by user.')
  }
}
