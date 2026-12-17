# Fish completion script for agent

set -l commands list install update login doctor

complete -c agent -f
complete -c agent -s h -l help -d 'Show help and exit'

complete -c agent -n "not __fish_seen_subcommand_from $commands" -a list -d 'Table of agents: installed, version, path'
complete -c agent -n "not __fish_seen_subcommand_from $commands" -a install -d "Install agents with their vendors' installers"
complete -c agent -n "not __fish_seen_subcommand_from $commands" -a update -d "Run each installed agent's own updater"
complete -c agent -n "not __fish_seen_subcommand_from $commands" -a login -d 'Sign in to installed agents'
complete -c agent -n "not __fish_seen_subcommand_from $commands" -a doctor -d 'Check configuration and stale running versions'

complete -c agent -n "__fish_seen_subcommand_from $commands" -a 'claude codex opencode agy browse' -d Agent
complete -c agent -n "__fish_seen_subcommand_from login" -l no-browser -d 'Avoid opening a browser'
complete -c agent -n "__fish_seen_subcommand_from login" -l browser -d 'Allow opening a browser'
complete -c agent -n "__fish_seen_subcommand_from login" -l reauth -d 'Sign out first, then sign in again'
complete -c agent -n "__fish_seen_subcommand_from doctor" -l quiet -d 'Only warnings and failures'
