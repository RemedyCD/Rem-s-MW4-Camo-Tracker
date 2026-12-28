import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
import urllib.request
import webbrowser
import zipfile
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SELF = Path(sys.argv[0]).resolve()
SHARE = Path(os.environ.get('XDG_DATA_HOME') or Path.home() / '.local/share')
FOLDER = Path(os.environ.get('MW4_CAMO_DATA') or SHARE / 'mw4-camo-tracker')
ID = re.compile(r'[a-z0-9-]{1,40}')
MAX_BODY = 65536
TYPES = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8',
}
BROWSERS = ('google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser', 'brave-browser', 'brave',
            'microsoft-edge', 'microsoft-edge-stable', 'vivaldi')
FLATPAKS = ('com.google.Chrome', 'org.chromium.Chromium', 'com.brave.Browser', 'com.microsoft.Edge')

key = secrets.token_hex(16)
gate = threading.Lock()
windows = {'open': 0, 'close_after': time.monotonic() + 90}


def read_files():
    with zipfile.ZipFile(SELF) as archive:
        return {name: archive.read(name) for name in archive.namelist() if Path(name).suffix in TYPES}


def read_object(path):
    try:
        value = json.loads(path.read_text('utf-8'))
    except (OSError, ValueError):
        return None
    return value if isinstance(value, dict) else None


def load_progress():
    progress = {}
    with gate:
        for path in FOLDER.glob('*.json'):
            if not ID.fullmatch(path.stem):
                continue
            value = read_object(path)
            if value is None:
                value = read_object(path.with_suffix('.json.bak'))
            if value is not None:
                progress[path.stem] = value
    return progress


def save_progress(name, value):
    path = FOLDER / f'{name}.json'
    fresh = path.with_suffix('.json.new')
    with gate:
        fresh.write_text(json.dumps(value), 'utf-8')
        if read_object(path) is not None:
            shutil.copyfile(path, path.with_suffix('.json.bak'))
        os.replace(fresh, path)


class Handler(BaseHTTPRequestHandler):
    timeout = 10
    files = {}

    def log_message(self, *args):
        pass

    def reply(self, code, body=b'', kind='text/plain', cache='no-store'):
        self.send_response(code)
        self.send_header('Content-Type', kind)
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', cache)
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        self.end_headers()
        self.wfile.write(body)

    def target(self):
        prefix = f'/{key}/'
        return (self.path[len(prefix):] or 'index.html') if self.path.startswith(prefix) else None

    def do_GET(self):
        path = self.target()
        if path == 'ping':
            self.reply(200)
        elif path == 'alive':
            self.stay_open()
        elif path == 'data':
            self.reply(200, json.dumps(load_progress()).encode(), 'application/json')
        elif path in self.files:
            cache = 'private, max-age=3600' if path.startswith('pics/') else 'no-store'
            self.reply(200, self.files[path], TYPES[Path(path).suffix], cache)
        else:
            self.reply(404)

    def do_POST(self):
        size = self.headers.get('Content-Length', '')
        body = self.rfile.read(int(size)) if re.fullmatch(r'[0-9]{1,6}', size) else b''
        path = self.target()
        if path is None:
            return self.reply(404)
        if path == 'shortcut':
            return self.shortcut()
        name = path[5:] if path.startswith('data/') else ''
        if not ID.fullmatch(name) or len(body) > MAX_BODY:
            return self.reply(400)
        try:
            value = json.loads(body)
        except ValueError:
            value = None
        if not isinstance(value, dict):
            return self.reply(400)
        try:
            save_progress(name, value)
        except OSError:
            return self.reply(500)
        self.reply(200)

    def shortcut(self):
        try:
            add_shortcut(self.files['icon.png'])
        except OSError:
            return self.reply(500)
        self.reply(200)

    def stay_open(self):
        with gate:
            windows['open'] += 1
        try:
            self.send_response(200)
            self.send_header('Content-Type', 'text/event-stream')
            self.send_header('Cache-Control', 'no-store')
            self.end_headers()
            while True:
                self.wfile.write(b':\n\n')
                time.sleep(1)
        except OSError:
            pass
        finally:
            with gate:
                windows['open'] -= 1
                windows['close_after'] = time.monotonic() + 8


