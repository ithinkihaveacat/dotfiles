# Fish completion script for attest

set -l commands subject challenge fetch record status require

complete -c attest -f
complete -c attest -s h -l help -d 'Show help and exit'
complete -c attest -n "not __fish_seen_subcommand_from $commands" -l plugin-template -d 'Print a starter workspace backend plugin'

complete -c attest -n "not __fish_seen_subcommand_from $commands" -a subject -d 'Print live working-tree digest'
complete -c attest -n "not __fish_seen_subcommand_from $commands" -a challenge -d 'Snapshot tree and issue a review nonce'
complete -c attest -n "not __fish_seen_subcommand_from $commands" -a fetch -d 'Print untrimmed review brief for a nonce'
complete -c attest -n "not __fish_seen_subcommand_from $commands" -a record -d 'Record a pass or fail verdict'
complete -c attest -n "not __fish_seen_subcommand_from $commands" -a status -d 'Show attestation state for live tree'
complete -c attest -n "not __fish_seen_subcommand_from $commands" -a require -d 'Exit 0 if a non-expired pass matches'

complete -c attest -n "__fish_seen_subcommand_from subject challenge status require" -l target -xa "(__fish_complete_directories)" -d 'Target repository or workspace path'
complete -c attest -n "__fish_seen_subcommand_from subject challenge status require" -l repo -xa "(__fish_complete_directories)" -d 'Repository path (alias for --target)'
complete -c attest -n "__fish_seen_subcommand_from challenge status require" -l predicate -x -d 'Predicate identifier'
complete -c attest -n "__fish_seen_subcommand_from challenge status require" -l rubric -r -F -d 'Skill-owned rubric file'
complete -c attest -n "__fish_seen_subcommand_from challenge status require" -l var -x -d 'Template/context variable (KEY=VAL)'
complete -c attest -n "__fish_seen_subcommand_from status require" -l after -x -d 'Require challenge created at or after ISO-8601 UTC timestamp'
complete -c attest -n "__fish_seen_subcommand_from challenge" -l ttl -x -d 'Challenge lifetime in seconds'
complete -c attest -n "__fish_seen_subcommand_from challenge record" -l issuer -x -d 'Issuer label'
complete -c attest -n "__fish_seen_subcommand_from fetch record status require" -l nonce -x -d 'Challenge nonce'
complete -c attest -n "__fish_seen_subcommand_from record" -l subject -x -d 'Tree digest (worktree-sha256:<hex>)'
complete -c attest -n "__fish_seen_subcommand_from record" -l status -xa "pass fail" -d 'Review verdict'
complete -c attest -n "__fish_seen_subcommand_from record" -l summary -x -d 'Concise review summary'
complete -c attest -n "__fish_seen_subcommand_from record" -l blocker -x -d 'Concrete defect blocking pass'
complete -c attest -n "__fish_seen_subcommand_from $commands" -l json -d 'Print JSON'
