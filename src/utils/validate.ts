import { statSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'

export function isInvalidText(text: unknown): boolean {
  return typeof text !== 'string' || !text.trim() || /[\0\r\n]/.test(text)
}

export function isInvalidEmail(email: unknown): boolean {
  return typeof email !== 'string' || !/^[^\s@\0]+@[^\s@\0]+\.[^\s@\0]+$/.test(email)
}

export function resolveKeyPath(file: string): string {
  return resolve(file.replace(/^~(?=$|[/\\])/, () => homedir()))
}

export function isInvalidFilePath(file: string | null): boolean {
  if (!file || isInvalidText(file)) return true
  try {
    return !statSync(resolveKeyPath(file)).isFile()
  } catch {
    return true
  }
}

export function isInvalidHostName(host: unknown): boolean {
  return typeof host !== 'string' || host.length > 253 ||
    !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+github\.com$/i.test(host)
}

export function isInvalidRepoUrl(url: string | null): boolean {
  return !url || !/^git@github\.com:[\w.-]+\/[\w.-]+\.git$/.test(url)
}
