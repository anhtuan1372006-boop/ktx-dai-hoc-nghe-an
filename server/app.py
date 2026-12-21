"""SQL Server adapter for the existing KTX UI. No database credentials reach the browser."""
from __future__ import annotations

import copy
import csv
import hashlib
import io
import json
import logging
import os
from pathlib import Path
import re
import secrets
import subprocess
import threading
import time
import uuid
from collections import defaultdict, deque
from contextlib import contextmanager
from urllib.parse import urlsplit

import pyodbc
from flask import Flask, jsonify, request, send_file, send_from_directory
from werkzeug.exceptions import HTTPException
from werkzeug.security import check_password_hash, generate_password_hash

ROOT = Path(__file__).resolve().parents[1]
RUNTIME = ROOT / 'server' / '.runtime'
CONFIG_PATH = RUNTIME / 'config.json'
DEFAULT_CONFIG = {
    'sql_server': r'.\SQLEXPRESS', 'database': 'KTXNgheAn', 'port': 8787,
    'origins': ['http://127.0.0.1:8787', 'http://localhost:8787',
                'https://anhtuan1372006-boop.github.io', 'https://ktx-dai-hoc-nghe-an.pages.dev'],
    'public_api_url': '',
}
PRIVATE_KEYS = {'session', 'adminPw', 'sessions', '_users'}
# School student code (e.g. 24ATT154; the sample SV260001 fits too): exactly 8 upper-case
# Latin letters/digits, containing both a letter and a digit; no diacritics or symbols.
# Bank-transfer QR: kept out of Git and the public site; only signed-in users receive it.
PAYMENT_QR = RUNTIME / 'qr_thanh_toan.png'
STUDENT_ID = re.compile(r'(?=[A-Z0-9]*[A-Z])(?=[A-Z0-9]*\d)[A-Z0-9]{8}')
STUDENT_ID_RULE = 'mã sinh viên cần đúng 8 ký tự liền nhau, chỉ gồm chữ in hoa A–Z và số 0–9, có cả chữ lẫn số (ví dụ 24ATT154)'
ROSTER_FIELDS = ['MaSinhVien', 'HoTen', 'Email', 'DienThoai', 'Khoa', 'Lop']
PUBLIC_KEYS = {'v', 'v4', 'v14', 'rooms', 'general', 'prices', 'rules', 'events', 'upcoming', 'faqs', 'security'}
OWN_LISTS = {'applications', 'invoices', 'repairs', 'contracts', 'feedback', 'violations',
             'transfers', 'absences', 'checkouts', 'visitors', 'lateReturns', 'vehicles', 'certs'}
SELF_SETTINGS = {'drafts', 'requests'}
PROFILE_FIELDS = {'phone', 'emergency', 'avatar', 'big', 'photo', 'docs'}
CREATE_LISTS = {'applications', 'repairs', 'feedback', 'transfers', 'absences', 'checkouts',
                'visitors', 'lateReturns', 'vehicles', 'certs'}
PENDING = {'cho-duyet', 'cho-tiep-nhan', 'moi', 'cho-xu-ly', 'da-gui', 'dang-cho', 'dang-tiep-nhan', 'cho-xac-nhan', 'cho-kiem-tra', 'nhap'}


class ApiError(Exception):
    def __init__(self, message, status=400):
        self.message, self.status = message, status


def dumps(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(',', ':'))


def config():
    cfg = DEFAULT_CONFIG | (json.loads(CONFIG_PATH.read_text(encoding='utf-8-sig')) if CONFIG_PATH.exists() else {})
    # A saved config predates new website hosts; always keep the built-in ones allowed.
    cfg['origins'] = list(dict.fromkeys(DEFAULT_CONFIG['origins'] + cfg['origins']))
    return cfg


def connection_string(cfg, database=None):
    # Certificate exception is limited to this machine's local Express instance.
    if cfg['sql_server'] not in (r'.\SQLEXPRESS', r'localhost\SQLEXPRESS', r'(local)\SQLEXPRESS'):
        raise RuntimeError('Configure verified SQL TLS before using a remote SQL Server.')
    name = database or cfg['database']
    if not re.fullmatch(r'[A-Za-z][A-Za-z0-9_]{0,63}', name):
        raise RuntimeError('Invalid database name')
    return ('DRIVER={ODBC Driver 18 for SQL Server};SERVER=' + cfg['sql_server'] +
            ';DATABASE=' + name + ';Trusted_Connection=yes;Encrypt=yes;TrustServerCertificate=yes;')


@contextmanager
def database(cfg):
    conn = pyodbc.connect(connection_string(cfg), timeout=10)
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def load_state(conn, lock=False):
    hint = ' WITH (UPDLOCK, HOLDLOCK)' if lock else ' WITH (HOLDLOCK)'
    revision = int(conn.execute('SELECT Revision FROM dbo.KtxRevision' + hint + ' WHERE Id=1').fetchval())
    return {r[0]: json.loads(r[1]) for r in conn.execute('SELECT SectionName, Payload FROM dbo.KtxSections')}, revision


def write_sections(conn, changed):
    for key, value in changed.items():
        conn.execute('UPDATE dbo.KtxSections SET Payload=?, UpdatedAt=SYSUTCDATETIME() WHERE SectionName=?', dumps(value), key)
        if conn.execute('SELECT COUNT(*) FROM dbo.KtxSections WHERE SectionName=?', key).fetchval() == 0:
            conn.execute('INSERT dbo.KtxSections(SectionName,Payload) VALUES (?,?)', key, dumps(value))
    conn.execute('UPDATE dbo.KtxRevision SET Revision=Revision+1 WHERE Id=1')


def audit(conn, actor, action, sections=()):
    conn.execute('INSERT dbo.KtxAuditLog(Actor,Action,Sections) VALUES (?,?,?)', actor, action, ','.join(sections)[:1000])


def seed_data():
    r = subprocess.run(['node', str(ROOT / 'tools/export_sql_seed.cjs')], check=True, capture_output=True)
    return json.loads(r.stdout.decode('utf8'))


