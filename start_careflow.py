"""Start the local evaluation workspace or back up its SQLite database."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import secrets
import sqlite3
import subprocess
import sys
import venv
from datetime import datetime

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / 'careflow-ai-backend'
DATA = Path(os.environ.get('LOCALAPPDATA', Path.home() / '.local' / 'share')) / 'CareFlow'
DATABASE = DATA / 'careflow.db'
ACCOUNTS = DATA / 'local-settings.json'


def prepare_accounts():
    if not ACCOUNTS.exists():
        if DATABASE.exists():
            raise SystemExit(f'Restore the original local-settings.json beside {DATABASE}.')
        settings = {'SECRET_KEY': secrets.token_urlsafe(48)}
        for role in ['ADMIN', 'DOCTOR', 'NURSE']:
            settings[f'DEMO_{role}_PASSWORD'] = secrets.token_urlsafe(16)
        with ACCOUNTS.open('x', encoding='utf-8') as out:
            os.chmod(ACCOUNTS, 0o600)
            json.dump(settings, out, indent=2)
    return json.loads(ACCOUNTS.read_text(encoding='utf-8'))


def backup():
    if not DATABASE.exists():
        raise SystemExit('Start CareFlow once before making a backup.')
    folder = DATA / 'backups'
    folder.mkdir(exist_ok=True)
    dest = folder / datetime.now().strftime('careflow-%Y%m%d-%H%M%S-%f.db')
    with sqlite3.connect(DATABASE) as source, sqlite3.connect(dest) as target:
        source.backup(target)
        if target.execute('PRAGMA integrity_check').fetchone()[0] != 'ok':
            raise SystemExit('Backup failed its integrity check.')
    print('Backup saved:', dest)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--backup', action='store_true')
    parser.add_argument('--accounts', action='store_true', help='Show the three local evaluation logins')
    args = parser.parse_args()
    DATA.mkdir(parents=True, exist_ok=True, mode=0o700)
    if args.backup:
        backup()
        return
    config = prepare_accounts()
    if args.accounts:
        for role in ['Admin', 'Doctor', 'Nurse']:
            print(role, role.lower() + '@careflow.demo', config['DEMO_' + role.upper() + '_PASSWORD'])
        return
    if sys.version_info[:2] != (3, 12):
        raise SystemExit('Use Python 3.12: py -3.12 start_careflow.py')
    if not (ROOT / 'dist' / 'index.html').is_file():
        raise SystemExit('Frontend build missing. Run npm.cmd ci and npm.cmd run build in the project folder.')
    env_dir = ROOT / '.venv'
    python = env_dir / ('Scripts/python.exe' if os.name == 'nt' else 'bin/python')
    if not python.exists():
        venv.EnvBuilder(with_pip=True).create(env_dir)
    requirements = BACKEND / 'requirements.txt'
    digest = hashlib.sha256(requirements.read_bytes()).hexdigest()
    marker = env_dir / 'careflow-requirements'
    if not marker.exists() or marker.read_text() != digest:
        subprocess.run([str(python), '-m', 'pip', 'install', '-r', str(requirements)], check=True)
        marker.write_text(digest)
    env = {**os.environ, **config, 'DATABASE_URL': 'sqlite:///' + DATABASE.as_posix(),
           'AUTO_SEED_ON_STARTUP': 'true', 'ACCESS_TOKEN_EXPIRE_MINUTES': '60'}
    print('Open http://127.0.0.1:8000 in your browser. Press Ctrl+C to stop.', flush=True)
    print('For sign-in details, open another terminal and run: py -3.12 start_careflow.py --accounts', flush=True)
    print('Database:', DATABASE, flush=True)
    result = subprocess.run([str(python), '-m', 'uvicorn', 'main:app', '--host', '127.0.0.1',
                             '--port', '8000'], cwd=BACKEND, env=env)
    raise SystemExit(result.returncode)


if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        pass
