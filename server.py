#!/usr/bin/env python3
"""Merry Secret Santa server.

Serves the static app and a tiny JSON room/gift API.
The API logic lives in ApiCore so both the local dev server (Handler)
and the WSGI entrypoint (wsgi.py) share it.

Standard library only: run with  python server.py [port]
"""

import hashlib
import json
import os
import re
import secrets
import sys
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(ROOT, 'data', 'rooms')
GIFTS_DIR = os.path.join(ROOT, 'data', 'gifts')
LOCK = threading.Lock()
CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
MAX_MEMBERS = 24
MAX_BODY = 2 * 1024 * 1024  # 2 MiB
MAX_IMAGE = 1_400_000     # ~1.4 MiB of data-url text

os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(GIFTS_DIR, exist_ok=True)


# ---------------------------------------------------------------- storage

def room_file(code):
    return os.path.join(DATA_DIR, code + '.json')


def gift_file(code):
    return os.path.join(GIFTS_DIR, code + '.json')


def load_json(path):
    try:
        with open(path, encoding='utf-8') as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def save_json(path, data):
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False)
    os.replace(tmp, path)


def load_room(code):
    return load_json(room_file(code))


def save_room(room):
    room['updatedAt'] = int(time.time())
    save_json(room_file(room['code']), room)


def new_code():
    while True:
        code = ''.join(secrets.choice(CODE_ALPHABET) for _ in range(6))
        if not os.path.exists(room_file(code)) and not os.path.exists(gift_file(code)):
            return code


def key_hash(key):
    return hashlib.sha256(('merry-santa|' + key).encode('utf-8')).hexdigest()


def find_member(room, key):
    if not key:
        return None
    kh = key_hash(key)
    for m in room['members']:
        if secrets.compare_digest(m['keyHash'], kh):
            return m
    return None


def member_by_id(room, member_id):
    for m in room['members']:
        if m['id'] == member_id:
            return m
    return None


# ---------------------------------------------------------------- validation

def clean_text(value, limit):
    if not isinstance(value, str):
        return ''
    return value.strip()[:limit]


def clean_grid(grid):
    """A pixel grid is {w,h,data:[ints]} - keep it small and sane."""
    if not isinstance(grid, dict):
        return None
    w = grid.get('w')
    h = grid.get('h')
    data = grid.get('data')
    if not isinstance(w, int) or not isinstance(h, int):
        return None
    if not (1 <= w <= 32 and 1 <= h <= 32):
        return None
    if not isinstance(data, list) or len(data) != w * h:
        return None
    out = []
    for v in data:
        if not isinstance(v, int) or not (0 <= v <= 32):
            return None
        out.append(v)
    return {'w': w, 'h': h, 'data': out}


def clean_gift(gift):
    if not isinstance(gift, dict):
        return None
    out = {
        'name': clean_text(gift.get('name'), 30),
        'note': clean_text(gift.get('note'), 80),
        'box': clean_grid(gift.get('box')),
        'image': None,
    }
    img = gift.get('image')
    if isinstance(img, str) and img.startswith('data:image/') and len(img) <= MAX_IMAGE:
        out['image'] = img
    return out


def gift_ready(gift):
    return bool(gift and gift.get('name') and (gift.get('box') or gift.get('image')))


# ---------------------------------------------------------------- views

def public_member(m, room, me):
    return {
        'id': m['id'],
        'name': m['name'],
        'avatar': m['avatar'],
        'ready': bool(m.get('ready')),
        'isHost': m['id'] == room['hostId'],
        'isMe': m['id'] == me['id'],
        'opened': bool(m.get('openedAt')),
    }


def room_view(room, me):
    view = {
        'code': room['code'],
        'phase': room['phase'],
        'members': [public_member(m, room, me) for m in room['members']],
        'me': {
            'id': me['id'],
            'name': me['name'],
            'avatar': me['avatar'],
            'gift': me['gift'],
            'ready': bool(me.get('ready')),
            'isHost': me['id'] == room['hostId'],
            'opened': bool(me.get('openedAt')),
        },
        'updatedAt': room.get('updatedAt', 0),
    }
    if room['phase'] == 'exchanged':
        giver = member_by_id(room, room['assignments'].get(me['id']))
        if giver:
            view['receivedFrom'] = {
                'name': giver['name'],
                'avatar': giver['avatar'],
                'gift': giver['gift'],
            }
    return view


def new_member(name, key, avatar):
    return {
        'id': secrets.token_hex(8),
        'name': name,
        'keyHash': key_hash(key),
        'avatar': avatar,
        'gift': {'name': '', 'note': '', 'box': None, 'image': None},
        'ready': False,
        'openedAt': None,
        'joinedAt': int(time.time()),
    }


