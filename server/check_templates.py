"""Render templates with server-scoped seed data, without accessing any SQL database."""
import subprocess

from app import ROOT, dumps, seed_data, view_state


full = seed_data()
new_sid = 'SV999999'
full['students'].append({'id': new_sid, 'name': 'Sinh viên kiểm thử', 'email': 'new@example.invalid',
    'phone': '0900000000', 'faculty': '', 'cls': '', 'course': '', 'room': None, 'bed': None,
    'status': 'moi', 'verified': False, 'avatar': 'av_hoanganh', 'emergency': {}})
snapshots = {
    'admin': view_state(full, {'role': 'admin'}),
    'student': view_state(full, {'role': 'student', 'id': 'SV260001'}),
    'new-student': view_state(full, {'role': 'student', 'id': new_sid}),
    'public': view_state(full, None),
}
result = subprocess.run(['node', str(ROOT / 'tools/test_sql_templates.cjs')],
    input=dumps(snapshots).encode('utf8'), capture_output=True, cwd=ROOT)
print(result.stdout.decode('utf8'), end='')
if result.stderr:
    print(result.stderr.decode('utf8'), end='')
raise SystemExit(result.returncode)
