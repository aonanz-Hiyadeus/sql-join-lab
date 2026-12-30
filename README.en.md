# SQL Join Lab

**Trace a SQL result back to the rows that produced it.** Connect columns, step through a query and inspect the records behind a count.

[简体中文](README.md) · [Showcase](https://aonanz-hiyadeus.github.io/sql-join-lab/?lang=en) · [Open the lab](https://aonanz-hiyadeus.github.io/sql-join-lab/lab.html?lang=en) · [Download Skill](https://aonanz-hiyadeus.github.io/sql-join-lab/sql-join-lab.zip)

![Football database with a highlighted join and row counts](docs/img/en-football-native.jpg)

## Why did three goals turn into six?

Player 11 scored three goals and received two cards. In **Football**, choose **Q19 · Double counting**. Step through both LEFT JOINs, then click **6** in the output. Each goal paired with both cards.

Aggregate goals and cards separately by player before joining the counts. Try the same idea in **Retail**. Joining two payment records to two order items turns a total of 60 into 120 for order 101.

## Choose your starting point

| Goal | Start here |
| --- | --- |
| Practice offline | Download [lab.html](https://aonanz-hiyadeus.github.io/sql-join-lab/lab.html?lang=en) and open it in a browser. Both sample databases are included. |
| Compare join types | Switch between INNER, LEFT, RIGHT and FULL on the showcase or choose JOIN types in the lab. |
| Use your own schema | Download the [Skill ZIP](https://aonanz-hiyadeus.github.io/sql-join-lab/sql-join-lab.zip) or run the generator with Node.js. |

On GitHub, select **Download raw file** on the file page. The showcase has direct download buttons.

<a id="install"></a>

## Install the Skill

[Choose an agent and copy a command](https://aonanz-hiyadeus.github.io/sql-join-lab/?lang=en#start) · [Download ZIP](https://aonanz-hiyadeus.github.io/sql-join-lab/sql-join-lab.zip)

Terminal installation pulls directly from GitHub. For options 2 and 3, extract the ZIP in your project root. For ZIP installs, check for `./sql-join-lab/SKILL.md`. For a remote agent, put the folder in its workspace. Review the files and back up any previous installation before proceeding.

**Option 1 · Terminal.** Run only the command for your tool from the project root. [Skills CLI](https://github.com/vercel-labs/skills) 1.13.1 requires Node.js 22.20+. The first npx run may need internet access. Confirm the project destination when prompted.

| Tool | Project install command | Manual destination |
| --- | --- | --- |
| Codex | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a codex --copy` | `.agents/skills/sql-join-lab/` |
| Claude Code | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a claude-code --copy` | `.claude/skills/sql-join-lab/` |
| Cursor | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a cursor --copy` | `.agents/skills/sql-join-lab/` |
| OpenCode | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a opencode --copy` | `.agents/skills/sql-join-lab/` |
| GitHub Copilot | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a github-copilot --copy` | `.agents/skills/sql-join-lab/` |
| Devin | `npx skills@1.13.1 add aonanz-Hiyadeus/sql-join-lab --skill sql-join-lab -a devin --copy` | `.agents/skills/sql-join-lab/` |

**Option 2 · Ask your agent.** Give a workspace-enabled agent the prompt below. The [installer](https://aonanz-hiyadeus.github.io/sql-join-lab/?lang=en#start) also prepares a prompt for each tool.

> Review ./sql-join-lab/SKILL.md and the bundled scripts. Copy the whole folder into .claude/skills/ for Claude Code or .agents/skills/ for the other five tools listed above. Stop if the target already exists. Verify SKILL.md and scripts/build.cjs. Leave global settings unchanged.

**Option 3 · Manual.** Copy the entire extracted folder to the target in the table. SKILL.md should be directly inside the target. The five tools using .agents share one copy in the same project.

The project paths were verified using local copies in isolated projects. Agent discovery depends on client support and workspace permissions. Open a new session in this project and try the prompt below. Generating HTML requires Node.js.

> Use sql-join-lab to turn schema.sql into an offline JOIN lab with synthetic data.

## Generate without an agent

Run these commands inside the extracted `sql-join-lab` folder. The generator is prebuilt.

```bash
node scripts/build.cjs examples/football-schema.sql football.html examples/join-cases.json
node scripts/build.cjs schema.sql my-lab.html
```

Use a new output filename and PostgreSQL CREATE TABLE statements. The optional JSON file supplies sample rows in column order, labels, cases and queries. See [football](sql-join-lab/examples/join-cases.json) and [retail](sql-join-lab/examples/store.json).

## In the lab

- Search for columns, follow foreign keys or drag between tables to build a join.
- Set breakpoints on logical steps. Compare rows added, dropped or repeated.
- Pin a result and edit sample values to test a hypothesis. Reloading restores samples. Save your query before changing databases.
- Choose English or Chinese and five light/dark styles. Export the full map or a path as SVG or PNG in the original palette.

![Retail database with twelve tables](docs/img/en-store-github.jpg)

## Limits and privacy

Use simple identifiers and single-column foreign keys inside CREATE TABLE statements. Composite primary keys are supported. The offline SQLite engine handles one SELECT with direct joins. WITH, derived tables and set operations are unsupported. Logical steps differ from physical query plans. Check dialect differences in your target database.

Queries stop after five seconds or more than 20,000 intermediate rows. Results show up to 300 rows. Complex expressions, aggregates and DISTINCT may limit lineage.

**The HTML includes all sample values.** Use synthetic or sanitized data before sharing. SQL runs in the browser. Files sent to an AI agent are subject to that service’s data settings.

## Maintenance

After editing the README files, run `npm ci --prefix tools` and `npm run readme --prefix tools`. Run `bash tools/package.sh` from the repository root to refresh the demo and ZIP. After editing source, first run `npm ci` and `bash rebuild.sh` inside `sql-join-lab/scripts`. The static site lives in `docs/`.

## License

SQL Join Lab uses the [MIT License](LICENSE). Third-party dependencies retain their respective licenses.

[Skill instructions](sql-join-lab/SKILL.md) · [Third-party notices](sql-join-lab/THIRD_PARTY.md)