# ---------------------------------------------------------------- api core

class ApiCore:
    """Pure API logic shared by the dev server and the WSGI app.

    handle() returns (status, payload) for API paths, or None for anything else.
    """

    def __init__(self, headers):
        self.headers = headers  # anything with .get(name)

    def room_key(self):
        key = self.headers.get('X-Room-Key')
        return key.strip() if key else ''

    def handle(self, method, path, body_bytes=b''):
        body = {}
        if body_bytes:
            try:
                body = json.loads(body_bytes.decode('utf-8'))
            except (ValueError, UnicodeDecodeError):
                body = {}
        if not isinstance(body, dict):
            body = {}

        if method == 'GET':
            m = re.match(r'^/api/rooms/([A-Z0-9]{4,8})$', path)
            if m:
                return self.get_room(m.group(1))
            m = re.match(r'^/api/direct-gifts/([A-Z0-9]{4,8})$', path)
            if m:
                return self.get_direct_gift(m.group(1))
            if path == '/api/health':
                return 200, {'ok': True}
            if path.startswith('/api/'):
                return 404, {'error': 'not found'}
            return None

        if method == 'POST':
            if path == '/api/rooms':
                return self.create_room(body)
            if path == '/api/rooms/join':
                return self.join_room(body)
            m = re.match(r'^/api/rooms/([A-Z0-9]{4,8})/(exchange|open)$', path)
            if m:
                if m.group(2) == 'exchange':
                    return self.exchange(m.group(1), body)
                return self.open_gift(m.group(1), body)
            if path == '/api/direct-gifts':
                return self.create_direct_gift(body)
            if path.startswith('/api/'):
                return 404, {'error': 'not found'}
            return None

        if method == 'PUT':
            m = re.match(r'^/api/rooms/([A-Z0-9]{4,8})/me$', path)
            if m:
                return self.save_me(m.group(1), body)
            if path.startswith('/api/'):
                return 404, {'error': 'not found'}
            return None

        return 405, {'error': 'method not allowed'}

    # ---- rooms ----

    def create_room(self, body):
        name = clean_text(body.get('name'), 20)
        key = clean_text(body.get('key'), 40)
        if not name or len(key) < 4:
            return 400, {'error': 'name and a key of 4+ characters are required'}
        avatar = clean_grid(body.get('avatar')) or {'w': 16, 'h': 16, 'data': [0] * 256}
        with LOCK:
            code = new_code()
            member = new_member(name, key, avatar)
            room = {
                'code': code,
                'phase': 'lobby',
                'hostId': member['id'],
                'members': [member],
                'assignments': {},
                'createdAt': int(time.time()),
            }
            save_room(room)
        return 200, {'code': code, 'memberId': member['id']}

    def join_room(self, body):
        code = clean_text(body.get('code'), 8).upper()
        name = clean_text(body.get('name'), 20)
        key = clean_text(body.get('key'), 40)
        if len(key) < 4 or not name:
            return 400, {'error': 'name and a key of 4+ characters are required'}
        with LOCK:
            room = load_room(code)
            if not room:
                return 404, {'error': 'no room with that code'}
            existing = find_member(room, key)
            if existing:
                return 200, {'code': code, 'memberId': existing['id'], 'rejoined': True}
            if len(room['members']) >= MAX_MEMBERS:
                return 409, {'error': 'this room is full'}
            if any(m['name'].lower() == name.lower() for m in room['members']):
                return 409, {'error': 'that name is already taken in this room'}
            avatar = clean_grid(body.get('avatar')) or {'w': 16, 'h': 16, 'data': [0] * 256}
            member = new_member(name, key, avatar)
            room['members'].append(member)
            save_room(room)
        return 200, {'code': code, 'memberId': member['id']}

    def get_room(self, code):
        key = self.room_key()
        room = load_room(code)
        if not room:
            return 404, {'error': 'no room with that code'}
        me = find_member(room, key)
        if not me:
            return 403, {'error': 'wrong key for this room'}
        return 200, room_view(room, me)

    def save_me(self, code, body):
        key = self.room_key()
        with LOCK:
            room = load_room(code)
            if not room:
                return 404, {'error': 'no room with that code'}
            me = find_member(room, key)
            if not me:
                return 403, {'error': 'wrong key for this room'}
            if room['phase'] != 'lobby':
                return 409, {'error': 'gifts have already been exchanged'}
            name = clean_text(body.get('name'), 20)
            if name:
                if any(m['id'] != me['id'] and m['name'].lower() == name.lower() for m in room['members']):
                    return 409, {'error': 'that name is already taken in this room'}
                me['name'] = name
            avatar = clean_grid(body.get('avatar'))
            if avatar:
                me['avatar'] = avatar
            gift = clean_gift(body.get('gift'))
            if gift is not None:
                me['gift'] = gift
            me['ready'] = gift_ready(me['gift'])
            save_room(room)
        return 200, room_view(room, me)

    def exchange(self, code, body):
        key = self.room_key() or clean_text(body.get('key'), 40)
        with LOCK:
            room = load_room(code)
            if not room:
                return 404, {'error': 'no room with that code'}
            me = find_member(room, key)
            if not me:
                return 403, {'error': 'wrong key for this room'}
            if me['id'] != room['hostId']:
                return 403, {'error': 'only the host can exchange gifts'}
            if room['phase'] != 'lobby':
                return 409, {'error': 'gifts were already exchanged'}
            if len(room['members']) < 2:
                return 409, {'error': 'need at least 2 members'}
            if not all(m.get('ready') for m in room['members']):
                return 409, {'error': 'everyone must save their gift first'}
            ids = [m['id'] for m in room['members']]
            while True:
                draw = ids[:]
                secrets.SystemRandom().shuffle(draw)
                if all(g != r for g, r in zip(draw, ids)):
                    break
            # receiver -> giver
            room['assignments'] = {r: g for r, g in zip(ids, draw)}
            room['phase'] = 'exchanged'
            save_room(room)
        return 200, room_view(room, me)

    def open_gift(self, code, body):
        key = self.room_key() or clean_text(body.get('key'), 40)
        with LOCK:
            room = load_room(code)
            if not room:
                return 404, {'error': 'no room with that code'}
            me = find_member(room, key)
            if not me:
                return 403, {'error': 'wrong key for this room'}
            if room['phase'] != 'exchanged':
                return 409, {'error': 'gifts have not been exchanged yet'}
            if not me.get('openedAt'):
                me['openedAt'] = int(time.time())
                save_room(room)
        return 200, room_view(room, me)

    # ---- direct gifts: one sender, one receiver, one secret link ----

    def create_direct_gift(self, body):
        name = clean_text(body.get('name'), 20)
        gift = clean_gift(body.get('gift'))
        avatar = clean_grid(body.get('avatar')) or {'w': 16, 'h': 16, 'data': [0] * 256}
        if not name:
            return 400, {'error': 'tell them who you are first'}
        if not gift_ready(gift):
            return 400, {'error': 'the gift needs a name and a box or photo'}
        with LOCK:
            code = new_code()
            save_json(gift_file(code), {
                'code': code,
                'senderName': name,
                'avatar': avatar,
                'gift': gift,
                'createdAt': int(time.time()),
            })
        return 200, {'code': code}

    def get_direct_gift(self, code):
        data = load_json(gift_file(code))
        if not data:
            return 404, {'error': 'no gift with that code'}
        return 200, {
            'exists': True,
            'senderName': data.get('senderName', 'Someone'),
            'avatar': data.get('avatar'),
            'gift': data.get('gift'),
        }


