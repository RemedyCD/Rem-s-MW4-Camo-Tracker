import json
import os
import socket
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PROGRAMS = {
    'exe': [str(ROOT / 'dist/MW4 Camo Tracker.exe')],
    'linux': [sys.executable, str(ROOT / 'dist/mw4-camo-tracker')],
}


def request(url, body=None):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=body), timeout=10) as response:
            return response.status, response.read()
    except urllib.error.HTTPError as error:
        return error.code, b''


class Tests:
    def __init__(self, program):
        self.command = PROGRAMS[program]
        self.folder = Path(tempfile.mkdtemp())
        self.desktop = Path(tempfile.mkdtemp())
        self.env = {**os.environ, 'MW4_CAMO_DATA': str(self.folder), 'MW4_CAMO_NOWINDOW': '1',
                    'MW4_CAMO_DESKTOP': str(self.desktop)}
        self.failures = 0

    def check(self, name, passed):
        print('ok  ' if passed else 'FAIL', name)
        self.failures += not passed

    def launch(self):
        return subprocess.Popen(self.command, env=self.env)

    def start(self):
        process = self.launch()
        for _ in range(80):
            time.sleep(0.1)
            try:
                self.url = (self.folder / 'running.txt').read_text().strip()
                if request(self.url + 'ping')[0] == 200:
                    return process
            except OSError:
                continue
        process.kill()
        sys.exit('The program did not start')

    def progress(self):
        return json.loads(request(self.url + 'data')[1])

    def save(self, name, value):
        return request(f'{self.url}data/{name}', json.dumps(value).encode())[0]

    def files(self):
        self.check('starts empty', self.progress() == {})
        self.check('home page opens', request(self.url)[1] == (ROOT / 'src/index.html').read_bytes())
        for folder, prefix in (('src', ''), ('pics', 'pics/'), ('fonts', 'fonts/')):
            wrong = [path.name for path in (ROOT / folder).iterdir() if request(f'{self.url}{prefix}{path.name}')[1] != path.read_bytes()]
            self.check(f'{folder} files match', not wrong)

    def saving(self):
        full = {'m': 8, 's': [1, 1, 1], 'g': 1}
        part = {'m': 3, 's': [0, 0, 0], 'g': 0}
        self.check('saves progress', self.save('m4', full) == 200 and self.save('m4', part) == 200 and self.progress() == {'m4': part})
        threads = [threading.Thread(target=self.save, args=(f'w{i}', {'m': i})) for i in range(30)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()
        progress = self.progress()
        self.check('30 saves at once', all(progress[f'w{i}'] == {'m': i} for i in range(30)))
        (self.folder / 'm4.json').write_text('{"m":')
        self.check('damaged file uses its backup', self.progress()['m4'] == full)

    def shortcut(self):
        added = request(self.url + 'shortcut', b'{}')[0]
        links = list(self.desktop.iterdir())
        self.check('adds a desktop shortcut', added == 200 and len(links) == 1 and links[0].stat().st_size > 100)

    def refusals(self):
        root = self.url[:self.url.index('/', 8)]
        codes = [request(root + '/')[0], request(root + '/data')[0]]
        codes += [request(root + '/data/m4', b'{}')[0] for _ in range(20)]
        self.check('refuses requests without the key', set(codes) == {404})
        bad = [('data/m4', b'[1]'), ('data/m4', b'{oops'), ('data/..%2fx', b'{}'), ('data/../x', b'{}'), ('data/M4', b'{}'),
               ('data/m4', json.dumps({'a': 'x' * 70000}).encode())]
        self.check('refuses bad saves', {request(self.url + path, body)[0] for path, body in bad} == {400})
        self.check('refuses unknown files', request(self.url + 'pics/../index.html')[0] == 404)

    def lifetime(self, process):
        second = self.launch()
        self.check('a second copy hands over', second.wait(15) == 0 and request(self.url + 'ping')[0] == 200)
        host, path = self.url[7:].split('/', 1)
        window = socket.create_connection(('127.0.0.1', int(host.split(':')[1])))
        window.sendall(f'GET /{path}alive HTTP/1.1\r\nHost: x\r\n\r\n'.encode())
        time.sleep(12)
        self.check('stays open with its window', process.poll() is None)
        window.close()
        try:
            process.wait(25)
        except subprocess.TimeoutExpired:
            process.kill()
        self.check('closes after its window', process.returncode == 0 and not (self.folder / 'running.txt').exists())

    def restart(self):
        process = self.start()
        self.check('keeps progress next time', self.progress()['w29'] == {'m': 29})
        process.kill()
        process = self.start()
        self.check('starts after a crash', request(self.url + 'ping')[0] == 200)
        process.kill()

    def run(self):
        process = self.start()
        try:
            self.files()
            self.saving()
            self.shortcut()
            self.refusals()
            self.lifetime(process)
        finally:
            process.kill()
        self.restart()
        print('failures:', self.failures)
        return self.failures > 0


if __name__ == '__main__':
    if len(sys.argv) != 2 or sys.argv[1] not in PROGRAMS:
        sys.exit('Usage: python app/test.py exe|linux')
    sys.exit(Tests(sys.argv[1]).run())
