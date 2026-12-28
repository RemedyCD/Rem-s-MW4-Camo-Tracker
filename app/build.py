import hashlib
import io
import json
import os
import shutil
import subprocess
import sys
import tarfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
APP = ROOT / 'app'
BUILD = ROOT / 'build'
DIST = ROOT / 'dist'
NAME = 'MW4 Camo Tracker'
COMPILER = Path(os.environ.get('WINDIR', r'C:\Windows')) / 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
REFERENCES = ('System', 'System.Core', 'System.Web.Extensions', 'System.Windows.Forms')


def page_files():
    files = {path.name: path for path in sorted((ROOT / 'src').iterdir()) if path.is_file()}
    files['icon.png'] = APP / 'icon.png'
    for folder in ('pics', 'fonts'):
        files.update((f'{folder}/{path.name}', path) for path in sorted((ROOT / folder).iterdir()))
    return files


def build_windows(files):
    exe = DIST / f'{NAME}.exe'
    options = ['/nologo', '/target:winexe', '/platform:anycpu', '/optimize+', f'/win32icon:"{APP / "icon.ico"}"', f'/out:"{exe}"']
    options += [f'/reference:{name}.dll' for name in REFERENCES]
    options += [f'/resource:"{path}",{name}' for name, path in files.items()]
    options.append(f'"{APP / "windows.cs"}"')
    arguments = BUILD / 'windows.rsp'
    arguments.write_text('\n'.join(options), 'utf-8')
    subprocess.run([str(COMPILER), '/noconfig', f'@{arguments}'], check=True)
    with zipfile.ZipFile(DIST / f'{NAME} - Windows.zip', 'w', zipfile.ZIP_DEFLATED) as archive:
        archive.write(exe, exe.name)


def build_linux(files):
    program = io.BytesIO(b'#!/usr/bin/env python3\n')
    program.seek(0, io.SEEK_END)
    with zipfile.ZipFile(program, 'a', zipfile.ZIP_STORED) as archive:
        archive.write(APP / 'linux.py', '__main__.py')
        for name, path in files.items():
            archive.write(path, name)
    (DIST / 'mw4-camo-tracker').write_bytes(program.getvalue())
    contents = (('mw4-camo-tracker', program.getvalue(), 0o755),
                ('How to open.txt', (APP / 'linux-how-to-open.txt').read_bytes(), 0o644))
    with tarfile.open(DIST / f'{NAME} - Linux.tar.gz', 'w:gz') as archive:
        for name, data, permissions in contents:
            entry = tarfile.TarInfo(f'{NAME}/{name}')
            entry.size = len(data)
            entry.mode = permissions
            entry.mtime = int((APP / 'linux.py').stat().st_mtime)
            archive.addfile(entry, io.BytesIO(data))


def fingerprint(contents):
    digest = hashlib.sha256()
    for name in sorted(contents):
        digest.update(name.encode() + hashlib.sha256(contents[name]).digest())
    return digest.hexdigest()[:12]


def build_website(files):
    contents = {name: path.read_bytes() for name, path in files.items()}
    contents.update((path.name, path.read_bytes()) for path in sorted((ROOT / 'site').iterdir()))
    worker = contents.pop('service-worker.js').decode()
    page = contents['index.html'].decode()
    for old, new in (('</title>\n', '</title>\n<meta name="description" content="Track every Modern Warfare 4 camo challenge in Multiplayer, DMZ and Warzone.">\n'
                      '<meta name="theme-color" content="#070707">\n<link rel="manifest" href="manifest.webmanifest">\n'
                      '<link rel="apple-touch-icon" href="icon-192.png">\n'),
                     ('<script src="welcome.js">', '<script src="install.js"></script>\n<script src="welcome.js">')):
        assert page.count(old) == 1
        page = page.replace(old, new)
    contents['index.html'] = page.encode()
    pictures = {name: data for name, data in contents.items() if name.startswith('pics/')}
    rest = {name: data for name, data in contents.items() if name not in pictures}
    for mark, value in (('__PAGE_VERSION__', fingerprint({**rest, 'service-worker.js': worker.encode()})),
                        ('__PICTURE_VERSION__', fingerprint(pictures)),
                        ('__PAGE_FILES__', json.dumps(['./', *sorted(rest)])),
                        ('__PICTURES__', json.dumps(sorted(pictures)))):
        worker = worker.replace(mark, value)
    contents['service-worker.js'] = worker.encode()
    folder = DIST / 'website'
    shutil.rmtree(folder, ignore_errors=True)
    for name, data in contents.items():
        path = folder / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)


TARGETS = {'windows': build_windows, 'linux': build_linux, 'website': build_website}


def main():
    chosen = sys.argv[1:] or list(TARGETS)
    if not set(chosen) <= set(TARGETS):
        sys.exit('Usage: python app/build.py [windows] [linux] [website]')
    BUILD.mkdir(exist_ok=True)
    DIST.mkdir(exist_ok=True)
    files = page_files()
    for name in chosen:
        TARGETS[name](files)
    for path in sorted(DIST.iterdir()):
        if path.is_file():
            print(f'{path.name}: {path.stat().st_size / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
