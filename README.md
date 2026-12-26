# git-ssh-switch

[简体中文](README.zh-CN.md)

Use separate GitHub accounts for work and personal repositories. The `gits` CLI pairs an SSH host alias with a private key and a Git commit identity. Each repository keeps its own settings. Your global Git identity stays unchanged.

## Install

You need Git, OpenSSH, npm and Node.js 18.17+ on the 18.x line or 20.5+. Each GitHub account needs its own SSH key pair. Follow GitHub's guides to [generate a key](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/generating-a-new-ssh-key-and-adding-it-to-the-ssh-agent) and [add its public key to the account](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account).

```sh
npm install -g git-ssh-switch
gits --help
```

## Set up an account

Run `gits add` once per account. For example, enter the following values for a work account.

| Prompt | Example | Used for |
| --- | --- | --- |
| Username | `Alex Work` | Account selection and Git `user.name` |
| Email | `alex@example.com` | Git `user.email` |
| Private key path | `~/.ssh/id_ed25519_work` | SSH authentication. Enter the path to the private key, never its contents |
| SSH alias | `work.github.com` | A unique host ending in `.github.com` |

Run `gits ls` to review accounts and `gits test` to run `ssh -T` for each alias. Check the username in GitHub's greeting. GitHub can return status 1 after successful authentication because it does not offer interactive shells.

## Clone or switch a repository

Copy the GitHub SSH URL in the form `git@github.com:OWNER/REPO.git`. Use the original URL even when switching accounts. HTTPS and other hosts are unsupported.

```sh
gits clone git@github.com:OWNER/REPO.git
# Or supply a destination and Git options after the URL
gits clone git@github.com:OWNER/REPO.git my-copy --depth 1 --branch main
```

Selecting `Alex Work` changes the clone URL to `git@work.github.com:OWNER/REPO.git`. Git saves the account's name and email in the cloned repository. The destination is optional and must come before any Git options.

For an existing repository, run one of these commands from its root or a subdirectory.

| Command | Remote URL | Commit identity |
| --- | --- | --- |
| `gits origin git@github.com:OWNER/REPO.git` | Adds or updates `origin` using the selected alias | Sets local name and email |
| `gits local` | Unchanged | Sets local name and email |

`origin` preserves branch tracking and any separate push URL. If pushes still use a different account, check both URLs and the local identity.

```sh
git remote -v
git config --local user.name
git config --local user.email
```

## Configuration and removal

- `gits add` saves the account in `~/.gss/config.json`. It stores the key path only. Reusing a username prompts for replacement. Each alias must be unique.
- On the first add, an existing `~/.ssh/config` is backed up to `~/.ssh/config.backup-<timestamp>`. The CLI puts a marked block at the top of the file. Aliases connect to `ssh.github.com` on port 443 with `User git` and `IdentitiesOnly yes`. Keep your custom settings below the closing marker.
- `gits remove` removes one account and its alias. `gits reset` removes all saved accounts and the managed block. Both require confirmation. Keys, backups, unrelated SSH settings and existing repositories are left in place. Reassign repositories that still use a removed alias with `gits origin`.
- If an older version replaced your SSH config, the next edit or reset checks the legacy file and asks before restoring the newest timestamped backup. With no backup, only the generated settings are removed. A modified managed block or a symlink that would be replaced stops the write.

## Development

```sh
npm ci
npm run typecheck
npm test
npm run dev -- --help
```

`npm test` builds the CLI, runs Jest and writes coverage to `coverage/`. Integration tests use temporary home directories and local Git repositories. They require no GitHub credentials. Use `npm run build` to compile separately and `npm start -- --help` to run the compiled CLI.

[MIT license](LICENSE)
