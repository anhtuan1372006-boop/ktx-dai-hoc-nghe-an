"""Integration checks against a separate SQL Server test database, never the KTX database."""
import copy
import csv
import io
import json
from pathlib import Path
import secrets
import tempfile
import unittest
from unittest import mock

from app import RUNTIME, config, create_app, database, initialize, load_state, view_state, write_sections


class SharedSqlTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cfg = config() | {'database': 'KTXNgheAn_ApiTest'}
        initialize(cls.cfg)
        cls.client = create_app(cls.cfg).test_client()
        text = (RUNTIME / 'QUAN_TRI_KTXNgheAn_ApiTest.txt').read_text(encoding='utf8')
        password = text.split('Password: ', 1)[1].splitlines()[0]
        r = cls.client.post('/api/auth/login', json={'role': 'admin', 'id': 'admin', 'password': password})
        assert r.status_code == 200, r.get_json()
        cls.admin = {'Authorization': 'Bearer ' + r.get_json()['token']}

    def snapshot(self, headers=None):
        r = self.client.get('/api/state', headers=headers)
        self.assertEqual(r.status_code, 200)
        return r.get_json()

    def school_record(self, sid=None, verify=True):
        sid = sid or 'SV' + str(800000 + secrets.randbelow(199999))
        content = io.StringIO()
        writer = csv.writer(content)
        writer.writerow(['MaSinhVien','HoTen','Email','DienThoai','Khoa','Lop'])
        writer.writerow([sid,'SQL integration test',sid.lower()+'@example.invalid','0900000000','Test faculty','Test class'])
        r = self.client.post('/api/admin/roster', headers=self.admin,
            json={'csv':content.getvalue(),'source':'Official test school roster reference'})
        self.assertEqual(r.status_code,200,r.get_json())
        if verify:
            checked = self.client.post('/api/admin/verify/'+sid,headers=self.admin,
                json={'identityChecked':True,'schoolRecordChecked':True,'reference':'In-person test verification record'})
            self.assertEqual(checked.status_code,200,checked.get_json())
        return sid

    def register(self):
        sid = self.school_record()
        issued = self.client.post('/api/admin/accounts/'+sid,headers=self.admin,json={'identityChecked':True})
        self.assertEqual(issued.status_code,200,issued.get_json())
        temporary = issued.get_json()['temporaryPassword']
        ip={'CF-Connecting-IP':'198.51.100.'+str(secrets.randbelow(250)+1)}
        login = self.client.post('/api/auth/login',headers=ip,json={'role':'student','id':sid,'password':temporary})
        self.assertEqual(login.status_code,200,login.get_json())
        changed = self.client.post('/api/auth/password',headers=ip|{'Authorization':'Bearer '+login.get_json()['token']},
            json={'old':temporary,'new':secrets.token_urlsafe(18)})
        self.assertEqual(changed.status_code,200,changed.get_json())
        return sid, {'Authorization': 'Bearer ' + changed.get_json()['token']}

    def test_anonymous_privacy_and_authorization(self):
        public = self.snapshot()['state']
        self.assertEqual(public['students'], [])
        self.assertEqual(public['invoices'], [])
        self.assertEqual(public['contacts'], [])
        self.assertIsNone(public['session'])
        self.assertEqual(self.client.patch('/api/state', json={'changes': {}, 'revision': 0}).status_code, 401)
        self.assertEqual(self.client.get('/api/state', headers={'Origin': 'https://evil.invalid'}).status_code, 403)
        self.assertEqual(self.client.get('/server/.runtime/config.json').status_code, 404)

    def test_shared_write_sql_view_and_stale_revision(self):
        a = self.snapshot(self.admin)
        rooms = copy.deepcopy(a['state']['rooms'])
        old_price = rooms[0]['price']
        rooms[0]['price'] = old_price + 1000
        payload = {'revision': a['revision'], 'changes': {'rooms': rooms}}
        saved = self.client.patch('/api/state', json=payload, headers=self.admin)
        self.assertEqual(saved.status_code, 200, saved.get_json())
        with database(self.cfg) as conn:
            price = conn.execute('SELECT GiaPhong FROM dbo.Phong WHERE MaPhong=?', rooms[0]['code']).fetchval()
            self.assertEqual(int(price), old_price + 1000)
        # A different app/client reads the same SQL state, not browser storage.
        second = create_app(self.cfg).test_client().get('/api/state', headers=self.admin).get_json()
        self.assertEqual(second['state']['rooms'][0]['price'], old_price + 1000)
        self.assertEqual(self.client.patch('/api/state', json=payload, headers=self.admin).status_code, 409)

    def test_student_isolation_and_pending_application(self):
        sid, headers = self.register()
        current = self.snapshot(headers)
        self.assertEqual([x['id'] for x in current['state']['students']], [sid])
        self.assertNotIn('password', current['state']['students'][0])
        record = {'id': 'TEST-' + secrets.token_hex(6), 'student': sid, 'room': 'A304', 'bed': 1,
                  'status': 'cho-duyet', 'type': 'Test application', 'docs': []}
        profile = copy.deepcopy(current['state']['students'])
        profile[0]['status'] = 'cho-phan-phong'
        r = self.client.patch('/api/state', headers=headers,
            json={'revision': current['revision'], 'changes': {'applications': [record], 'students': profile}})
        self.assertEqual(r.status_code, 200, r.get_json())
        current = self.snapshot(headers)
        record['status'] = 'da-duyet'
        denied = self.client.patch('/api/state', headers=headers,
            json={'revision': current['revision'], 'changes': {'applications': [record]}})
        self.assertEqual(denied.status_code, 403)
        student = copy.deepcopy(current['state']['students'])
        student[0]['status'] = 'dang-o'; student[0]['room'] = 'A304'; student[0]['bed'] = 1
        denied = self.client.patch('/api/state', headers=headers,
            json={'revision': current['revision'], 'changes': {'students': student}})
        self.assertEqual(denied.status_code, 403)
        other_id, other = self.register()
        self.assertEqual(self.snapshot(other)['state']['applications'], [])
        admin = self.snapshot(self.admin)['state']
        self.assertTrue(any(x['id'] == record['id'] and x['status'] == 'cho-duyet' for x in admin['applications']))

    def test_bed_collision_rolls_back(self):
        current = self.snapshot(self.admin)
        students = copy.deepcopy(current['state']['students'])
        live = [x for x in students if x['status'] == 'dang-o']
        live[1]['room'], live[1]['bed'] = live[0]['room'], live[0]['bed']
        r = self.client.patch('/api/state', headers=self.admin,
            json={'revision': current['revision'], 'changes': {'students': students}})
        self.assertEqual(r.status_code, 400)
        after = self.snapshot(self.admin)
        self.assertEqual(after['revision'], current['revision'])
        self.assertEqual(after['state']['students'], current['state']['students'])

    def test_no_demo_admin_password_and_no_html_payload(self):
        r = self.client.post('/api/auth/login', json={'role': 'admin', 'id': 'admin', 'password': 'admin123'})
        self.assertEqual(r.status_code, 401)
        current = self.snapshot(self.admin)
        general = copy.deepcopy(current['state']['general']); general['name'] = '<script>alert(1)</script>'
        r = self.client.patch('/api/state', headers=self.admin,
            json={'revision': current['revision'], 'changes': {'general': general}})
        self.assertEqual(r.status_code, 400)

    def test_payment_qr_requires_sign_in(self):
        sid,headers=self.register()
        with tempfile.TemporaryDirectory() as folder:
            image=Path(folder)/'qr.png'
            with mock.patch('app.PAYMENT_QR',image):
                self.assertEqual(self.client.get('/api/payment-qr').status_code,401)
                self.assertEqual(self.client.get('/api/payment-qr',headers=headers).status_code,404)
                image.write_bytes(b'\x89PNG\r\n\x1a\ntest')
                self.assertEqual(self.client.get('/api/payment-qr').status_code,401)
                shown=self.client.get('/api/payment-qr',headers=headers)
                self.assertEqual((shown.status_code,shown.mimetype,shown.data),(200,'image/png',image.read_bytes()))

    def test_student_can_mark_formatted_notifications_read(self):
        sid,headers=self.register()
        with database(self.cfg) as conn:  # a formatted notice written by the manager for this student
            full,_=load_state(conn,True)
            full['notifications'].append({'id':'FMT-'+sid,'to':sid,'title':'Formatted','body':['Hạn <b>30/11</b>'],'read':False})
            write_sections(conn,{'notifications':full['notifications']})
        current=self.snapshot(headers)
        notes=copy.deepcopy(current['state']['notifications'])
        self.assertIn('<b>',json.dumps(notes))
        for note in notes: note['read']=True
        ok=self.client.patch('/api/state',headers=headers,json={'revision':current['revision'],'changes':{'notifications':notes}})
        self.assertEqual(ok.status_code,200,ok.get_json())
        current=self.snapshot(headers)
        self.assertTrue(all(n['read'] for n in current['state']['notifications']))
        notes=copy.deepcopy(current['state']['notifications']); notes[0]['title']='<b>forged</b>'
        bad=self.client.patch('/api/state',headers=headers,json={'revision':current['revision'],'changes':{'notifications':notes}})
        self.assertIn(bad.status_code,(400,403))

    def test_independent_students_can_save_after_another_student(self):
        sid1, user1 = self.register()
        sid2, user2 = self.register()
        before1, before2 = self.snapshot(user1), self.snapshot(user2)
        for before, headers, label in [(before1,user1,'0900000001'),(before2,user2,'0900000002')]:
            records = copy.deepcopy(before['state']['students']); records[0]['phone'] = label
            r = self.client.patch('/api/state', headers=headers, json={'revision':before['revision'],
                'expected':{'students':before['state']['students']},'changes':{'students':records}})
            self.assertEqual(r.status_code,200,r.get_json())
        self.assertEqual(self.snapshot(user1)['state']['students'][0]['phone'],'0900000001')
        self.assertEqual(self.snapshot(user2)['state']['students'][0]['phone'],'0900000002')

    def test_actual_document_bytes_and_owner_permissions(self):
        sid1, user1 = self.register(); sid2, user2 = self.register()
        data=b'%PDF-1.4\n1 0 obj <</Type /Catalog>> endobj\n%%EOF\n'
        r=self.client.post('/api/files',headers=user1,data={'file':(io.BytesIO(data),'test-proof.pdf')})
        self.assertEqual(r.status_code,201,r.get_json()); fid=r.get_json()['id']
        self.assertEqual(self.client.get('/api/files/'+fid,headers=user1).data,data)
        self.assertEqual(self.client.get('/api/files/'+fid,headers=user2).status_code,404)
        self.assertEqual(self.client.get('/api/files/'+fid).status_code,401)
        self.assertEqual(self.client.get('/api/files/'+fid,headers=self.admin).data,data)
        bad=self.client.post('/api/files',headers=user1,data={'file':(io.BytesIO(b'<script>bad</script>'),'bad.pdf')})
        self.assertEqual(bad.status_code,400)
        current=self.snapshot(user2)
        app={'id':'TEST-'+secrets.token_hex(8),'student':sid2,'room':'A304','bed':1,
             'status':'cho-duyet','attachments':[{'id':fid,'name':'test-proof.pdf'}]}
        denied=self.client.patch('/api/state',headers=user2,
            json={'revision':current['revision'],'changes':{'applications':[app]}})
        self.assertEqual(denied.status_code,403)

    def test_changed_school_identity_disables_account_and_revokes_access(self):
        sid,headers=self.register()
        content='MaSinhVien,HoTen,Email,DienThoai,Khoa,Lop\n'+sid+',Changed school name,'+sid.lower()+'@example.invalid,0900000000,Test faculty,Test class\n'
        result=self.client.post('/api/admin/roster',headers=self.admin,json={'csv':content,'source':'Corrected official school roster record'})
        self.assertEqual(result.status_code,200,result.get_json())
        self.assertEqual(self.client.get('/api/state',headers=headers).status_code,401)
        accounts=self.client.get('/api/admin/accounts',headers=self.admin).get_json()['accounts']
        self.assertFalse(next(a for a in accounts if a['student']==sid)['enabled'])
        student=next(s for s in self.snapshot(self.admin)['state']['students'] if s['id']==sid)
        self.assertFalse(student['verified']);self.assertIsNone(student['identityCheck'])

    def test_manager_can_provision_and_temporary_password_must_change(self):
        self.school_record('SV260001')
        r=self.client.post('/api/admin/accounts/SV260001',headers=self.admin,json={'identityChecked':True})
        self.assertEqual(r.status_code,200,r.get_json())
        temporary=r.get_json()['temporaryPassword']
        self.assertEqual(temporary,'SV260001'+'0900000000')  # rule: student code + phone number
        login=self.client.post('/api/auth/login',json={'role':'student','id':'SV260001','password':temporary})
        self.assertEqual(login.status_code,200)
        headers={'Authorization':'Bearer '+login.get_json()['token']}
        current=self.snapshot(headers)
        self.assertTrue(current['state']['session']['mustChangePassword'])
        self.assertEqual(self.client.patch('/api/state',headers=headers,json={'changes':{},'revision':current['revision']}).status_code,403)
        same=self.client.post('/api/auth/password',headers=headers,json={'old':temporary,'new':temporary})
        self.assertEqual(same.status_code,400)
        self.assertIn('khác mật khẩu hiện tại',same.get_json()['error'])
        new_password=secrets.token_urlsafe(18)
        changed=self.client.post('/api/auth/password',headers=headers,json={'old':temporary,'new':new_password})
        self.assertEqual(changed.status_code,200,changed.get_json())
        fresh={'Authorization':'Bearer '+changed.get_json()['token']}
        self.assertFalse(self.snapshot(fresh)['state']['session']['mustChangePassword'])
        self.assertEqual(self.client.get('/api/state',headers=headers).status_code,401)
        self.assertEqual(self.client.get('/api/admin/accounts',headers=fresh).status_code,403)

    def test_self_declared_identity_and_unverified_accounts_are_blocked(self):
        sid=self.school_record(verify=False)
        self.assertEqual(self.client.post('/api/auth/register',json={'id':sid,'password':'pretend-password'}).status_code,403)
        issued=self.client.post('/api/admin/accounts/'+sid,headers=self.admin,json={'identityChecked':True})
        self.assertEqual(issued.status_code,403)
        checked=self.client.post('/api/admin/verify/'+sid,headers=self.admin,
            json={'identityChecked':False,'schoolRecordChecked':True,'reference':'Test verification reference'})
        self.assertEqual(checked.status_code,400)
        snapshot=self.snapshot(self.admin)
        student=next(s for s in snapshot['state']['students'] if s['id']==sid)
        student['verified']=True
        forged=self.client.patch('/api/state',headers=self.admin,
            json={'revision':snapshot['revision'],'changes':{'students':snapshot['state']['students']}})
        self.assertEqual(forged.status_code,403)

    def test_roster_import_is_atomic_and_student_identity_is_immutable(self):
        sid,headers=self.register()
        before=self.snapshot(self.admin)
        bad='MaSinhVien,HoTen,Email,DienThoai,Khoa,Lop\nSV700001,Valid Name,valid@example.invalid,0900000000,Faculty,Class\nNOT-SV,Bad,bad,12,Faculty,Class\n'
        result=self.client.post('/api/admin/roster',headers=self.admin,json={'csv':bad,'source':'Official test school roster reference'})
        self.assertEqual(result.status_code,400)
        self.assertEqual(self.snapshot(self.admin)['revision'],before['revision'])
        self.assertEqual(self.client.post('/api/admin/roster',headers=headers,json={'csv':bad,'source':'Official test school roster reference'}).status_code,403)
        self.assertEqual(self.client.post('/api/admin/roster',json={'csv':bad,'source':'Official test school roster reference'}).status_code,401)
        current=self.snapshot(headers)
        records=copy.deepcopy(current['state']['students']);records[0]['name']='Different identity'
        denied=self.client.patch('/api/state',headers=headers,
            json={'revision':current['revision'],'changes':{'students':records}})
        self.assertEqual(denied.status_code,403)

    def test_roster_school_code_rule_and_optional_header(self):
        source={'source':'Official test school roster reference'}
        code='%02dATT%03d'%(10+secrets.randbelow(90),secrets.randbelow(1000))
        # No header line, lower-case code: accepted and stored upper-case.
        ok=self.client.post('/api/admin/roster',headers=self.admin,json=source|{'csv':code.lower()+',Nguyễn Văn B,'+code.lower()+'@example.invalid,0912345888,Công nghệ thông tin, K11A1\n'})
        self.assertEqual(ok.status_code,200,ok.get_json())
        self.assertIn(code,[s['id'] for s in self.snapshot(self.admin)['state']['students']])
        for bad in ('24ATT15','24ATT1545','24123456','ABCDEFGH','24ATT-54','24ĐTT154','24 TT154'):
            r=self.client.post('/api/admin/roster',headers=self.admin,json=source|{'csv':bad+',Ten Hop Le,x@example.invalid,0912345888,Khoa,Lop\n'})
            self.assertEqual(r.status_code,400,bad)
            self.assertIn('mã sinh viên cần đúng 8 ký tự',r.get_json()['error'],bad)
        phone=self.client.post('/api/admin/roster',headers=self.admin,json=source|{'csv':'24ATT154,Ten Hop Le,x@example.invalid,012345888,Khoa,Lop\n'})
        self.assertIn('số điện thoại',phone.get_json()['error'])

    def test_student_meter_readings_and_history_are_scoped(self):
        with database(self.cfg) as conn:
            full,_=load_state(conn)
        own=view_state(full,{'role':'student','id':'SV260001'})
        self.assertTrue(own['meters'])
        self.assertTrue(all(set(rows)=={'A302'} for rows in own['meters'].values()))
        self.assertTrue(all('SV260001' in x['s'] for x in own['bedHistory']))
        self.assertEqual(view_state(full,None)['meters'],{})

    def test_chat_is_shared_with_manager_but_sender_cannot_be_forged(self):
        sid,headers=self.register();before=self.snapshot(headers)
        messages=[{'me':True,'t':'Please check my dormitory application','d':'01/12/2026 10:00'}]
        r=self.client.patch('/api/state',headers=headers,
            json={'revision':before['revision'],'changes':{'chats':{sid:messages}}})
        self.assertEqual(r.status_code,200,r.get_json())
        current=self.snapshot(headers)
        forged=messages+[{'me':False,'t':'Approved by manager','d':'01/12/2026 10:01'}]
        denied=self.client.patch('/api/state',headers=headers,
            json={'revision':current['revision'],'changes':{'chats':{sid:forged}}})
        self.assertEqual(denied.status_code,403)
        manager=self.snapshot(self.admin);all_chats=manager['state']['chats']
        self.assertEqual(all_chats[sid],messages)
        all_chats[sid].append({'me':False,'t':'We have received your request','d':'01/12/2026 10:02'})
        reply=self.client.patch('/api/state',headers=self.admin,
            json={'revision':manager['revision'],'changes':{'chats':all_chats}})
        self.assertEqual(reply.status_code,200,reply.get_json())
        student=self.snapshot(headers)['state']['chats']
        self.assertEqual(set(student),{sid});self.assertEqual(len(student[sid]),2)


if __name__ == '__main__':
    unittest.main()
