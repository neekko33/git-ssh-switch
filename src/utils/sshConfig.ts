import { readdir, readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import type { GitAccount } from '../types'
import { requireConfirmation } from './confirm'

const start = '# >>> git-ssh-switch >>>'
const end = '# <<< git-ssh-switch <<<'
const legacyHeader = '# >>> Created by git-ssh-switch. Do not edit this line manually! <<<'

function hostEntry({ host, sshKey }: GitAccount, legacy = false): string {
  const key = legacy
    ? (/\s/.test(sshKey) ? `"${sshKey}"` : sshKey)
    : `"${sshKey.replace(/["\\]/g, '\\$&').replaceAll('%', '%%')}"`
  return [
    `Host ${host}`,
    '  HostName ssh.github.com',
    '  User git',
    `  IdentityFile ${key}`,
    '  Port 443',
    ...(legacy ? [] : ['  IdentitiesOnly yes']),
  ].join('\n')
}

function managedBlock(accounts: GitAccount[]): string {
  if (!accounts.length) return ''
  // The next file section may start with global options. End the last alias first.
  return [start, ...accounts.map(account => hostEntry(account)), 'Host *', end, ''].join('\n')
}

async function legacyBackup(file: string): Promise<string> {
  const dir = dirname(file)
  const backups = (await readdir(dir, { withFileTypes: true }))
    .filter(entry => entry.isFile() && /^config\.backup-\d+$/.test(entry.name))
    .map(entry => entry.name)
    .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
  const latest = backups.at(-1)
  if (!latest) return ''

  const backup = join(dir, latest)
  await requireConfirmation(`Restore ${backup} as the base for your SSH config?`)
  return readFile(backup, 'utf8')
}

export async function updateSshConfig(
  file: string, content: string, previous: GitAccount[], next: GitAccount[]
) {
  let base = content
  const oldBlock = managedBlock(previous)
  if (oldBlock && content.startsWith(oldBlock)) {
    base = content.slice(oldBlock.length)
  } else if (content.startsWith(legacyHeader)) {
    // Older versions replaced the whole file. Only migrate an unmodified generated file.
    const expected = [legacyHeader, ...previous.map(account => hostEntry(account, true))]
    if (content.trimEnd().replace(/\n+/g, '\n') !== expected.join('\n')) {
      throw new Error(`Unexpected edits in legacy SSH config. Check ${file} before continuing.`)
    }
    base = await legacyBackup(file)
  }

  if (base.includes(start) || base.includes(end)) {
    throw new Error(`Managed SSH block changed or incomplete. Check ${file} before continuing.`)
  }

  const aliases = new Set(next.map(account => account.host.toLowerCase()))
  for (const line of base.split('\n')) {
    const directive = line.match(/^\s*Host[\s=]+([^#]+)/i)
    if (!directive?.[1]) continue
    for (const name of directive[1].replaceAll('"', '').split(/\s+/)) {
      if (aliases.has(name.toLowerCase())) {
        throw new Error(`Host ${name} already exists in ${file}. Choose a different alias.`)
      }
    }
  }

  return managedBlock(next) + base
}
