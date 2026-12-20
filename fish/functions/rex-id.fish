function rex-id --description 'Copy current Rex block ID to clipboard'
    if not set -q REX_BLOCK; or test -z "$REX_BLOCK"
        echo "rex-id: not in a Rex terminal" >&2
        return 1
    end

    printf '%s' "$REX_BLOCK" | pbcopy
    or return $status

    echo "$REX_BLOCK"
end
