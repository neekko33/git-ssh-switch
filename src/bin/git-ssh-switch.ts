#!/usr/bin/env node
import { Command } from 'commander'
import { redBright } from 'yoctocolors-cjs'
import addAction from '../commands/add'
import listAction from '../commands/list'
import testAction from '../commands/test'
import cloneAction from '../commands/clone'
import originAction from '../commands/origin'
import localAction from '../commands/local'
import removeAction from '../commands/remove'
import resetAction from '../commands/reset'

const program = new Command()
  .name('gits')
  .description('Manage GitHub SSH aliases and repository-local Git identities')
  .version(require('../../package.json').version)
  .enablePositionalOptions()

program.command('add').description('Add or replace an account and SSH alias').action(addAction)
program.command('ls').description('List saved accounts').action(listAction)
program.command('test').description('Run ssh -T for each account').action(testAction)

program.command('clone <repository> [args...]')
  .description('Clone a GitHub repository and set its local Git identity')
  .usage('<repository> [directory] [git clone options...]')
  .passThroughOptions()
  .action(cloneAction)

program.command('origin <repository>')
  .description('Add or update origin and set the local Git identity')
  .action(originAction)

program.command('local').description('Set only the local Git identity').action(localAction)
program.command('remove').description('Remove one account and its SSH alias').action(removeAction)
program.command('reset').description('Remove all accounts and managed SSH aliases').action(resetAction)

program.parseAsync().catch((error: unknown) => {
  console.error(redBright(error instanceof Error ? error.message : String(error)))
  process.exitCode = 1
})
