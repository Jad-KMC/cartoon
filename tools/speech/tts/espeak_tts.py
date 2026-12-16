"""Stand-in voice for Dippa speech tests: espeak-ng through its C library, with phoneme timing.

    pip install espeakng-loader
    python3 -I tools/speech/tts/espeak_tts.py LINES.ssml OUT.wav [--voice en-us+f4] [--rate 165]

Writes OUT.wav and OUT.wav.ph.json: {sr, text, events: [[ms, sample, phoneme]], words: [[ms, word]]}.
Robotic, but free and offline; regenerate with a real voice for production.
"""
import ctypes
import json
import re
import sys
import wave

import espeakng_loader as E


class Event(ctypes.Structure):
    _fields_ = [('type', ctypes.c_int), ('uid', ctypes.c_uint), ('text_position', ctypes.c_int),
                ('length', ctypes.c_int), ('audio_position', ctypes.c_int), ('sample', ctypes.c_int),
                ('user_data', ctypes.c_void_p), ('id', ctypes.c_char * 8)]


def main(argv):
    src, out = argv[1], argv[2]
    voice = argv[argv.index('--voice') + 1] if '--voice' in argv else 'en-us+f4'
    rate = int(argv[argv.index('--rate') + 1]) if '--rate' in argv else 165
    lib = ctypes.CDLL(E.get_library_path())
    buf, events, words = bytearray(), [], []
    text = open(src, encoding='utf-8').read()
    raw = text.encode('utf-8')

    @ctypes.CFUNCTYPE(ctypes.c_int, ctypes.POINTER(ctypes.c_short), ctypes.c_int, ctypes.POINTER(Event))
    def cb(wav, n, ev):
        if n > 0:
            buf.extend(ctypes.string_at(wav, n * 2))
        i = 0
        while ev[i].type != 0:
            e = ev[i]
            if e.type == 7:  # phoneme
                events.append([e.audio_position, e.sample, e.id.decode('latin1')])
            elif e.type == 1:  # word: text_position is 1-based into the input
                words.append([e.audio_position, raw[e.text_position - 1:e.text_position - 1 + e.length].decode('utf-8', 'replace')])
            i += 1
        return 0

    sr = lib.espeak_Initialize(2, 0, E.get_data_path().encode(), 1)  # synchronous, phoneme events
    lib.espeak_SetSynthCallback(cb)
    lib.espeak_SetVoiceByName(voice.encode())
    lib.espeak_SetParameter(1, rate, 0)   # words per minute
    lib.espeak_SetParameter(3, 75, 0)     # pitch
    lib.espeak_SetParameter(4, 70, 0)     # pitch range
    lib.espeak_Synth(raw, len(raw) + 1, 0, 0, 0, 0x10, None, None)  # SSML
    lib.espeak_Synchronize()
    with wave.open(out, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(bytes(buf))
    plain = re.sub(r'<[^>]+>', ' ', text).split()
    json.dump(dict(sr=sr, voice=voice, rate=rate, text=' '.join(plain), events=events, words=words),
              open(out + '.ph.json', 'w'), indent=0)
    print(out, round(len(buf) / 2 / sr, 2), 's')


if __name__ == '__main__':
    main(sys.argv)
