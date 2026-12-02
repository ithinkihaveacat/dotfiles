# completions for jetpack

# Disable file completions by default
complete -c jetpack -f

# Main help
complete -c jetpack -s h -l help -d 'Display help'

# Subcommands
complete -c jetpack -n __fish_use_subcommand -a version -d 'Get version for a package'
complete -c jetpack -n __fish_use_subcommand -a list -d 'List versions or dependencies'
complete -c jetpack -n __fish_use_subcommand -a resolve -d 'Convert class or Kotlin function to Maven coordinate'
complete -c jetpack -n __fish_use_subcommand -a source -d 'Download and extract source JARs'
complete -c jetpack -n __fish_use_subcommand -a javadoc -d 'Download and extract Javadoc HTML JARs'
complete -c jetpack -n __fish_use_subcommand -a inspect -d 'Resolve symbol and download source or Javadoc'
complete -c jetpack -n __fish_use_subcommand -a search -d 'Search for artifacts by package, class, or Kotlin function'
complete -c jetpack -n __fish_use_subcommand -a doctor -d 'Report dependencies, offline mode, and cache state'

# version subcommand
complete -c jetpack -n '__fish_seen_subcommand_from version' -s h -l help -d 'Display help'
complete -c jetpack -n '__fish_seen_subcommand_from version' -a 'ALPHA BETA RC STABLE LATEST SNAPSHOT' -d 'Symbolic version type'

# resolve subcommand
complete -c jetpack -n '__fish_seen_subcommand_from resolve' -s h -l help -d 'Display help'

# source subcommand
complete -c jetpack -n '__fish_seen_subcommand_from source' -s h -l help -d 'Display help'
complete -c jetpack -n '__fish_seen_subcommand_from source' -s o -l output -r -d 'Specify output directory'
complete -c jetpack -n '__fish_seen_subcommand_from source' -l find -r -d 'Locate matching file'
complete -c jetpack -n '__fish_seen_subcommand_from source' -a 'ALPHA BETA RC STABLE LATEST SNAPSHOT' -d 'Symbolic (floating) version'

# javadoc subcommand
complete -c jetpack -n '__fish_seen_subcommand_from javadoc' -s h -l help -d 'Display help'
complete -c jetpack -n '__fish_seen_subcommand_from javadoc' -s o -l output -r -d 'Specify output directory'
complete -c jetpack -n '__fish_seen_subcommand_from javadoc' -l find -r -d 'Locate matching HTML page'
complete -c jetpack -n '__fish_seen_subcommand_from javadoc' -a 'ALPHA BETA RC STABLE LATEST SNAPSHOT' -d 'Symbolic (floating) version'

# inspect subcommand
complete -c jetpack -n '__fish_seen_subcommand_from inspect' -s h -l help -d 'Display help'
complete -c jetpack -n '__fish_seen_subcommand_from inspect' -s o -l output -r -d 'Specify output directory'
complete -c jetpack -n '__fish_seen_subcommand_from inspect' -a 'ALPHA BETA RC STABLE LATEST SNAPSHOT' -d 'Symbolic (floating) version'

# list subcommands
complete -c jetpack -n '__fish_seen_subcommand_from list; and not __fish_seen_subcommand_from versions dependencies' -a versions -d 'List all versions for a given Maven artifact'
complete -c jetpack -n '__fish_seen_subcommand_from list; and not __fish_seen_subcommand_from versions dependencies' -a dependencies -d 'List direct Maven dependencies for an artifact'

# list versions
complete -c jetpack -n '__fish_seen_subcommand_from list; and __fish_seen_subcommand_from versions' -s h -l help -d 'Display help'

# list dependencies
complete -c jetpack -n '__fish_seen_subcommand_from list; and __fish_seen_subcommand_from dependencies' -s h -l help -d 'Display help'
complete -c jetpack -n '__fish_seen_subcommand_from list; and __fish_seen_subcommand_from dependencies' -a 'ALPHA BETA RC STABLE LATEST SNAPSHOT' -d 'Symbolic version'

# search subcommand
complete -c jetpack -n '__fish_seen_subcommand_from search' -s h -l help -d 'Display help'
complete -c jetpack -n '__fish_seen_subcommand_from search' -l force -d 'Force cache rebuild'

# doctor subcommand
complete -c jetpack -n '__fish_seen_subcommand_from doctor' -s h -l help -d 'Display help'
