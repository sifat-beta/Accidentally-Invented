# whisper_check.py <audio-or-video> <words.json>
# Transcribes the final film's audio with faster-whisper and compares it, word by word, with the script's aligned words
# (words.json: [{"text", "t0", "t1"}, ...]). Run it on the dry voice too: the mix should lose nothing against it (target ≥ 98 %).
#   $LIB/.venv/bin/python whisper_check.py film.mp4 voice/words.json
import sys, json, re, difflib
from faster_whisper import WhisperModel
m = WhisperModel('small.en', device='cpu', compute_type='int8')
segs, _ = m.transcribe(sys.argv[1], beam_size=5)
hyp = ' '.join(s.text for s in segs)
ref = ' '.join(w['text'] for w in json.load(open(sys.argv[2])))
norm = lambda s: re.sub(r"[^a-z0-9' ]", ' ', s.lower()).split()
a, b = norm(ref), norm(hyp)
sm = difflib.SequenceMatcher(None, a, b)
print('word match %.1f%%  (ref %d words, heard %d)' % (100 * sm.ratio(), len(a), len(b)))
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op != 'equal': print(op, ' '.join(a[i1:i2]), '->', ' '.join(b[j1:j2]))
