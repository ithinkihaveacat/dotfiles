# Command Index

<!-- markdownlint-disable MD013 -->

## Contents

- [skill](#skill)
- [permission](#permission)
- [mcp](#mcp)
- [andon](#andon)
- [agent](#agent)

## skill

The block below is `scripts/skill --help`, kept in sync by
`command-index-format`.

<!-- generated: ../scripts/skill --help -->

```text
Usage: skill [-C DIR] [--scope SCOPE] <command> [skill...]

Manage agent skills in the directories each installed agent reads for the
chosen scope:
  user       symlinks in ~/.claude/skills (Claude), ~/.agents/skills (Codex,
             OpenCode) and ~/.gemini/config/skills (Antigravity, Jetski) --
             holds baseline default skills reconciled by install.sh
  workspace  copies (with metadata.source in SKILL.md) in .claude/skills and
             .agents/skills at the repository's skill anchor, plus a block in
             .git/info/exclude (the default)
  session    copies (with metadata.source in SKILL.md) in the calling agent's
             own session: $AGENT_SESSION_DIR/.claude/skills (Claude) or
             brain/<id>/.agents/skills (Antigravity, Jetski); only launchers
             that give a session its own directory support it (see the
             agent-config skill, references/model.md)

Commands:
  add [-q] [-p|--prune] SPEC...
                       Install a skill from 'skill catalog' (NAME or
                       NAMESPACE:NAME) or a local skill directory path;
                       --prune removes unlisted managed entries in the scope
  add [-q] [-p|--prune] -
                       Read skill names from stdin
  remove [-q] NAME...  Remove a skill's entries and exclude records (alias: rm)
  list [--json]        List installed skills in the scope
  clean                Remove all managed skill entries in the scope
  doctor [--json]      Check the scope's links, copies and catalog (read-only)
  bundle [SPEC...]     Package skills into an archive or directory
  update SPEC...       Refresh workspace/session copies from their source and
                       re-fetch plugin-provided catalog entries; --all for all,
                       --catalog to refresh the whole metadata index
  catalog [--json]     List plugin-provided skills and sources; --json outputs
                       NDJSON (one JSON object per line) with description and
                       structural profile (scripts/, references/, tests/ counts)
  resolve SPEC         Print the source path 'add SPEC' would resolve to
  show/info SPEC       Show details and metadata of a skill
  mcp [SCOPE]          Serve skills over MCP, to agents that cannot read them
                       from disk; see 'skill mcp --help'

Options:
  -C, --directory DIR  Run as if started in DIR instead of the current directory
  --scope SCOPE        'user', 'workspace' (default) or 'session'; only add,
                       remove, list, doctor, clean and update take a scope
                       other than 'workspace'
  --offline            Never fetch remote skills or metadata over the network
                       (same as AGENT_OFFLINE=1)
  --help, -h           Display this help message and exit
  --plugin-template    Output a template/documentation for creating a Workspace plugin

Environment:
  AGENT_OFFLINE      Set to 1 to never fetch remote skills, serving whatever
                     has already been downloaded (at any age) instead. A skill
                     that has never been fetched is an error, not a guess.
  AGENT_SESSION_DIR  Session directory for --scope session under Claude; set
                     with AGENT_SESSION_ID by the claude wrapper, and honored
                     only while AGENT_SESSION_ID matches CLAUDE_CODE_SESSION_ID
  SKILL_CACHE_DIR    Cache directory for remote skills and catalog metadata
                     (default: ${XDG_CACHE_HOME:-$HOME/.cache}/skill)

Examples:
  skill add adb
  skill --scope session add jetpack
  skill --scope user add workspace-tools
  printf '%s\n' adb jetpack | skill --scope session add -
  skill list --json
```

<!-- /generated -->

## permission

The block below is `scripts/permission --help`, kept in sync by
`command-index-format`.

<!-- generated: ../scripts/permission --help -->

```text
Usage: permission <command> [arguments]

Manage agent tool and filesystem permissions across all detected local
agents (Jetski CLI & Web, Antigravity, Claude Code, and Codex).

Namespaces:
  cmd add PATTERN...       Add command patterns to allowlist (--deny / --ask)
  cmd remove PATTERN...    Remove command patterns (alias: rm)
  cmd list                 List command rules per agent (alias: ls)

  path add PATH...         Grant access to filesystem directories (--ro for read-only)
  path remove PATH...      Revoke filesystem directory access (alias: rm)
  path list                List granted paths per agent (alias: ls)

Commands:
  list                     List all permission rules (commands and paths; alias: ls)
  apply                    Pre-approve safe commands and paths from installed skills
  clean [cmd|path]         Clear configured permission rules (default: all)
  doctor                   Report missing or drifted rules across commands and paths

Options:
  --agent NAME             Operate on a single agent backend
                           (agy, jetski, jetski-web, claude, codex)
  --help                   Display this help message and exit
  --plugin-template        Output a template/documentation for creating a Permission plugin

Agents:
  agy, jetski,       Antigravity / Jetski CLI & Web. User-wide: rules live in
  jetski-web         ~/.gemini/antigravity-cli/settings.json (agy),
                     ~/.gemini/jetski/cli/settings.json (jetski CLI), and
                     ~/.gemini/config/config.json (jetski-web; also synced by
                     jetski when ~/.gemini/config exists) and apply to every
                     workspace. Command patterns become command(regex:...)
                     rules; native resource grants (e.g. read_file(*)) are
                     preserved verbatim. Path grants become read_file/write_file
                     grants and enable allowNonWorkspaceAccess.
  claude             Claude Code. Workspace-local for commands (.claude/settings.local.json);
                     path grants update additionalDirectories and Read/Write rules
                     (workspace-local or user-wide via --global in ~/.claude/settings.json).
                     Patterns become Bash(PATTERN:*) prefix rules; deny beats ask
                     beats allow. 'allow' only skips the approval prompt and
                     leaves Claude Code's sandbox settings unchanged.
  codex              Codex CLI. Workspace-local: rules live in the untracked
                     .codex/rules/permission.rules, which Codex loads only for
                     trusted projects. User-wide write grants update writable_roots
                     in $CODEX_HOME/config.toml. Patterns become prefix_rule()
                     token prefixes; ask and deny map to Codex's prompt and
                     forbidden, and the most restrictive match wins. 'allow'
                     also runs the command outside the Codex sandbox without
                     prompting, a stronger grant than the other agents give.
```

<!-- /generated -->

## mcp

The block below is `scripts/mcp --help`, kept in sync by `command-index-format`.

<!-- generated: ../scripts/mcp --help -->

```text
Usage: mcp <command> [options] [arguments]

Manage the MCP servers configured for each installed agent: Claude Code
(claude), Codex (codex), OpenCode (opencode) and Antigravity (agy), and read
the request logs of this repository's own MCP servers.

Commands:
  list [--json]              List configured servers per agent and scope
                             (alias: ls)
  add NAME URL               Add a remote (streamable HTTP) server
  add NAME -- COMMAND [ARG...]
                             Add a local (stdio) server
  remove NAME...             Remove servers from the scope (alias: rm)
  doctor                     Check that each agent's MCP configuration is
                             usable (read-only)
  logs [PATH...]             Print this repository's MCP servers' request
                             records (see 'mcp logs --help')

Options:
  --agent NAME               Operate on one agent (claude, codex, opencode or
                             agy); by default, every installed agent
  --scope SCOPE              'user' or 'workspace'; add and remove default to
                             'user', list and doctor read both
  -e, --env KEY=VALUE        (add) Environment variable for a stdio server;
                             repeatable
  -H, --header 'NAME: VALUE' (add) HTTP header for a remote server; repeatable
  --json                     (list) Print servers as a JSON array
  -h, --help                 Display this help message and exit

Scopes:
  user       claude: mcpServers in ~/.claude.json; codex: ~/.codex/config.toml;
             opencode: ~/.config/opencode/opencode.json(c); agy:
             ~/.gemini/config/mcp_config.json
  workspace  claude: the repository's entry in ~/.claude.json (Claude's local
             scope, where add writes) and .mcp.json (Claude's project scope);
             opencode: opencode.json(c) or .opencode/opencode.json(c) at the
             repository root; agy: .agents/mcp_config.json at the repository
             root (excluded via .git/info/exclude); codex has no workspace scope

Examples:
  # Add a remote server for every installed agent
  mcp add context7 https://mcp.context7.com/mcp

  # Add a stdio server to Claude Code only, for this repository
  mcp add --agent claude --scope workspace everything -- npx -y @modelcontextprotocol/server-everything

  # Pass a token through from the environment at add time
  mcp add api https://mcp.example.com/mcp --header "Authorization: Bearer $API_TOKEN"

  # Name the servers some agent has but Codex lacks
  mcp list --json | jq -r 'group_by(.name)[] | select(all(.agent != "codex")) | .[0].name'

add and remove run each agent's own CLI (claude mcp, codex mcp, opencode mcp
add, agy mcp); OpenCode has no remove command, so remove edits its config file
and keeps the file's comments, and agy mcp has no workspace scope, so workspace
add and remove edit .agents/mcp_config.json directly. add skips an agent that
already has the server in the scope, and refuses before changing anything when
an agent cannot take the server (codex mcp add cannot set headers). add does not
log in to a remote server that uses OAuth; use the agent's own login (claude:
/mcp, codex: codex mcp login NAME, opencode: opencode mcp auth NAME, agy: /mcp).
--env and --header values are written as given; list shows only their names.
```

<!-- /generated -->

### mcp logs

`mcp logs` runs `scripts/mcp-logs`; the record format is in
[MCP request logs](mcp-logs.md).

<!-- generated: ../scripts/mcp-logs --help -->

```text
Usage: mcp logs [OPTIONS] [PATH...]
       mcp logs --serve [SERVE OPTIONS] [PATH...]

Print the request records of this repository's MCP servers, merged from any
number of logs, oldest first.

Arguments:
  PATH                A log file, or a directory of logs (default:
                      $XDG_STATE_HOME)

Options:
  -h, --help          Display this help message and exit
  -n, --tail N        Print the last N records, or 'all' (default: 10; all
                      with --since or --summary)
  --since WHEN        Only records from WHEN on: an age (30m, 1h, 2d, 1w) or a
                      date or time (2026-11-01, 2026-11-01T09:00)
  --server NAME       Only this server's records (taskgo, skill, ...);
                      repeatable
  -f, --follow        Keep printing records as they are written, across
                      rotations
  --json              Print each record as a JSON line, or the summary as JSON
  --summary           Print statistics over the records instead of the records
  --gap SECS          With --summary, the longest pause within a chain
                      (default: 120)

Serve options:
  --serve             Serve a live page of the latest records and their
                      summary; must be the first argument
  --host HOST         HTTP address (default: 127.0.0.1)
  --port PORT         HTTP port (default: 8792)
  --allow-host HOST   Without Access, also accept requests addressed to HOST
  --title TEXT        Page title (default: MCP_LOGS_TITLE or 'Request logs')
  --access-team HOST  Cloudflare Access team domain (default:
                      MCP_LOGS_ACCESS_TEAM)
  --access-aud AUD    Cloudflare Access application audience tag (default:
                      MCP_LOGS_ACCESS_AUD)

Examples:
  # The last ten requests to any server on this machine
  mcp logs

  # Every pinboard request of the last day, as JSON, failures only
  mcp logs --server pinboard --since 1d --json | jq 'select(.outcome != "ok")'

  # Watch requests arrive, from servers whose logs share a volume
  mcp logs -f /srv/mcp-logs

  # A week's statistics, and taskgo's commonest call sequences
  mcp logs --summary --since 7d
  mcp logs --summary --json --server taskgo | jq '.sequences[:3]'

  # Requests per tool since a date
  mcp logs -n all --since 2026-11-01 --json | jq -r .tool | sort | uniq -c

  # A live page on loopback, then behind Cloudflare Access for a volume
  mcp logs --serve
  mcp logs --serve --host 0.0.0.0 --access-team example.cloudflareaccess.com \
    --access-aud AUD /srv/mcp-logs

Each server writes its own log (taskgo mcp, skill mcp, pinboard mcp, andon
mcp): $XDG_STATE_HOME/<server>/mcp.jsonl by default, rotated to mcp.jsonl.1
to .4. With no PATH, every such log in $XDG_STATE_HOME (else
~/.local/state) is read. A PATH may be a log file, a directory holding
mcp.jsonl, or a directory of server directories. A server is named by its
log's directory.

A line gives the record's time (UTC), server, method (or a background job's
name), tool, outcome and duration, then its arguments and other fields as
KEY=VALUE. --json prints each record as the server wrote it, with "server"
added. Records never hold content; see agent-config's references/mcp-logs.md
for the format.

--summary describes the records instead of printing them: requests and
outcomes; requests, failures, p50 and p95 latency and median result size per
server, per client (User-Agent, else transport) and per tool; and the
commonest runs of two or three tool calls in one caller's chains, by server
and client. A chain is one caller's tool calls to one server, each no more
than --gap seconds after the one before; records with no caller key (HTTP
without authentication) form no chains. It reads every record unless --tail
or --since limits them. A GET answered 405 is a client probing for a
server-initiated stream, which the transport lets the server decline:
summaries count it as a probe rather than a failure, and the live page hides
these rows unless "Show protocol probes" is ticked.

--serve serves one live page instead: the latest records, newest first, and
the summary, for every log or the servers ticked on it. The page polls the
reader, which reads only what was appended since; a log that appears later is
picked up. With --since, the page shows only records that recent. GET /up
answers without a token, for a proxy's health check, with the version and
source commit. Without --access-team and --access-aud the page listens on
loopback only and checks the Host header (--allow-host admits a tunnel's
name). With both, it may bind another --host and requires the
Cf-Access-Jwt-Assertion header on every other request, checking the token
against the team's certificates, issuer, audience, and expiry. A signal stops
it with exit status 0. --serve must come first, so that a permission rule for
'mcp logs --serve' can tell it from reading.

Environment:
  XDG_STATE_HOME                Where the servers' logs are (default:
                                ~/.local/state)
  MCP_LOGS_ACCESS_TEAM          Cloudflare Access team domain
  MCP_LOGS_ACCESS_AUD           Cloudflare Access application audience tag
  MCP_LOGS_ACCESS_CERTS_URL     Team certificate URL, for testing (default:
                                https://TEAM/cdn-cgi/access/certs)
```

<!-- /generated -->

## andon

The shared store, triage CLI and stdio MCP server behind Andon. Agents can pull
through a harness plugin or MCP; people and fix sessions can list, inspect,
resolve and dismiss alerts. See [Andon MCP](andon-mcp.md) for the MCP interface.

### Help

<!-- generated: ../scripts/andon --help -->

```text
usage: andon [-h] COMMAND ...

Record and triage Andon alerts: defects agents report in their own instructions, skills and tools.

positional arguments:
  COMMAND
    pull            Pull the cord: record a new alert
    list            List alerts, newest first
    show            Show one alert in full
    prompt          Print a Markdown fix prompt that ends by resolving the
                    alert
    resolve         Mark an alert resolved
    dismiss         Mark an alert dismissed (not a real defect)
    reopen          Reopen a resolved or dismissed alert
    stats           Count alerts by status, color, kind, source and
                    fingerprint
    level           Print or set the default trigger level
    clear-resolved  Delete every resolved and dismissed alert
    doctor          Check the store is writable and its files parse (not the
                    alerts in it)
    mcp             Serve Andon tools over MCP (stdio only)

options:
  -h, --help        show this help message and exit

Examples:
  andon list --color red
  andon show e790
  andon resolve e790 --all-matching --note "Fixed the script path in SKILL.md"

  # Hand an alert to a fresh agent, which fixes the source and resolves it
  andon prompt e790 | claude -p

  # Check the store is writable and its files parse
  andon doctor

  # Serve tools to a local MCP client
  andon mcp --stdio

Agents pull the cord through their harness integration (a native tool), not
this command. Alerts live in $ANDON_STATE_DIR, else
${XDG_STATE_HOME:-~/.local/state}/andon. Reads never take the store's lock, so
list, show, prompt and stats work from a read-only sandbox.

Environment:
  ANDON_STATE_DIR  Directory holding events.jsonl and config.json.
  ANDON_LEVEL      Default trigger level (1-5); overrides 'andon level'.
```

<!-- /generated -->

## agent

The block below is `scripts/agent --help`, kept in sync by
`command-index-format`.

<!-- generated: ../scripts/agent --help -->

```text
Usage: agent COMMAND [NAME...] [OPTIONS]

Install, update, sign in and check the coding agent CLIs on this machine.

Commands:
  list [NAME...]      Table of agents: installed or not, version, path
  install NAME...     Install agents with their vendors' installers
  update [NAME...]    Run each installed agent's own updater, then warn about
                      processes still running a replaced version
  login NAME...       Sign in to installed agents (auto-detects headless/SSH
                      to avoid opening a browser), check that it worked, and
                      restart the agent's service if it has failed
  doctor [NAME...]    Check each installed agent: where it is, and (on Linux)
                      no process still running an executable that an update
                      replaced; non-zero on warnings or failures

Names:
  claude              Claude Code
  codex               OpenAI Codex CLI
  opencode            OpenCode
  agy                 Antigravity CLI
  browse              browse, the browser-control MCP server, for OpenCode

Options:
  --no-browser        login: avoid opening a browser (device-code or URL flow)
  --browser           login: allow opening a browser even over SSH or headless
  --reauth            login: sign out first, then sign in again
  --quiet             doctor: print only warnings and failures, with their
                      fixes; print nothing when every check passes
  -h, --help          Display this help message and exit

Examples:
  agent list
  agent install opencode
  agent update claude
  agent login claude
  agent login codex --no-browser
  agent login claude --reauth
  agent doctor
  agent doctor --quiet

Configuration (shared context, hooks, plugins) is install.sh's job, not this
command's: run install.sh --only agents after installing. install runs each
vendor's own installer (downloaded first, then run) with the switches it
offers to leave shell startup files alone and skip prompts; installers may
still edit shell startup files, so install says so after each one. Agents
mostly update themselves; update runs their updaters now. install and update
need the network: install refuses, and update skips, when AGENT_OFFLINE is
set. Nothing here restarts a running agent: doctor says which processes need
a restart and how, and login restarts only a service that has failed or is
waiting to retry.
```

<!-- /generated -->