def initialize(cfg):
    """Create a separate database; never change any pre-existing application database."""
    RUNTIME.mkdir(parents=True, exist_ok=True)
    master = pyodbc.connect(connection_string(cfg, 'master'), autocommit=True, timeout=10)
    try:
        if not master.execute('SELECT DB_ID(?)', cfg['database']).fetchval():
            master.execute('CREATE DATABASE [' + cfg['database'] + ']')
    finally:
        master.close()
    with database(cfg) as conn:
        for batch in re.split(r'^GO\s*$', (ROOT / 'server/schema.sql').read_text(encoding='utf8'), flags=re.M):
            if batch.strip():
                conn.execute(batch)
        if not conn.execute('SELECT COUNT(*) FROM dbo.KtxSections').fetchval():
            seed = seed_data()
            write_sections(conn, {k: v for k, v in seed.items() if k not in PRIVATE_KEYS})
            audit(conn, 'system', 'initialise demonstration data')
        if not conn.execute("SELECT COUNT(*) FROM dbo.KtxAccounts WHERE Role='admin'").fetchval():
            password = secrets.token_urlsafe(18)
            conn.execute('INSERT dbo.KtxAccounts(Username,Role,PasswordHash) VALUES (?,?,?)',
                         'admin', 'admin', generate_password_hash(password))
            # This file stays local, is ignored by Git, and is never served over HTTP.
            (RUNTIME / ('QUAN_TRI_' + cfg['database'] + '.txt')).write_text(
                'Tai khoan quan ly SQL Server\nUsername: admin\nPassword: ' + password +
                '\nDia chi tren may: http://127.0.0.1:' + str(cfg['port']) + '/#dang-nhap\n', encoding='utf8')
    if not CONFIG_PATH.exists():
        CONFIG_PATH.write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding='utf8')


def view_state(full, user):
    result = {}
    role = user['role'] if user else None
    sid = user.get('id') if user else None
    for key, value in full.items():
        if key in PRIVATE_KEYS:
            continue
        if role == 'admin' or key in PUBLIC_KEYS:
            result[key] = copy.deepcopy(value)
        elif key == 'students':
            result[key] = [copy.deepcopy(x) for x in value if x.get('id') == sid] if sid else []
        elif key in OWN_LISTS:
            result[key] = [copy.deepcopy(x) for x in value if x.get('student') == sid] if sid else []
        elif key == 'notifications':
            result[key] = [copy.deepcopy(x) for x in value if not x.get('to') or x.get('to') == sid]
        elif key in {'chats', 'stayHistory', 'ruleAck'}:
            result[key] = {sid: copy.deepcopy(value[sid])} if sid and sid in value else {}
        elif key == 'meters':
            student = next((s for s in full['students'] if s['id'] == sid), {})
            room = student.get('room')
            result[key] = {period: {room: copy.deepcopy(rows[room])} if room in rows else {} for period, rows in value.items()} if room else {}
        elif key == 'bedHistory':
            result[key] = [copy.deepcopy(x) for x in value if sid and sid in str(x.get('s',''))]
        else:
            result[key] = [] if isinstance(value, list) else {} if isinstance(value, dict) else copy.deepcopy(value)
    for student in result.get('students', []):
        student.pop('password', None)
    if role != 'admin':
        result['security'] = {'minLen': 12}
        occupants = defaultdict(list)
        for s in full.get('students', []):
            if s.get('status') == 'dang-o' and s.get('room'):
                occupants[s['room']].append(s['bed'])
        for room in result.get('rooms', []):
            room['_occupiedBeds'] = occupants[room['code']]
            room['_heldBeds'] = [{'id': t['id'], 'bed': t['to']['bed']} for t in full.get('transfers', [])
                                 if t.get('status') == 'cho-ban-giao' and t.get('to', {}).get('room') == room['code']]
            room['extra'] = 0
        private = full.get('_users', {}).get(sid, {}) if sid else {}
        for key in SELF_SETTINGS:
            fallback = {'extend': None, 'transfer': None, 'checkout': None} if key == 'requests' else {}
            result[key] = copy.deepcopy(private.get(key, fallback))
        if sid:
            reads = private.get('notificationReads', [])
            for note in result.get('notifications', []):
                note['read'] = note['id'] in reads
    result['publicStats'] = {'residents': sum(s.get('status') == 'dang-o' for s in full.get('students', []))}
    result['session'] = {'role': role, **({'id': sid} if sid else {}),
                         'mustChangePassword': bool(user.get('mustChangePassword'))} if user else None
    return result


def markup_strings(value):
    if isinstance(value, dict):
        value = value.values()
    if isinstance(value, str):
        return {value} if '<' in value or '>' in value else set()
    if hasattr(value, '__iter__'):
        return set().union(*(markup_strings(child) for child in value))
    return set()


def validate_input(value, html_paths=frozenset(), path=(), known=frozenset()):
    # known: text with markup already stored in the same section, so resending it unchanged is fine.
    if isinstance(value, dict):
        if len(value) > 2000:
            raise ApiError('Quá nhiều trường dữ liệu.')
        for key, child in value.items():
            if not isinstance(key, str) or key in {'__proto__', 'constructor', 'prototype'}:
                raise ApiError('Tên trường dữ liệu không hợp lệ.')
            validate_input(child, html_paths, path + (key,), known)
    elif isinstance(value, list):
        for child in value:
            validate_input(child, html_paths, path + ('[]',), known)
    elif isinstance(value, str):
        if (('<' in value or '>' in value) and path not in html_paths and value not in known) or len(value) > 1000000:
            raise ApiError('Dữ liệu không được chứa mã HTML hoặc nội dung quá lớn.')


def changed_fields(old, new):
    return {k for k in old.keys() | new.keys() if old.get(k) != new.get(k)}


