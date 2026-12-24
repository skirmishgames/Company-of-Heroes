"""Record the turn guide narration with Kokoro voice am_michael.

Needs node, ffmpeg, kokoro-onnx, soundfile and the two Kokoro model files.
Usage: python3 tools/narrate.py <folder holding kokoro-v1.0.onnx and voices-v1.0.bin>
"""
import json, pathlib, re, subprocess, sys, tempfile
import soundfile as sf
from kokoro_onnx import Kokoro

root = pathlib.Path(__file__).resolve().parent.parent
DUMP = '''
global.window = {}; require(process.argv[1]);
console.log(JSON.stringify(window.TurnAnim.scenes.map(s => ({ title: s.title,
  first: s.say || s.text(false, 0), full: s.say || s.text(true, 0), fullOnly: !!s.full }))));
'''
scenes = json.loads(subprocess.check_output(['node', '-e', DUMP, str(root / 'js/anim.js')]))
models = pathlib.Path(sys.argv[1])
tts = Kokoro(str(models / 'kokoro-v1.0.onnx'), str(models / 'voices-v1.0.bin'))
out = root / 'assets/voice'
out.mkdir(parents=True, exist_ok=True)

def spoken(t):
    t = re.sub(r'\b1 VP\b', '1 victory point', t)
    for short, long in (('VP', 'victory points'), ('CP', 'command points'), ('XP', 'experience')):
        t = re.sub(rf'\b{short}\b', long, t)
    return t.replace('(', ', ').replace(')', ',')

lengths = {}
for i, s in enumerate(scenes):
    takes = {}
    if not s['fullOnly']:
        takes[f'{i}'] = s['first']
    if s['fullOnly'] or s['full'] != s['first']:
        takes[f'{i}-full'] = s['full']
    for key, text in takes.items():
        audio, rate = tts.create(spoken(f"{s['title']}. {text}"), voice='am_michael', speed=1.0, lang='en-us')
        with tempfile.NamedTemporaryFile(suffix='.wav') as wav:
            sf.write(wav.name, audio, rate)
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav.name, '-af', 'loudnorm=I=-16:TP=-1.5',
                            '-ar', '44100', '-ac', '1', '-b:a', '64k', str(out / f'{key}.mp3')], check=True)
        lengths[key] = round(len(audio) / rate, 2)
        print(key, lengths[key], s['title'])
(root / 'js/data/voice.js').write_text('window.DATA = window.DATA || {};\nDATA.voice = ' + json.dumps(lengths) + ';\n')
