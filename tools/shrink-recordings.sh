#!/bin/bash
# Makes a smaller copy of every jam recording over 100 MB, so Google Drive plays it
# without the "Play anyway" virus-scan warning. Run it on the Mac where the band's jam
# folder is synced by Google Drive for desktop:
#
#   brew install ffmpeg            # once
#   bash tools/shrink-recordings.sh "<path to the synced jam folder>"
#
# Each copy is written next to its original as "<name> (small).mp3": mono, 96 kbps,
# about 43 MB per hour. Originals are never changed or deleted. Copies already made
# are skipped, so it is safe to run again. When Drive has uploaded the copies, rebuild
# the index (it prefers the small copy when both exist):
#
#   node tools/recordings-index.cjs "<path to the synced jam folder>"
set -euo pipefail
dir="${1:?usage: bash tools/shrink-recordings.sh <synced jam folder>}"
command -v ffmpeg >/dev/null || { echo "ffmpeg is missing: brew install ffmpeg"; exit 1; }
limit=$((100 * 1024 * 1024))
made=0; skipped=0
while IFS= read -r -d '' f; do
  case "$f" in *" (small).mp3") continue ;; esac
  size=$(stat -f%z "$f" 2>/dev/null || stat -c%s "$f")
  [ "$size" -le "$limit" ] && continue
  base="${f%.*}"; base="${base%.mp3}"
  out="$base (small).mp3"
  if [ -e "$out" ]; then skipped=$((skipped + 1)); continue; fi
  echo "→ $(basename "$f") ($((size / 1048576)) MB)"
  ffmpeg -nostdin -loglevel error -i "$f" -vn -ac 1 -b:a 96k -map_metadata 0 "$out.part.mp3"
  mv "$out.part.mp3" "$out"
  echo "  $(( $(stat -f%z "$out" 2>/dev/null || stat -c%s "$out") / 1048576 )) MB"
  made=$((made + 1))
done < <(find "$dir" -type f \( -iname '*.mp3' -o -iname '*.m4a' -o -iname '*.wav' -o -iname '*.mp4' -o -iname '*.mpeg' -o -iname '*.flac' -o -iname '*.ogg' \) -print0)
echo "Done: $made new small copies, $skipped already there."