def validate_state(full):
    for key, value in full.items():
        if isinstance(value, list) and len(value) > 20000:
            raise ApiError('Danh sách vượt giới hạn cho phép.')
    rooms = {r['code']: r for r in full['rooms']}
    if len(rooms) != len(full['rooms']):
        raise ApiError('Mã phòng bị trùng.')
    for r in rooms.values():
        if not isinstance(r.get('beds'), int) or not 1 <= r['beds'] <= 20 or float(r.get('price', 0)) < 0:
            raise ApiError('Sức chứa hoặc giá phòng không hợp lệ.')
    ids, emails, beds = set(), set(), set()
    for s in full['students']:
        sid = str(s.get('id', ''))
        if not STUDENT_ID.fullmatch(sid) or sid in ids or not str(s.get('name', '')).strip():
            raise ApiError('Mã sinh viên hoặc họ tên không hợp lệ / bị trùng.')
        ids.add(sid)
        email = str(s.get('email', '')).lower()
        if email and email in emails:
            raise ApiError('Email sinh viên bị trùng.')
        if email:
            emails.add(email)
        if 'password' in s:
            raise ApiError('Mật khẩu phải được thay đổi qua chức năng tài khoản.')
        if s.get('status') == 'dang-o':
            room, bed = rooms.get(s.get('room')), s.get('bed')
            if not room or not isinstance(bed, int) or not 1 <= bed <= room['beds']:
                raise ApiError('Sinh viên đang ở phải có phòng và giường hợp lệ.')
            pair = (room['code'], bed)
            if pair in beds:
                raise ApiError('Một giường không thể được phân cho hai sinh viên.')
            beds.add(pair)
    for key in OWN_LISTS:
        for row in full.get(key, []):
            if row.get('student') and row['student'] not in ids:
                raise ApiError('Hồ sơ tham chiếu mã sinh viên không tồn tại.')


def identity_ready(student):
    return bool(student and student.get('_rosterSource') and student.get('verified') is True and student.get('identityCheck'))


def student_changes(full, before, changes, sid):
    """Apply only the student's own fields; never trust a client-side role or status."""
    for key, value in changes.items():
        old = before.get(key)
        if value == old:
            continue
        if key == 'chats':
            if not isinstance(value, dict) or set(value) - {sid}:
                raise ApiError('Bạn chỉ được gửi tin nhắn từ tài khoản của mình.', 403)
            previous = full.get('chats', {}).get(sid, [])
            messages = value.get(sid, [])
            if not isinstance(messages, list) or messages[:len(previous)] != previous:
                raise ApiError('Không được sửa nội dung cuộc trò chuyện đã gửi.', 403)
            for msg in messages[len(previous):]:
                if msg.get('me') is not True or not isinstance(msg.get('t'), str) or not 1 <= len(msg['t']) <= 4000:
                    raise ApiError('Tin nhắn không hợp lệ hoặc giả mạo người gửi.', 403)
            full.setdefault('chats', {})[sid] = copy.deepcopy(messages)
        elif key == 'ruleAck':
            if not isinstance(value, dict) or set(value) - {sid}:
                raise ApiError('Chỉ được xác nhận nội quy cho bản thân.', 403)
            full.setdefault('ruleAck', {}).update(value)
        elif key in SELF_SETTINGS:
            users = full.setdefault('_users', {})
            users.setdefault(sid, {})[key] = copy.deepcopy(value)
        elif key == 'students':
            if not isinstance(value, list) or len(value) != 1 or value[0].get('id') != sid:
                raise ApiError('Bạn chỉ được sửa hồ sơ của mình.', 403)
            current = next(x for x in full['students'] if x['id'] == sid)
            allowed = set(PROFILE_FIELDS)
            if current.get('status') == 'moi' and value[0].get('status') == 'cho-phan-phong' and any(
                x.get('student') == sid and x.get('status') == 'cho-duyet' for x in changes.get('applications', [])
            ):
                allowed.add('status')
            if changed_fields(current, value[0]) - allowed:
                raise ApiError('Danh tính, thông tin học tập, phòng và trạng thái do Ban quản lý xác nhận theo hồ sơ trường.', 403)
            current.update(copy.deepcopy(value[0]))
        elif key == 'notifications':
            # Notification contents and recipients are read-only; only personal read flags change.
            original = {x['id']: x for x in old}
            if len(value) != len(old):
                raise ApiError('Không được thêm hoặc xóa thông báo.', 403)
            for row in value:
                prev = original.get(row.get('id'))
                if not prev or changed_fields(prev, row) - {'read'}:
                    raise ApiError('Không được sửa nội dung thông báo.', 403)
            reads = full.setdefault('_users', {}).setdefault(sid, {})
            reads['notificationReads'] = [x['id'] for x in value if x.get('read')]
        elif key in OWN_LISTS:
            if not isinstance(value, list):
                raise ApiError('Danh sách không hợp lệ.')
            original = {x['id']: x for x in old}
            incoming = {x.get('id'): x for x in value}
            if len(incoming) != len(value) or None in incoming:
                raise ApiError('Mã hồ sơ không hợp lệ hoặc bị trùng.')
            for rid, row in incoming.items():
                if row.get('student') != sid:
                    raise ApiError('Không được sửa dữ liệu sinh viên khác.', 403)
                prev = original.get(rid)
                if not prev:
                    if key not in CREATE_LISTS or row.get('status') not in PENDING:
                        raise ApiError('Yêu cầu mới phải chờ Ban quản lý xét duyệt.', 403)
                    if any(x.get('id') == rid for x in full[key]):
                        raise ApiError('Mã hồ sơ đã tồn tại. Hãy tải lại trang.', 409)
                    if key == 'applications':
                        student = next((s for s in full['students'] if s['id'] == sid), None)
                        if not identity_ready(student):
                            raise ApiError('Cần Ban quản lý đối chiếu danh sách trường và danh tính trước khi đăng ký lưu trú.', 403)
                        room = next((r for r in full['rooms'] if r['code'] == row.get('room')), None)
                        bed = row.get('bed')
                        if not room or not isinstance(bed, int) or not 1 <= bed <= room['beds']:
                            raise ApiError('Phòng hoặc giường đăng ký không hợp lệ.')
                    forbidden = {'by', 'confirmed', 'paidAt', 'conclusion', 'card', 'no', 'issuedAt', 'approvedAt', 'verified', 'verification', 'decision', 'inAt', 'outAt', 'backAt', 'leftAt', 'doneAt'}
                    if any(row.get(k) not in (None, False, '', 0) for k in forbidden):
                        raise ApiError('Sinh viên không được tự xác nhận hoặc cấp giấy tờ.', 403)
                    if key == 'transfers' and row.get('handover'):
                        raise ApiError('Biên bản bàn giao phải do Ban quản lý lập.', 403)
                    if key == 'checkouts' and any(row.get('items', {}).values()):
                        raise ApiError('Sinh viên không được tự xác nhận kiểm tra phòng.', 403)
                    if key == 'vehicles':
                        fees = {'xe-dap':30000,'xe-dap-dien':50000,'xe-may':70000,'xe-may-dien':60000}
                        if row.get('type') not in fees or row.get('fee') != fees[row['type']]:
                            raise ApiError('Loại xe hoặc mức phí chưa hợp lệ.')
                elif row != prev:
                    allowed = {
                        'applications': {'docs', 'confirmed', 'history', 'attachments'},
                        'invoices': {'recv', 'attachments'},
                        'repairs': {'feedback', 'rating', 'comment', 'history', 'attachments'},
                        'feedback': {'messages', 'content', 'rating'},
                        'violations': {'explanation', 'explain', 'review', 'history', 'attachments'},
                        'contracts': {'signature', 'signedAt', 'confirmed'},
                    }.get(key, set())
                    if key in CREATE_LISTS and prev.get('status') in PENDING and row.get('status') == 'da-huy':
                        allowed |= {'status', 'history', 'cancelAt', 'cancelReason'}
                    if key == 'checkouts':
                        allowed.add('method')
                        if prev.get('status') == 'nhap' and row.get('status') in {'nhap','cho-kiem-tra'}:
                            allowed |= {'date','reason','method','photos','status','at','attachments'}
                    if key == 'absences' and prev.get('status') in {'nhap','cho-xac-nhan','bo-sung'} and row.get('status') in {'nhap','cho-xac-nhan'}:
                        allowed |= {'from','to','reason','place','contact','phone','at','files','history','attachments'}
                    if key == 'invoices':
                        if prev.get('status') == 'da-tt':
                            raise ApiError('Hóa đơn đã đối soát không thể sửa từ tài khoản sinh viên.', 403)
                        if prev.get('status') in {'chua-tt', 'qua-han', 'cho-doi-soat'} and row.get('status') == 'cho-doi-soat':
                            allowed |= {'status', 'txn', 'paidAt', 'method', 'note'}
                    if key == 'applications' and row.get('confirmed') and prev.get('status') != 'da-duyet':
                        raise ApiError('Chỉ được xác nhận hồ sơ đã được quản lý duyệt.', 403)
                    if key == 'violations':
                        if prev.get('status') == 'can-giai-trinh' and row.get('status') == 'da-giai-trinh' and row.get('explanation'):
                            allowed.add('status')
                        if (row.get('review') or {}).get('answer') != (prev.get('review') or {}).get('answer'):
                            raise ApiError('Sinh viên không được tự trả lời đề nghị xem lại.', 403)
                    if key == 'transfers' and prev.get('status') == 'cho-ban-giao':
                        a, b = copy.deepcopy(prev.get('handover',{})), copy.deepcopy(row.get('handover',{}))
                        a.pop('studentConfirm',None); b.pop('studentConfirm',None)
                        if a == b and row.get('handover',{}).get('studentConfirm'):
                            allowed |= {'handover','history'}
                    if changed_fields(prev, row) - allowed:
                        raise ApiError('Thao tác này cần Ban quản lý xác nhận.', 403)
            for rid, row in original.items():
                if rid not in incoming and not (key in CREATE_LISTS and row.get('status') in PENDING):
                    raise ApiError('Chỉ được hủy yêu cầu đang chờ xử lý.', 403)
            full[key] = [x for x in full[key] if x.get('student') != sid] + copy.deepcopy(value)
        elif key in {'activity', 'sysLog'}:
            # Audit entries are generated on the server, not accepted from browser input.
            continue
        else:
            raise ApiError('Bạn không có quyền thay đổi mục ' + key + '.', 403)


