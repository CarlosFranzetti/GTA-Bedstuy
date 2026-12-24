#!/usr/bin/env bash
# encode.sh <a|b|c> <loop.wav> <out.mp3> <title>: last 0.25 s of the loop + loop + first 0.25 s, mp3 160 kbit/s stereo.
set -e; n=$(ffprobe -v error -show_entries stream=duration_ts -of csv=p=0 "$2"); m=11025
ffmpeg -v error -y -i "$2" -filter_complex "[0]asplit=3[x][y][z];[x]atrim=start_sample=$((n-m)),asetpts=N/SR/TB[p];[z]atrim=end_sample=$m[q];[p][y][q]concat=n=3:v=0:a=1[o]" -map "[o]" -c:a libmp3lame -b:a 160k -map_metadata -1 -metadata title="$4" -metadata comment="Original title music for this game" "$3"
ls -l "$3"
