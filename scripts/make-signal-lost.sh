#!/usr/bin/env bash
# Generates public/scares/signal-lost.mp4: an original, copyright-free bundled scare made
# entirely by ffmpeg (TV static, then "I SEE YOU" with a synthesised screech).
# Requires ffmpeg with libx264 and the DejaVu Sans Bold font (fonts-dejavu-core on Debian).
set -euo pipefail
cd "$(dirname "$0")/.."
FONT="${FONT:-/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf}"
OUT="public/scares/signal-lost.mp4"
D=2.8   # total length (s)
H=1.15  # moment of the hit (s)

ffmpeg -hide_banner -loglevel error -y \
  -f lavfi -i "nullsrc=s=192x108:r=30:d=${D},geq=lum='random(1)*255':cb=128:cr=128,scale=960:540:flags=neighbor,format=yuv420p" \
  -f lavfi -i "aevalsrc='if(lt(t,${H}), 0.22*(2*random(0)-1), (0.55*sin(2*PI*(520*(t-${H})+380*(t-${H})*(t-${H}))) + 0.30*sin(2*PI*(790*(t-${H})+300*(t-${H})*(t-${H}))) + 0.35*(2*random(1)-1)) * exp(-0.35*(t-${H})))':s=44100:d=${D}" \
  -filter_complex "\
    [0:v]eq=brightness='if(lt(t,${H}),-0.15,-0.55)':eval=frame,\
    colorchannelmixer=rr=1:gg=0.12:bb=0.12:enable='gte(t,${H})'[bg];\
    [bg]drawtext=fontfile=${FONT}:text='I SEE YOU':fontcolor=0xff1a1a:fontsize=140:\
      x='(w-text_w)/2+rand(-14,14)':y='(h-text_h)/2+rand(-10,10)':\
      shadowcolor=black:shadowx=6:shadowy=6:enable='gte(t,${H})',\
    fade=t=out:st=$(echo "${D} - 0.3" | bc):d=0.3[v];\
    [1:a]alimiter=limit=0.95,afade=t=out:st=$(echo "${D} - 0.3" | bc):d=0.3[a]" \
  -map "[v]" -map "[a]" \
  -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart \
  -c:a aac -b:a 128k \
  "$OUT"

echo "wrote $OUT ($(du -h "$OUT" | cut -f1))"
