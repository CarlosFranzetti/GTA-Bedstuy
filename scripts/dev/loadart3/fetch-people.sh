# usage: get.sh Group/Name ...  downloads one Rocketbox avatar (MIT) from Microsoft's repository
S=$(dirname "$0"); 
for a in "$@"; do grep "Avatars/$a/" $S/../hunt-people/rb_files.txt | grep -viE '\.(meta|max)$' | while read f; do o=$S/rb/${f#Assets/Avatars/}; [ -s "$o" ] && continue; mkdir -p "$(dirname "$o")"; echo "url=https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/$f"; echo "output=$o"; done; done | curl -sfZ --parallel-max 8 -K - ; echo rc $?