def create_app(cfg=None):
    cfg = cfg or config()
    app = Flask(__name__, static_folder=None)
    hosts = {'127.0.0.1', 'localhost', '.trycloudflare.com'}
    hosts.update(urlsplit(x).hostname for x in cfg['origins'])
    app.config.update(MAX_CONTENT_LENGTH=8 * 1024 * 1024, TRUSTED_HOSTS=list(hosts))
    attempts, limit_lock = defaultdict(deque), threading.Lock()
    dummy_hash = generate_password_hash('nonexistent-account-placeholder')

    def body_json():
        value = request.get_json()
        if not isinstance(value, dict):
            raise ApiError('Nội dung yêu cầu phải là một đối tượng JSON.')
        return value

    def allowed_origins():
        # The supervisor can rotate its temporary public hostname without restarting active SQL transactions.
        current = config()
        return current['origins'] if current['database'] == cfg['database'] else cfg['origins']

    def rate_limit(action, limit=10, period=900):
        ip = request.headers.get('CF-Connecting-IP', request.remote_addr or 'local')
        key = (action, ip)
        with limit_lock:
            now = time.monotonic()
            q = attempts[key]
            while q and q[0] < now - period:
                q.popleft()
            if len(q) >= limit:
                raise ApiError('Quá nhiều yêu cầu. Vui lòng thử lại sau.', 429)
            q.append(now)
            if len(attempts) > 4096:
                for stale in list(attempts):
                    if not attempts[stale] or attempts[stale][-1] < now - period:
                        del attempts[stale]

    def user(conn, required=False):
        auth = request.headers.get('Authorization', '')
        token = auth[7:] if auth.startswith('Bearer ') else ''
        if not token:
            if required:
                raise ApiError('Vui lòng đăng nhập.', 401)
            return None
        hashed = hashlib.sha256(token.encode()).hexdigest()
        row = conn.execute('SELECT a.Username,a.Role,a.StudentId,a.MustChangePassword FROM dbo.KtxTokens t JOIN dbo.KtxAccounts a '
                           'ON a.Username=t.Username WHERE t.TokenHash=? AND t.ExpiresAt>SYSUTCDATETIME() AND a.Enabled=1', hashed).fetchone()
        if not row:
            raise ApiError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.', 401)
        if required and row[3] and request.path not in ('/api/auth/password', '/api/auth/logout'):
            raise ApiError('Bạn cần đổi mật khẩu tạm trước khi thực hiện thao tác này.', 403)
        return {'username': row[0], 'role': row[1], 'id': row[2], 'mustChangePassword': bool(row[3])}

    def issue_token(conn, username):
        token = secrets.token_urlsafe(32)
        conn.execute('DELETE dbo.KtxTokens WHERE ExpiresAt<=SYSUTCDATETIME()')
        conn.execute('INSERT dbo.KtxTokens(TokenHash,Username,ExpiresAt) VALUES (?,?,DATEADD(hour,12,SYSUTCDATETIME()))',
                     hashlib.sha256(token.encode()).hexdigest(), username)
        return token

    @app.before_request
    def check_origin():
        if request.path.startswith('/api/'):
            origin = request.headers.get('Origin')
            if origin and origin not in allowed_origins():
                raise ApiError('Nguồn truy cập không được phép.', 403)
            if request.method == 'OPTIONS':
                return '', 204

    @app.after_request
    def headers(response):
        origin = request.headers.get('Origin')
        if origin in allowed_origins():
            response.headers['Access-Control-Allow-Origin'] = origin
            response.headers['Vary'] = 'Origin'
            response.headers['Access-Control-Allow-Headers'] = 'Authorization,Content-Type'
            response.headers['Access-Control-Allow-Methods'] = 'GET,POST,PATCH,OPTIONS'
        response.headers['X-Content-Type-Options'] = 'nosniff'
        response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
        response.headers['X-Frame-Options'] = 'DENY'
        if request.path.startswith('/api/') or request.path.endswith('backend-config.js'):
            response.headers['Cache-Control'] = 'no-store'
        return response

    @app.errorhandler(ApiError)
    def api_error(error):
        return jsonify(error=error.message), error.status

    @app.errorhandler(pyodbc.IntegrityError)
    def invalid_sql_record(error):
        return jsonify(error='Dữ liệu bị trùng hoặc không thỏa điều kiện lưu. Hãy kiểm tra mã sinh viên, email và tải lại trước khi sửa tiếp.'), 409

    @app.errorhandler(Exception)
    def unexpected(error):
        if isinstance(error, HTTPException):
            return jsonify(error=error.description), error.code
        logging.exception('API failure')
        return jsonify(error='Máy chủ chưa xử lý được yêu cầu. Dữ liệu chưa được ghi.'), 500

    @app.get('/api/health')
    def health():
        with database(cfg) as conn:
            conn.execute('SELECT 1').fetchval()
        return jsonify(status='ok', storage='sql-server', project='ktx-nghe-an')

    @app.get('/api/state')
    def state():
        with database(cfg) as conn:
            who = user(conn)
            full, revision = load_state(conn)
        visible = view_state(full, who)
        if who and who['id']:
            reads = full.get('_users', {}).get(who['id'], {}).get('notificationReads', [])
            for note in visible.get('notifications', []):
                note['read'] = note['id'] in reads
        return jsonify(state=visible, revision=revision)

    @app.post('/api/auth/login')
    def login():
        rate_limit('login', 20)
        body = body_json()
        identifier = str(body.get('id', '')).strip()
        if len(identifier) > 254 or len(str(body.get('password', ''))) > 128:
            raise ApiError('Tài khoản hoặc mật khẩu không hợp lệ.', 401)
        with database(cfg) as conn:
            row = conn.execute('SELECT Username,Role,PasswordHash FROM dbo.KtxAccounts WHERE '
                               '(Username=? OR Email=?) AND Enabled=1', identifier, identifier).fetchone()
            # Always perform a hash check even for unknown accounts.
            hashed = row[2] if row else dummy_hash
            if not check_password_hash(hashed, str(body.get('password', ''))) or not row or row[1] != body.get('role'):
                raise ApiError('Tài khoản hoặc mật khẩu không đúng.', 401)
            token = issue_token(conn, row[0])
            audit(conn, row[0], 'login')
        return jsonify(token=token)

    @app.post('/api/auth/logout')
    def logout():
        token = request.headers.get('Authorization', '')[7:]
        with database(cfg) as conn:
            conn.execute('DELETE dbo.KtxTokens WHERE TokenHash=?', hashlib.sha256(token.encode()).hexdigest())
        return jsonify(ok=True)

    @app.post('/api/auth/register')
    def register():
        raise ApiError('Không tạo danh tính bằng thông tin tự khai. Liên hệ Ban quản lý để đối chiếu hồ sơ trường và cấp tài khoản.', 403)

    @app.post('/api/admin/roster')
    def import_roster():
        with database(cfg) as conn:
            who = user(conn, True)
            if who['role'] != 'admin':
                raise ApiError('Chỉ Ban quản lý được nhập dữ liệu trường.', 403)
        body = body_json()
        text, source = str(body.get('csv', '')), str(body.get('source', '')).strip()
        if not 10 <= len(source) <= 500 or not text or len(text.encode('utf8')) > 1024 * 1024:
            raise ApiError('Cần tệp CSV tối đa 1 MB và căn cứ từ nguồn trường (10–500 ký tự).')
        validate_input({'csv': text, 'source': source})
        text = text.lstrip('\ufeff')
        first = next((x for x in text.splitlines() if x.strip()), '')
        delimiter = ';' if ';' in first else ','
        rows = [(n, cells) for n, cells in enumerate(csv.reader(io.StringIO(text), delimiter=delimiter), 1)
                if any(c.strip() for c in cells)]
        # The header line is optional; without it the columns are read in the standard order.
        order = ROSTER_FIELDS
        canonical = {f.lower(): f for f in ROSTER_FIELDS}
        if rows and 'masinhvien' in {c.strip().lower() for c in rows[0][1]}:
            head = [canonical.get(c.strip().lower(), c.strip()) for c in rows[0][1]]
            if sorted(head) != sorted(ROSTER_FIELDS):
                raise ApiError('Dòng tiêu đề cần đúng các cột ' + ','.join(ROSTER_FIELDS) + ' (hoặc bỏ hẳn dòng tiêu đề).')
            order, rows = head, rows[1:]
        records, seen = [], set()
        for line, cells in rows:
            if len(cells) != len(order):
                raise ApiError('CSV dòng ' + str(line) + ' cần đủ 6 cột ' + ','.join(ROSTER_FIELDS) +
                               ', hiện có ' + str(len(cells)) + ' cột.')
            row = {k: v.strip() for k, v in zip(order, cells)}
            sid = row['MaSinhVien'].upper()
            record = {'id': sid, 'name': row['HoTen'], 'email': row['Email'].lower(), 'phone': row['DienThoai'],
                      'faculty': row['Khoa'], 'cls': row['Lop']}
            problem = (STUDENT_ID_RULE + ', đang là "' + row['MaSinhVien'] + '"' if not STUDENT_ID.fullmatch(sid) else
                       'mã sinh viên ' + sid + ' bị lặp trong danh sách' if sid in seen else
                       'họ tên cần 2–100 ký tự' if not 2 <= len(record['name']) <= 100 else
                       'email không hợp lệ' if not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', record['email'])
                       or len(record['email']) > 254 else
                       'số điện thoại cần đủ 10 chữ số, bắt đầu bằng 0, đang là "' + record['phone'] + '"'
                       if not re.fullmatch(r'0\d{9}', record['phone']) else
                       'khoa hoặc lớp dài quá 120 ký tự' if any(len(record[k]) > 120 for k in ('faculty', 'cls')) else None)
            if problem:
                raise ApiError('CSV dòng ' + str(line) + ': ' + problem + '.')
            seen.add(sid); records.append(record)
            if len(records) > 1000:
                raise ApiError('Mỗi lần chỉ nhập tối đa 1000 sinh viên.')
        if not records:
            raise ApiError('CSV chưa có dòng sinh viên.')
        with database(cfg) as conn:
            who = user(conn, True)
            if who['role'] != 'admin':
                raise ApiError('Chỉ Ban quản lý được nhập dữ liệu trường.', 403)
            # Student codes double as login names: never let one reuse a manager account name.
            reserved = {r[0].upper() for r in conn.execute("SELECT Username FROM dbo.KtxAccounts WHERE Role<>'student'").fetchall()}
            clash = next((r['id'] for r in records if r['id'] in reserved), None)
            if clash:
                raise ApiError('Mã sinh viên ' + clash + ' trùng tên tài khoản quản lý, hãy dùng mã khác.')
            full, _ = load_state(conn, True)
            students = {s['id']: s for s in full['students']}
            updated = 0
            for record in records:
                sid = record['id']; student = students.get(sid)
                if student is None:
                    student = {'room': None, 'bed': None, 'course': '', 'status': 'moi', 'avatar': 'av_hoanganh',
                               'emergency': {'name':'','relation':'','phone':''}}
                    full['students'].append(student)
                changed = not student.get('_rosterSource') or any(student.get(k) != v for k, v in record.items())
                if changed:
                    student.update(record)
                    student.update(verified=False, identityCheck=None, _rosterSource={'reference':source,'by':who['username'],'at':time.strftime('%d/%m/%Y %H:%M')})
                    conn.execute('UPDATE dbo.KtxAccounts SET Email=?,Enabled=0 WHERE StudentId=?', record['email'], sid)
                    conn.execute('DELETE t FROM dbo.KtxTokens t JOIN dbo.KtxAccounts a ON t.Username=a.Username WHERE a.StudentId=?', sid)
                    updated += 1
            validate_state(full)
            if updated:
                write_sections(conn, {'students': full['students']})
                audit(conn, who['username'], 'import authoritative school roster', seen)
        return jsonify(updated=updated, total=len(records))

    @app.post('/api/admin/verify/<sid>')
    def verify_student(sid):
        body = body_json()
        reference = str(body.get('reference','')).strip()
        validate_input(reference)
        if body.get('identityChecked') is not True or body.get('schoolRecordChecked') is not True or not 10 <= len(reference) <= 500:
            raise ApiError('Cần đối chiếu người thật, hồ sơ trường và ghi căn cứ (10–500 ký tự).')
        with database(cfg) as conn:
            who = user(conn, True)
            if who['role'] != 'admin':
                raise ApiError('Chỉ Ban quản lý được ghi nhận đối chiếu.', 403)
            full, _ = load_state(conn, True)
            student = next((s for s in full['students'] if s['id'] == sid), None)
            if not student or not student.get('_rosterSource'):
                raise ApiError('Cần nhập hồ sơ từ danh sách trường trước khi đối chiếu.')
            student.update(verified=True, identityCheck={'by':who['username'],'at':time.strftime('%d/%m/%Y %H:%M'),'reference':reference})
            write_sections(conn, {'students':full['students']})
            audit(conn, who['username'], 'record manual school and in-person identity check', [sid])
        return jsonify(ok=True)

    @app.post('/api/auth/password')
    def password():
        rate_limit('password', 10)
        body = body_json()
        new = str(body.get('new', ''))
        if not 12 <= len(new) <= 128:
            raise ApiError('Mật khẩu mới cần 12–128 ký tự.')
        with database(cfg) as conn:
            who = user(conn, True)
            old = conn.execute('SELECT PasswordHash FROM dbo.KtxAccounts WHERE Username=?', who['username']).fetchval()
            if not check_password_hash(old, str(body.get('old', ''))):
                raise ApiError('Mật khẩu hiện tại không đúng.', 403)
            # The initial password (code + phone) is guessable, so "changing" to it again is refused.
            if check_password_hash(old, new):
                raise ApiError('Mật khẩu mới phải khác mật khẩu hiện tại.')
            conn.execute('UPDATE dbo.KtxAccounts SET PasswordHash=?,MustChangePassword=0 WHERE Username=?', generate_password_hash(new), who['username'])
            conn.execute('DELETE dbo.KtxTokens WHERE Username=?', who['username'])
            token = issue_token(conn, who['username'])
            audit(conn, who['username'], 'change password')
        return jsonify(token=token)

    @app.get('/api/admin/accounts')
    def accounts():
        with database(cfg) as conn:
            who = user(conn, True)
            if who['role'] != 'admin':
                raise ApiError('Chỉ Ban quản lý được xem tài khoản.', 403)
            rows = conn.execute('SELECT Username,StudentId,Enabled,MustChangePassword FROM dbo.KtxAccounts WHERE Role=?', 'student').fetchall()
        return jsonify(accounts=[{'username': r[0], 'student': r[1], 'enabled': bool(r[2]),
                                  'mustChangePassword': bool(r[3])} for r in rows])

    @app.post('/api/admin/accounts/<sid>')
    def provision_account(sid):
        body = body_json()
        if body.get('identityChecked') is not True:
            raise ApiError('Cần đối chiếu danh tính trước khi cấp lại tài khoản.')
        with database(cfg) as conn:
            who = user(conn, True)
            if who['role'] != 'admin':
                raise ApiError('Chỉ Ban quản lý được cấp tài khoản.', 403)
            full, _ = load_state(conn, True)
            student = next((x for x in full['students'] if x['id'] == sid), None)
            if student is None:
                raise ApiError('Không tìm thấy sinh viên.', 404)
            if not identity_ready(student):
                raise ApiError('Cần nhập danh sách trường và ghi nhận đối chiếu danh tính ở mục Xác minh trước khi cấp tài khoản.', 403)
            phone = str(student.get('phone') or '').strip()
            if not re.fullmatch(r'0\d{9}', phone):
                raise ApiError('Hồ sơ ' + sid + ' chưa có số điện thoại hợp lệ (10 chữ số, bắt đầu bằng 0) để tạo mật khẩu ban đầu.')
            # Owner's rule: initial password = student code + phone number (e.g. 24ATT1540912345888);
            # the account is flagged so the student must replace it at first login.
            temporary = sid + phone
            hashed = generate_password_hash(temporary)
            email = student.get('email') or None
            exists = conn.execute('SELECT COUNT(*) FROM dbo.KtxAccounts WHERE Username=?', sid).fetchval()
            if exists:
                conn.execute('UPDATE dbo.KtxAccounts SET PasswordHash=?,Email=?,Enabled=1,MustChangePassword=1 WHERE Username=? AND Role=?', hashed, email, sid, 'student')
            else:
                conn.execute('INSERT dbo.KtxAccounts(Username,Email,Role,StudentId,PasswordHash,MustChangePassword) VALUES (?,?,?,?,?,1)', sid, email, 'student', sid, hashed)
            conn.execute('DELETE dbo.KtxTokens WHERE Username=?', sid)
            audit(conn, who['username'], 'provision student account after manual identity check', [sid])
        # Returned only to the authenticated manager; never included in shared state or logs.
        return jsonify(username=sid, temporaryPassword=temporary)

    @app.patch('/api/state')
    def save():
        body = body_json()
        changes = body.get('changes')
        if not isinstance(changes, dict) or len(changes) > 60 or PRIVATE_KEYS & changes.keys():
            raise ApiError('Nội dung cập nhật không hợp lệ.')
        with database(cfg) as conn:
            who = user(conn, True)
            full, revision = load_state(conn, True)
            html_paths = frozenset({('drafts','note','html')}) if who['role'] == 'admin' else frozenset()
            visible = view_state(full, who)
            for key, value in changes.items():
                validate_input(value, html_paths, (key,), markup_strings(visible.get(key)))
            if body.get('revision') != revision:
                expected = body.get('expected', {})
                current_view = view_state(full, who)
                if not changes or any(key not in expected or expected[key] != current_view.get(key) for key in changes):
                    raise ApiError('Dữ liệu đã được người khác cập nhật. Hãy tải lại trước khi sửa tiếp.', 409)
            if changes.keys() - full.keys():
                raise ApiError('Không được tạo mục dữ liệu tùy ý.')
            for key, value in changes.items():
                if type(value) is not type(full[key]):
                    raise ApiError('Kiểu dữ liệu không hợp lệ cho mục ' + key + '.')
                if isinstance(value, list) and any(not isinstance(row, dict) for row in value):
                    raise ApiError('Danh sách phải chứa các bản ghi hợp lệ.')
            def check_file_refs(value):
                if isinstance(value, dict):
                    if 'attachments' in value and (not isinstance(value['attachments'], list) or len(value['attachments']) > 20):
                        raise ApiError('Danh sách tệp đính kèm không hợp lệ.')
                    refs = ([value['fileId']] if value.get('fileId') else [])
                    refs += [x.get('id') for x in value.get('attachments', []) if isinstance(x, dict)]
                    for file_id in refs:
                        try:
                            uuid.UUID(str(file_id))
                        except (ValueError, TypeError):
                            raise ApiError('Tham chiếu tệp không hợp lệ.')
                        owner = conn.execute('SELECT OwnerUsername FROM dbo.KtxFiles WHERE FileId=?', str(file_id)).fetchval()
                        if not owner or who['role'] != 'admin' and owner != who['username']:
                            raise ApiError('Tệp không thuộc tài khoản này.', 403)
                    for child in value.values():
                        check_file_refs(child)
                elif isinstance(value, list):
                    for child in value:
                        check_file_refs(child)
            check_file_refs(changes)
            previous = copy.deepcopy(full)
            if who['role'] == 'admin':
                full.update(copy.deepcopy(changes))
            else:
                student_changes(full, view_state(full, who), changes, who['id'])
            validate_state(full)
            if who['role'] == 'admin':
                old_students = {s['id']:s for s in previous['students']}
                for student in full['students']:
                    old_student = old_students.get(student['id'], {})
                    if not old_student:
                        raise ApiError('Thêm sinh viên qua danh sách trường tại mục Xác minh.', 403)
                    if any(student.get(k) != old_student.get(k) for k in ('verified','identityCheck','_rosterSource','name','email')):
                        raise ApiError('Thay đổi danh tính qua nhập danh sách trường hoặc đối chiếu tại mục Xác minh.', 403)
                    assigned = student.get('status') == 'dang-o' and any(student.get(k) != old_student.get(k) for k in ('room','bed','status'))
                    if assigned and not identity_ready(student):
                        raise ApiError('Cần đối chiếu sinh viên theo hồ sơ trường trước khi phân phòng hoặc giường.', 403)
                for section, status in [('applications','da-duyet'),('contracts','hieu-luc')]:
                    old_rows = {x['id']:x for x in previous.get(section,[])}
                    for row in full.get(section,[]):
                        if row.get('status') == status and old_rows.get(row['id'],{}).get('status') != status:
                            student = next((s for s in full['students'] if s['id']==row.get('student')), None)
                            if not identity_ready(student):
                                raise ApiError('Cần đối chiếu danh tính trước khi duyệt hồ sơ hoặc kích hoạt hợp đồng.',403)
            dirty = {k: v for k, v in full.items() if previous.get(k) != v}
            if dirty:
                write_sections(conn, dirty)
                audit(conn, who['username'], 'save', dirty.keys())
                revision += 1
        return jsonify(revision=revision)

    @app.post('/api/contact')
    def contact():
        rate_limit('contact', 10)
        body = body_json()
        row = {k: str(body.get(k, '')).strip() for k in ['name', 'contact', 'msg']}
        validate_input(row)
        if not all(row.values()) or any(len(v) > 3000 for v in row.values()):
            raise ApiError('Vui lòng điền thông tin liên hệ hợp lệ.')
        with database(cfg) as conn:
            full, _ = load_state(conn, True)
            row.update(id='LH-' + secrets.token_hex(8), done=False, at=time.strftime('%d/%m/%Y %H:%M'))
            full['contacts'].append(row)
            write_sections(conn, {'contacts': full['contacts']})
        return jsonify(ok=True), 201

    @app.get('/api/files')
    def list_files():
        with database(cfg) as conn:
            who = user(conn, True)
            sql = 'SELECT TOP (500) FileId,OwnerUsername,FileName,ContentType,ByteSize,CreatedAt FROM dbo.KtxFiles'
            rows = conn.execute(sql + (' ORDER BY CreatedAt DESC' if who['role'] == 'admin' else
                ' WHERE OwnerUsername=? ORDER BY CreatedAt DESC'), *([] if who['role'] == 'admin' else [who['username']])).fetchall()
        return jsonify(files=[{'id': str(r[0]), 'owner': r[1], 'name': r[2], 'type': r[3],
                              'size': r[4], 'at': r[5].isoformat()} for r in rows])

    @app.post('/api/files')
    def upload_file():
        rate_limit('upload', 60)
        with database(cfg) as conn:
            who = user(conn, True)
            file = request.files.get('file')
            if file is None:
                raise ApiError('Chưa chọn tệp hồ sơ.')
            name = str(file.filename or '').replace('\\', '/').rsplit('/', 1)[-1]
            if not name or len(name) > 200 or any(ord(c) < 32 for c in name):
                raise ApiError('Tên tệp không hợp lệ.')
            content = file.stream.read(5 * 1024 * 1024 + 1)
            if not content or len(content) > 5 * 1024 * 1024:
                raise ApiError('Mỗi tệp cần có dữ liệu và không quá 5 MB.')
            kind = 'application/pdf' if content.startswith(b'%PDF-') and name.lower().endswith('.pdf') else (
                'image/png' if content.startswith(b'\x89PNG\r\n\x1a\n') and name.lower().endswith('.png') else
                'image/jpeg' if content.startswith(b'\xff\xd8\xff') and name.lower().endswith(('.jpg', '.jpeg')) else
                'image/webp' if content.startswith(b'RIFF') and content[8:12] == b'WEBP' and name.lower().endswith('.webp') else None)
            if not kind:
                raise ApiError('Chỉ nhận PDF, PNG, JPG hoặc WebP đúng định dạng.')
            file_id = str(uuid.uuid4())
            conn.execute('INSERT dbo.KtxFiles(FileId,OwnerUsername,FileName,ContentType,ByteSize,Sha256,Content) '
                         'VALUES (?,?,?,?,?,?,?)', file_id, who['username'], name, kind, len(content),
                         hashlib.sha256(content).hexdigest(), pyodbc.Binary(content))
            audit(conn, who['username'], 'upload file', [file_id])
        return jsonify(id=file_id, name=name, type=kind, size=len(content)), 201

    @app.get('/api/files/<file_id>')
    def download_file(file_id):
        try:
            uuid.UUID(file_id)
        except ValueError:
            raise ApiError('Không tìm thấy tệp.', 404)
        with database(cfg) as conn:
            who = user(conn, True)
            row = conn.execute('SELECT OwnerUsername,FileName,ContentType,Content FROM dbo.KtxFiles WHERE FileId=?', file_id).fetchone()
            if row is None or who['role'] != 'admin' and row[0] != who['username']:
                raise ApiError('Không tìm thấy tệp hoặc không có quyền truy cập.', 404)
        return send_file(io.BytesIO(bytes(row[3])), mimetype=row[2], as_attachment=True, download_name=row[1])

    @app.get('/api/payment-qr')
    def payment_qr():
        with database(cfg) as conn:
            user(conn, True)
        if not PAYMENT_QR.is_file():
            raise ApiError('Chưa có mã QR thanh toán.', 404)
        return send_file(io.BytesIO(PAYMENT_QR.read_bytes()), mimetype='image/png')

    @app.get('/js/backend-config.js')
    def backend_config():
        # This route, and only this route, enables SQL mode on a locally served copy.
        return 'window.KTX_BACKEND_URL = location.origin;', 200, {'Content-Type': 'application/javascript; charset=utf-8'}

    @app.get('/')
    @app.get('/<path:filename>')
    def static(filename='index.html'):
        if not (filename in {'index.html', 'mo-tren-may.html', 'sitemap.xml'} or filename.startswith(('js/', 'css/', 'assets/'))):
            raise ApiError('Không tìm thấy tài nguyên.', 404)
        return send_from_directory(ROOT / 'ktx-website', filename)

    return app


if __name__ == '__main__':
    from waitress import serve
    import argparse
    parser = argparse.ArgumentParser()
    parser.add_argument('--init-only', action='store_true')
    args = parser.parse_args()
    cfg = config()
    initialize(cfg)
    if args.init_only:
        print('SQL database initialised; credentials remain in the ignored server/.runtime/ folder')
    else:
        print('SQL Server connected. Website: http://127.0.0.1:' + str(cfg['port']), flush=True)
        serve(create_app(cfg), host='127.0.0.1', port=cfg['port'], threads=8, max_request_body_size=8 * 1024 * 1024)
