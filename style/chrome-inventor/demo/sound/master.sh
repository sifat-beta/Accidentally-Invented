#!/bin/sh
# master.sh video.mp4 mix.wav out.mp4 : master the mix to −11 LUFS integrated, true peak ≤ −1 dBTP, and mux it with the picture (video copied).
# Gain then a 4× oversampled limiter at −2.4 dBFS (AAC adds ~0.8 dB of inter-sample peak); the gain is corrected once from a second measurement (the limiter costs a little loudness).
set -e; LC_ALL=C; export LC_ALL
V="$1"; A="$2"; O="$3"; T=-11
D="$(dirname "$O")"; M="$D/.master.wav"
meas() { ffmpeg -hide_banner -nostats -i "$1" -af ebur128=peak=true -f null - 2>&1 | awk '/Summary/{s=1} s&&/ I:/{i=$2} s&&/Peak:/{p=$2} END{print i, p}'; }
chain() { ffmpeg -y -hide_banner -loglevel error -i "$A" -af "volume=${1}dB,aresample=192000,alimiter=limit=0.76:attack=1:release=60:level=false,aresample=48000" -c:a pcm_f32le "$M"; }
set -- $(meas "$A"); I0=$1
G=$(awk -v i="$I0" -v t="$T" 'BEGIN{printf "%.2f", t-i}'); chain "$G"
for k in 1 2; do set -- $(meas "$M"); G=$(awk -v g="$G" -v i="$1" -v t="$T" 'BEGIN{printf "%.2f", g+1.25*(t-i)}'); chain "$G"; done
ffmpeg -y -hide_banner -loglevel error -i "$V" -i "$M" -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 320k -ar 48000 -movflags +faststart "$O.tmp.mp4"
mv "$O.tmp.mp4" "$O"; rm -f "$M"
set -- $(meas "$O"); echo "master: $O  integrated $1 LUFS  true peak $2 dBTP (gain ${G} dB)"
