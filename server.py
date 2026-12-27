"""Local-only English ASR. No API keys or audio are persisted."""
import base64
import json
import os
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

MODEL = None
MODEL_ERROR = ''
MODEL_LOCK = threading.Lock()
ROOT = Path(__file__).resolve().parent
os.environ.setdefault('HF_HUB_DISABLE_XET', '1')
os.environ.setdefault('HF_HUB_DISABLE_SYMLINKS_WARNING', '1')


def load_model():
    global MODEL, MODEL_ERROR
    try:
        from faster_whisper import WhisperModel
        model_name = str(ROOT / 'model') if (ROOT / 'model').is_dir() else 'base.en'
        print(f'Loading English speech model: {model_name}. First launch may download the model.', flush=True)
        MODEL = WhisperModel(model_name, device='cpu', compute_type='int8',
                             download_root=str(ROOT / 'models'), cpu_threads=min(6, os.cpu_count() or 2))
        print('Ready. You can now click Start in the Chrome extension.', flush=True)
    except Exception as exc:
        MODEL_ERROR = f'{type(exc).__name__}: {exc}'
        print(f'Model failed to load: {MODEL_ERROR}', flush=True)


def transcribe_pcm(audio, sample_rate):
    if not isinstance(sample_rate, int) or not 8000 <= sample_rate <= 96000:
        raise ValueError('Invalid sample rate')
    pcm = base64.b64decode(audio, validate=True)
    if len(pcm) % 2 or len(pcm) > sample_rate * 2 * 32 or len(pcm) < sample_rate // 5:
        raise ValueError('Invalid audio length')
    import numpy as np
    # Chrome normally supplies 16 kHz. Resample fallback rates without external codecs.
    payload = np.frombuffer(pcm, dtype='<i2').astype(np.float32) / 32768.0
    if sample_rate != 16000:
        count = round(len(payload) * 16000 / sample_rate)
        payload = np.interp(np.arange(count) * sample_rate / 16000,
                            np.arange(len(payload)), payload).astype(np.float32)
    with MODEL_LOCK:
        segments, _ = MODEL.transcribe(payload, language='en', beam_size=1,
                                      condition_on_previous_text=False, vad_filter=True,
                                      vad_parameters={'min_silence_duration_ms': 250})
        return ' '.join(segment.text.strip() for segment in segments).strip()


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):
        pass  # Do not log learner content.

    def allowed_origin(self):
        origin = self.headers.get('Origin', '')
        return not origin or origin.startswith('chrome-extension://')

    def cors(self):
        origin = self.headers.get('Origin', '')
        if origin.startswith('chrome-extension://'):
            self.send_header('Access-Control-Allow-Origin', origin)
            self.send_header('Vary', 'Origin')

    def respond(self, status, payload):
        data = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.cors()
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        if not self.allowed_origin():
            self.respond(403, {'detail': 'Origin denied'})
            return
        self.send_response(204)
        self.cors()
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', 'Content-Type, X-IELTS-Coach')
        self.end_headers()

    def do_GET(self):
        if not self.allowed_origin():
            self.respond(403, {'detail': 'Origin denied'})
        elif self.path == '/health':
            self.respond(200, {'app': 'SpeakMate', 'ready': MODEL is not None, 'error': MODEL_ERROR})
        else:
            self.respond(404, {'detail': 'Not found'})

    def do_POST(self):
        if not self.allowed_origin() or self.headers.get('X-IELTS-Coach') != '1':
            self.respond(403, {'detail': 'Origin or client header denied'})
            return
        if self.path != '/transcribe':
            self.respond(404, {'detail': 'Not found'})
            return
        if MODEL is None:
            self.respond(503, {'detail': MODEL_ERROR or 'Model is loading'})
            return
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 9_000_000:
                raise ValueError('Request too large or empty')
            data = json.loads(self.rfile.read(size))
            text = transcribe_pcm(data['audio'], data['sampleRate'])
            self.respond(200, {'text': text})
        except (ValueError, KeyError, TypeError) as exc:
            self.respond(400, {'detail': str(exc)})
        except Exception as exc:
            self.respond(500, {'detail': f'Local speech recognition failed: {type(exc).__name__}'})


if __name__ == '__main__':
    server = ThreadingHTTPServer(('127.0.0.1', int(os.environ.get('SPEAKMATE_PORT', '18765'))), Handler)
    server.daemon_threads = True
    threading.Thread(target=load_model, daemon=True).start()
    print(f'SpeakMate | http://127.0.0.1:{server.server_port} | Keep this window open. Close to stop.', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()
