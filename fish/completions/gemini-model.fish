complete -c gemini-model -f
complete -c gemini-model -s h -l help -d "Display this help message and exit"
complete -c gemini-model -n "not __fish_seen_subcommand_from fast good deep" -a fast -d "Fast/cheap model tier"
complete -c gemini-model -n "not __fish_seen_subcommand_from fast good deep" -a good -d "Default/everyday model tier"
complete -c gemini-model -n "not __fish_seen_subcommand_from fast good deep" -a deep -d "Deep reasoning model tier"
