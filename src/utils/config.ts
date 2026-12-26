import { randomUUID } from 'node:crypto'
import { lstatSync } from 'node:fs'
import { mkdir, readFile, rename, unlink, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import type { GitAccount } from '../types'
import { updateSshConfig } from './sshConfig'
import { isInvalidEmail, isInvalidHostName, isInvalidText } from './validate'

async function readOptional(file: string) {
  try {
    const bytes = await readFile(file)
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes)
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined
    throw error
  }
}

function isAccount(value: unknown): value is GitAccount {
  if (!value || typeof value !== 'object') return false
  const account = value as Partial<GitAccount>
  return !isInvalidText(account.username) && !isInvalidEmail(account.email)
    && !isInvalidText(account.sshKey) && !isInvalidHostName(account.host)
}

function accountsPath() {
  return join(homedir(), '.gss', 'config.json')
}

export async function readAccounts(): Promise<GitAccount[]> {
  const file = accountsPath()
  const content = await readOptional(file)
  if (content === undefined) return []

  let data: unknown
  try {
    data = JSON.parse(content)
  } catch {
    throw new Error(`Invalid JSON in ${file}. Check the file before continuing.`)
  }
  if (!Array.isArray(data) || !data.every(isAccount)) {
    throw new Error(`Invalid account data in ${file}.`)
  }
  return data
}

async function replaceFile(file: string, content: string | undefined) {
  if (content === undefined) return unlink(file)
  const temp = `${file}.${randomUUID()}.tmp`
  try {
    await writeFile(temp, content, { flag: 'wx', mode: 0o600 })
    await rename(temp, file)
  } catch (error) {
    await unlink(temp).catch(() => {})
    throw error
  }
}

// null means reset. Removing the last account keeps an empty account list.
export async function saveAccounts(previous: GitAccount[], next: GitAccount[] | null) {
  const file = accountsPath()
  const sshFile = join(homedir(), '.ssh', 'config')
  const original = await readOptional(sshFile)
  const updated = await updateSshConfig(sshFile, original ?? '', previous, next ?? [])
  const changeSsh = updated !== (original ?? '')

  const current = await readAccounts()
  if (!isDeepStrictEqual(current, previous) || await readOptional(sshFile) !== original) {
    throw new Error('Configuration changed while you were editing. Please retry.')
  }
  const targets = changeSsh ? [file, sshFile] : [file]
  for (const target of targets) {
    if (lstatSync(target, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error(`Refusing to replace symbolic link: ${target}`)
    }
  }

  if (next) await mkdir(dirname(file), { recursive: true, mode: 0o700 })
  if (changeSsh) {
    await mkdir(dirname(sshFile), { recursive: true, mode: 0o700 })
    if (original !== undefined && !previous.length && next?.length) {
      const backup = `${sshFile}.backup-${Date.now()}`
      await writeFile(backup, original, { flag: 'wx', mode: 0o600 })
      console.log(`Backed up SSH config to ${backup}`)
    }
    await replaceFile(sshFile, updated)
  }

  try {
    if (next) {
      await replaceFile(file, JSON.stringify(next, null, 2) + '\n')
    } else if (lstatSync(file, { throwIfNoEntry: false })) {
      await unlink(file)
    }
  } catch (error) {
    if (changeSsh) await replaceFile(sshFile, original)
    throw error
  }
}
