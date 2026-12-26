import {
  isInvalidText, isInvalidEmail, isInvalidFilePath, isInvalidHostName, isInvalidRepoUrl,
} from '../../src/utils/validate'
import { temporaryHome } from '../fixtures'

test('rejects empty or multiline names but accepts spaces', () => {
  for (const name of [null, '', ' ', 'a\nb']) expect(isInvalidText(name)).toBe(true)
  expect(isInvalidText('First Last')).toBe(false)
})

test('validates required email addresses', () => {
  for (const email of [null, '', ' ', 'a@b', 'no-at.com', 'a b@x.com']) {
    expect(isInvalidEmail(email)).toBe(true)
  }
  expect(isInvalidEmail('a+b@x.com')).toBe(false)
})

test('expands ~ and requires a regular file', () => {
  const files = temporaryHome()
  try {
    files.writeSsh('')
    expect(isInvalidFilePath('~/.ssh/config')).toBe(false)
    for (const file of [null, '', ' ', '~/.ssh', '~/missing', 'a\nb']) {
      expect(isInvalidFilePath(file)).toBe(true)
    }
  } finally {
    files.cleanup()
  }
})

test('requires a valid .github.com alias', () => {
  for (const host of [null, '', 'github.com', 'myhost', 'x .github.com', 'x..github.com',
    '-x.github.com', 'x-.github.com', 'x;bad.github.com', 'x\ny.github.com']) {
    expect(isInvalidHostName(host)).toBe(true)
  }
  expect(isInvalidHostName('work-1.github.com')).toBe(false)
})

test('only accepts GitHub SSH URLs that can be rewritten', () => {
  for (const url of [null, '', 'https://github.com/user/repo.git', 'git@host:user/repo.git',
    'git@github.com:user/repo', 'git@github.com:a/b/c.git', 'git@github.com:x/y z.git']) {
    expect(isInvalidRepoUrl(url)).toBe(true)
  }
  expect(isInvalidRepoUrl('git@github.com:org-1/repo.name.git')).toBe(false)
})
