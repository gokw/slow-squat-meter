#!/usr/bin/env bash
# docs/voice/*.mp3 を Piper TTS で作り直す。
# 使い方: tools/voice/generate.sh [話者ID]   （既定: libritts の話者 0）
# 必要: python3, pip, ffmpeg, curl
# 声のモデル: Piper の LibriTTS high（データは CC BY 4.0、一から学習）
#   ※ lessac は元データが研究目的限定のため使わないこと
set -euo pipefail
SPEAKER="${1:-0}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
WORK="${TMPDIR:-/tmp}/ssm-voice"
OUT="$ROOT/docs/voice"
mkdir -p "$WORK"
cd "$WORK"

python3 -c "import piper" 2>/dev/null || pip install piper-tts
if [ ! -f en-us-libritts-high.onnx ]; then
  curl -sSfL -o v.tar.gz https://github.com/rhasspy/piper/releases/download/v0.0.2/voice-en-us-libritts-high.tar.gz
  tar xzf v.tar.gz
fi

# ファイル名|読み上げる文
WORDS='
ten|Ten!
nine|Nine!
eight|Eight!
seven|Seven!
six|Six!
five|Five!
four|Four!
three|Three!
two|Two!
one|One!
down|Down.
up|Up.
hold|Hold.
halfway|Halfway!
three_more|Three more!
last_one|Last one!
one_more_set|One more set?
great_work_today|Great work today!
goodjob|Good job!
great_job|Great job!
awesome|Awesome!
well_done|Well done!
nice_work|Nice work!
you_did_it|You did it!
strong_choice|Strong choice!
you_won|You won!
proud|I'"'"'m proud of you!
'
echo "$WORDS" | while IFS='|' read -r name text; do
  [ -z "$name" ] && continue
  echo "$text" | python3 -m piper -m en-us-libritts-high.onnx -s "$SPEAKER" -f "$name.wav" 2>/dev/null
  # 前後の無音を削って mp3 に
  ffmpeg -nostdin -y -loglevel error -i "$name.wav" \
    -af "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse" \
    -b:a 96k "$OUT/$name.mp3"
  printf '%-18s %ss\n' "$name" "$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT/$name.mp3")"
done
echo "done -> $OUT （1語が1秒を超えると次の語と重なるので注意）"