def has_flatpak(name):
    quiet = {'stdout': subprocess.DEVNULL, 'stderr': subprocess.DEVNULL}
    return subprocess.run(['flatpak', 'info', name], **quiet).returncode == 0


def browser_commands():
    for name in BROWSERS:
        if shutil.which(name):
            yield [name]
    if shutil.which('flatpak'):
        for name in FLATPAKS:
            if has_flatpak(name):
                yield ['flatpak', 'run', name]


def open_window(url):
    if os.environ.get('MW4_CAMO_NOWINDOW'):
        return
    for command in browser_commands():
        try:
            subprocess.Popen([*command, f'--app={url}', '--window-size=1500,960'], stdin=subprocess.DEVNULL,
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)
            return
        except OSError:
            continue
    if not webbrowser.open(url):
        print('Open this address in your browser:', url, flush=True)


def launcher(icon_data):
    icon = FOLDER / 'icon.png'
    if not icon.exists():
        icon.write_bytes(icon_data)
    quoted = re.sub(r'(["\\`$])', r'\\\1', str(SELF)).replace('\\', '\\\\').replace('%', '%%')
    return '\n'.join(('[Desktop Entry]', 'Type=Application', 'Name=MW4 Camo Tracker',
                      'Comment=Track Modern Warfare 4 camo challenges', f'Exec=python3 "{quoted}"', f'Icon={icon}',
                      'Terminal=false', 'Categories=Game;Utility;', ''))


def add_to_menu(folder, icon_data):
    path = folder / 'mw4-camo-tracker.desktop'
    try:
        entry = launcher(icon_data)
        if path.exists() and path.read_text('utf-8') == entry:
            return
        folder.mkdir(parents=True, exist_ok=True)
        path.write_text(entry, 'utf-8')
    except OSError:
        pass


def desktop_folder():
    chosen = os.environ.get('MW4_CAMO_DESKTOP')
    if chosen:
        return Path(chosen)
    if shutil.which('xdg-user-dir'):
        found = subprocess.run(['xdg-user-dir', 'DESKTOP'], stdout=subprocess.PIPE, text=True).stdout.strip()
        if found:
            return Path(found)
    return Path.home() / 'Desktop'


def add_shortcut(icon_data):
    folder = desktop_folder()
    folder.mkdir(parents=True, exist_ok=True)
    path = folder / 'mw4-camo-tracker.desktop'
    path.write_text(launcher(icon_data), 'utf-8')
    path.chmod(0o755)
    if shutil.which('gio'):
        subprocess.run(['gio', 'set', str(path), 'metadata::trusted', 'true'],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def running_copy(note):
    try:
        url = note.read_text().strip()
        if not url.startswith('http://127.0.0.1:'):
            return None
        opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
        opener.open(url + 'ping', timeout=1.5).close()
        return url
    except (OSError, ValueError):
        return None


def should_close():
    with gate:
        return windows['open'] == 0 and time.monotonic() > windows['close_after']


def main():
    FOLDER.mkdir(parents=True, exist_ok=True)
    note = FOLDER / 'running.txt'
    existing = running_copy(note)
    if existing:
        return open_window(existing)
    Handler.files = read_files()
    if sys.platform.startswith('linux'):
        add_to_menu(SHARE / 'applications', Handler.files['icon.png'])
    server = ThreadingHTTPServer(('127.0.0.1', 0), Handler)
    server.daemon_threads = True
    url = f'http://127.0.0.1:{server.server_address[1]}/{key}/'
    note.write_text(url)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    open_window(url)
    try:
        while not should_close():
            time.sleep(0.5)
    except KeyboardInterrupt:
        pass
    note.unlink(missing_ok=True)


if __name__ == '__main__':
    main()
