# completions for gemini-api-doctor
complete -c gemini-api-doctor -f
complete -c gemini-api-doctor -s h -l help -d 'Show this help message and exit'
complete -c gemini-api-doctor -l model -x -d 'Ping a single model'
complete -c gemini-api-doctor -l base-url -x -d 'Base URL for a Gemini-compatible API endpoint'
complete -c gemini-api-doctor -l bearer -d 'Send API key in Authorization: Bearer header'
complete -c gemini-api-doctor -s H -l header -x -d 'Extra HTTP header (NAME:VALUE)'
