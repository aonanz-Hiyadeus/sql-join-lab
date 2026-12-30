# SQL Join Lab

**把一条 SQL 变成可以逐行检查的实验室。** 拖动字段建连接，按步骤看行数变化，点结果追到原始记录。

[English](README.en.md) · [展示站](https://aonanz-hiyadeus.github.io/sql-join-lab/) · [完整实验室](https://aonanz-hiyadeus.github.io/sql-join-lab/lab.html?lang=zh) · [下载 Skill](https://aonanz-hiyadeus.github.io/sql-join-lab/sql-join-lab.zip)

![足球库中，球员和进球通过编号连接，查询右侧展示每步行数](docs/img/zh-football-native.jpg)

## 从一个重复计数开始

11 号球员进了 3 球，领了 2 张牌。为什么查出来的进球数是 6？

1. 打开 **足球库**，在 SQL 编辑器上方选 **Q19 · 重复计数**。
2. 依次点两次 LEFT JOIN 对应的步骤。每粒进球都会配到两张牌。
3. 点结果里的 **6**。在数据溯源里看同一条进球记录出现了几次。

先把进球和领牌分别按球员汇总，再连接两份统计。电商库里也有同样的问题。订单 101 的两笔付款共 60 元，和两条订单明细直接连接后，求和得到 120 元。

## 选一种用法

| 我想做什么 | 从哪里开始 |
| --- | --- |
| 直接练习 | 下载 [lab.html](https://aonanz-hiyadeus.github.io/sql-join-lab/lab.html?lang=zh)，用浏览器打开。两个模拟库都在文件里，无需安装数据库。 |
| 看哪些行会留下 | 在展示站切换 INNER、LEFT、RIGHT、FULL，或打开实验室的「四种 JOIN」逐行检查。 |
| 看自己的表 | 下载 [Skill 压缩包](https://aonanz-hiyadeus.github.io/sql-join-lab/sql-join-lab.zip)，或用下面的 Node.js 命令生成。 |

在 GitHub 仓库里浏览时，打开对应文件后选择 **Download raw file**。在本地预览或部署的展示站可以直接使用下载按钮。

<a id="install"></a>

## 安装 Skill

[选择工具并复制命令](https://aonanz-hiyadeus.github.io/sql-join-lab/#start) · [下载 ZIP](https://aonanz-hiyadeus.github.io/sql-join-lab/sql-join-lab.zip)

终端命令直接从 GitHub 安装。选择方式二或三时，先把 ZIP 解压到项目根目录，确认有 `./sql-join-lab/SKILL.md`。用云端工具时，把文件夹放进远程项目。先检查脚本，如有旧版请备份。下面三种安装方式选一种即可。

**方式一 · 终端安装**　在项目根目录只运行所选工具的那一行，按提示确认项目内的目标路径。[Skills CLI](https://github.com/vercel-labs/skills) 1.13.1 需要 Node.js 22.20+，首次使用 npx 可能需要联网。

| AI 工具 | 项目安装命令 | 手动安装目标目录 |
| --- | --- | --- |
| Codex | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a codex --copy` | `.agents/skills/sql-join-lab/` |
| Claude Code | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a claude-code --copy` | `.claude/skills/sql-join-lab/` |
| Cursor | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a cursor --copy` | `.agents/skills/sql-join-lab/` |
| OpenCode | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a opencode --copy` | `.agents/skills/sql-join-lab/` |
| GitHub Copilot | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a github-copilot --copy` | `.agents/skills/sql-join-lab/` |
| Devin | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a devin --copy` | `.agents/skills/sql-join-lab/` |

**方式二 · 让 AI 安装**　把下面这段话发给能读写项目的 AI。也可以在[展示站](https://aonanz-hiyadeus.github.io/sql-join-lab/#start)直接复制所选工具的专属提示词。

> 请先检查 ./sql-join-lab/SKILL.md 和随附脚本。为 Claude Code 安装时把整个 sql-join-lab 文件夹复制到 .claude/skills/，为 Codex、Cursor、OpenCode、GitHub Copilot 或 Devin 安装时复制到 .agents/skills/。目标已存在就停下告诉我。检查目标里有 SKILL.md 和 scripts/build.cjs，不修改全局配置。

**方式三 · 手动安装**　把解压出的整个文件夹放到表中目标位置。确认目标目录下直接放着 SKILL.md。同一项目里使用 .agents 的五个工具共用一份文件。

已用本地副本在隔离项目验证安装目录。实际加载还取决于客户端版本和工作区权限。生成 HTML 需要 Node.js。安装后在同一个项目开新会话，试试这句话。

> 用 sql-join-lab 读取 schema.sql，用模拟数据生成一个离线 JOIN 实验室。

## 不用 AI 也能生成

在解压出的 `sql-join-lab` 目录内运行。已包含构建好的脚本，无需先装依赖。

```bash
node scripts/build.cjs examples/football-schema.sql football.html examples/join-cases.json
```

换成自己的表时，只需要包含 PostgreSQL CREATE TABLE 语句的文件。输出路径必须是新文件。

```bash
node scripts/build.cjs schema.sql my-lab.html
```

想放入样本和示例查询，可以在最后追加一个 JSON 文件路径。参考 [足球配置](sql-join-lab/examples/join-cases.json) 和 [电商配置](sql-join-lab/examples/store.json)。每行的值按建表时的列顺序填写。

## 工作区

- **关系图**　搜索字段，选择起点和终点找外键路径，也可以拖两个字段生成连接条件。
- **查询步骤**　点圆圈设断点。播放到指定步骤，比较前后哪些行新增、消失或重复。
- **验证猜想**　固定结果，修改样本后再比较。刷新会恢复原始样本，切库前请保存 SQL。
- **外观与导出**　中英文切换，五套风格各有深浅色。支持全图或路径的 SVG、PNG 导出，导出沿用原配色。

![电商示例中的订单、支付、明细与退款路径](docs/img/zh-store-github.jpg)

## 使用边界

- 结构解析支持简单表名、单列外键和复合主键。请将外键写进建表语句。暂不支持复合外键。
- 浏览器使用 SQLite 执行单条 SELECT。逻辑步骤不等同于数据库的执行计划。暂不支持 WITH、派生表和集合运算。PostgreSQL 方言差异请在目标库核对。
- 中间结果超过 20,000 行或运行超过 5 秒会停止。结果最多显示 300 行。复杂表达式、去重和聚合的来源可能无法可靠追踪。
- **HTML 内含全部样本值。** 分享前请使用模拟或脱敏数据。离线 SQL 在浏览器运行，交给 AI 助手的文件则受对应服务的数据规则约束。

## 维护

修改 README 后，在仓库根目录运行 `npm ci --prefix tools` 和 `npm run readme --prefix tools`。运行 `bash tools/package.sh`，更新展示站的 HTML 和 ZIP。修改源码后，先在 `sql-join-lab/scripts` 里执行 `npm ci` 和 `bash rebuild.sh`。展示站位于 `docs/`，可以直接打开，也可以作为静态站点托管。

## 许可证

本项目采用 [MIT 许可证](LICENSE)。第三方依赖保留各自的许可证。

[技能说明](sql-join-lab/SKILL.md) · [第三方依赖声明](sql-join-lab/THIRD_PARTY.md)
