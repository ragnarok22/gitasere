#!/usr/bin/env bash
# Contact sheet of an MP4 to review the design: contact-sheet.sh video.mp4 sheet.png 100 230 ...
set -euo pipefail
input=$1 output=$2
shift 2
expression=$(printf '+eq(n,%s)' "$@")
columns=5
rows=$(((($# + columns - 1)) / columns))
ffmpeg -y -v error -i "$input" \
  -vf "select='${expression:1}',scale=360:640,tile=${columns}x${rows}:padding=8:color=white" \
  -frames:v 1 -update 1 "$output"
