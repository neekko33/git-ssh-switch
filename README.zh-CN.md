# git-ssh-switch

[English](README.md)

用 `gits` 为工作和个人 GitHub 账号分别设置 SSH 密钥和提交身份。每个仓库都可以使用不同的账号，全局 Git 配置保持不变。

## 安装

需要 Git、OpenSSH、npm，以及 Node.js 18.17 以上的 18.x 版本或 20.5 及以上版本。为每个 GitHub 账号准备一对独立的密钥。可参阅 GitHub 的[生成 SSH 密钥](https://docs.github.com/zh/authentication/connecting-to-github-with-ssh/generating-a-new-ssh-key-and-adding-it-to-the-ssh-agent)和[将公钥添加到账号](https://docs.github.com/zh/authentication/connecting-to-github-with-ssh/adding-a-new-ssh-key-to-your-github-account)指南。

```sh
npm install -g git-ssh-switch
gits --help
```

## 添加账号

每个账号运行一次 `gits add`。以工作账号为例，按提示填写以下信息。

| 提示项 | 示例 | 用途 |
| --- | --- | --- |
| 用户名 | `Alex Work` | 选择账号时的名称，也是提交记录里的 `user.name` |
| 邮箱 | `alex@example.com` | 提交记录里的 `user.email` |
| 私钥路径 | `~/.ssh/id_ed25519_work` | SSH 认证。只填写文件路径，切勿粘贴私钥内容 |
| SSH 主机别名 | `work.github.com` | 每个账号使用不同的别名，须以 `.github.com` 结尾 |

运行 `gits ls` 查看账号，运行 `gits test` 为每个别名执行 `ssh -T`。请核对 GitHub 欢迎消息里的用户名。GitHub 不提供交互式终端，认证成功后也可能返回状态码 1。

## 克隆仓库或切换账号

从 GitHub 复制形如 `git@github.com:OWNER/REPO.git` 的原始 SSH 地址。切换账号时也使用这个地址。工具只支持这种格式，不支持 HTTPS 或其他托管平台。

```sh
gits clone git@github.com:OWNER/REPO.git
# 也可以在地址后指定目录，再追加 Git 参数
gits clone git@github.com:OWNER/REPO.git my-copy --depth 1 --branch main
```

选择 `Alex Work` 后，克隆地址会变成 `git@work.github.com:OWNER/REPO.git`。Git 会把该账号的用户名和邮箱写入新仓库的本地配置。目录可以省略，指定目录时请将它放在 Git 参数前面。

已有仓库可以在根目录或任意子目录运行以下命令。

| 命令 | 远程地址 | 提交身份 |
| --- | --- | --- |
| `gits origin git@github.com:OWNER/REPO.git` | 使用所选账号的别名添加或更新 `origin` | 设置本地用户名和邮箱 |
| `gits local` | 保持不变 | 设置本地用户名和邮箱 |

`origin` 会保留分支跟踪关系和单独配置的推送地址。如果推送时仍使用其他账号，可以用以下命令核对拉取地址、推送地址和提交身份。

```sh
git remote -v
git config --local user.name
git config --local user.email
```

## 配置与清理

- `gits add` 将账号信息保存至 `~/.gss/config.json`，其中只记录密钥路径。再次使用同一用户名时会询问是否替换账号。每个别名只能分配给一个账号。
- 首次添加账号时，若已有 `~/.ssh/config`，工具会先将其备份至 `~/.ssh/config.backup-<时间戳>`，再把带起止标记的配置区块放在文件开头。别名通过 443 端口连接 `ssh.github.com`，使用 `User git` 和 `IdentitiesOnly yes`。自定义配置请写在结束标记下方。
- `gits remove` 删除一个账号及其别名。`gits reset` 清除所有账号和托管区块。两者都需要确认，均保留密钥、备份、其他 SSH 配置和现有仓库。若仓库仍在使用已删除的别名，请用 `gits origin` 重新指定账号。
- 如果旧版工具曾替换整个 SSH 配置，下次修改或重置时会核对旧文件，并在恢复时间戳最新的备份前请求确认。没有备份时只移除自动生成的配置。若托管区块被手动修改，或写入会替换符号链接，工具会停止操作。

## 本地开发

```sh
npm ci
npm run typecheck
npm test
npm run dev -- --help
```

`npm test` 会先构建 CLI，再运行 Jest，并将覆盖率报告写入 `coverage/`。集成测试使用临时主目录和本地 Git 仓库，无需 GitHub 凭据。也可以单独执行 `npm run build`，再用 `npm start -- --help` 运行编译后的 CLI。

[MIT 许可证](LICENSE)