# ---------------------------------------------------------------- dev server

class Handler(SimpleHTTPRequestHandler):
    server_version = 'MerrySecretSanta/1.0'

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def send_json(self, status, payload):
        body = json.dumps(payload, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def read_raw(self):
        try:
            length = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY:
            return b''
        return self.rfile.read(length)

    def log_message(self, fmt, *args):
        path = args[0] if args else ''
        if isinstance(path, str) and path.startswith('"GET /api'):
            return  # keep the console quiet about polling
        super().log_message(fmt, *args)

    def do_GET(self):
        path = urlparse(self.path).path
        result = ApiCore(self.headers).handle('GET', path)
        if result is not None:
            return self.send_json(*result)
        if path.startswith('/data/'):
            return self.send_json(404, {'error': 'not found'})
        return super().do_GET()

    def do_POST(self):
        path = urlparse(self.path).path
        result = ApiCore(self.headers).handle('POST', path, self.read_raw())
        if result is None:
            result = (404, {'error': 'not found'})
        return self.send_json(*result)

    def do_PUT(self):
        path = urlparse(self.path).path
        result = ApiCore(self.headers).handle('PUT', path, self.read_raw())
        if result is None:
            result = (404, {'error': 'not found'})
        return self.send_json(*result)


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get('PORT', 3000))
    server = ThreadingHTTPServer(('0.0.0.0', port), Handler)
    print(f'Merry Secret Santa is running at http://localhost:{port}')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == '__main__':
    main()
