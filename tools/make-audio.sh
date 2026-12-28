#!/bin/zsh
# 產生單字語音檔：tools/audio-list.tsv（檔名<TAB>要念的字）→ audio/檔名.m4a
# 用 macOS 內建語音，不會出聲。重跑只補缺的檔。
cd "$(dirname "$0")/.."
VOICE="${VOICE:-Samantha}"; RATE="${RATE:-150}"
one(){ local f="$1" t="$2"; [ -s "audio/$f.m4a" ] && return 0
  say -v "$VOICE" -r "$RATE" -o "tools/tmp-aiff/$f.aiff" "$t" && afconvert -f m4af -d aac -b 48000 -c 1 "tools/tmp-aiff/$f.aiff" "audio/$f.m4a" && rm -f "tools/tmp-aiff/$f.aiff"; }
n=0
while IFS=$'\t' read -r f t; do one "$f" "$t" & n=$((n+1)); [ $((n%6)) -eq 0 ] && wait; done < tools/audio-list.tsv
wait
