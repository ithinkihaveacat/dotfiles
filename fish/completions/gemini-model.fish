complete -c gemini-model -f
complete -c gemini-model -s h -l help -d "Display this help message and exit"
complete -c gemini-model -n "not __fish_seen_subcommand_from fast good deep resolve" -a fast -d "Fast/cheap model tier"
complete -c gemini-model -n "not __fish_seen_subcommand_from fast good deep resolve" -a good -d "Default/everyday model tier"
complete -c gemini-model -n "not __fish_seen_subcommand_from fast good deep resolve" -a deep -d "Deep reasoning model tier"
complete -c gemini-model -n "not __fish_seen_subcommand_from fast good deep resolve" -a resolve -d "Resolve tier shorthand or pass model ID through"
complete -c gemini-model -n "__fish_seen_subcommand_from resolve" -a "fast good deep" -d "Model tier"
