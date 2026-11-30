"""Create a new copy-only SQL backup in the instance's own backup directory and verify its checksum."""
from datetime import datetime
from pathlib import Path
import secrets

import pyodbc
from app import RUNTIME, config, connection_string

cfg = config()
conn = pyodbc.connect(connection_string(cfg), autocommit=True, timeout=10)
try:
    folder = conn.execute("SELECT CAST(SERVERPROPERTY('InstanceDefaultBackupPath') AS nvarchar(4000))").fetchval()
    if not folder:
        raise RuntimeError('SQL Server backup directory is not configured')
    target = (Path(folder) / (cfg['database'] + '_' + datetime.now().strftime('%Y%m%d_%H%M%S') + '_' + secrets.token_hex(3) + '.bak')).resolve()
    if target.parent != Path(folder).resolve() or target.exists():
        raise RuntimeError('Unexpected or existing backup target')
    cursor = conn.execute('DECLARE @path nvarchar(4000)=?; BACKUP DATABASE [' + cfg['database'] + '] TO DISK=@path WITH COPY_ONLY,CHECKSUM', str(target))
    while cursor.nextset():
        pass
    cursor = conn.execute('DECLARE @path nvarchar(4000)=?; RESTORE VERIFYONLY FROM DISK=@path WITH CHECKSUM', str(target))
    while cursor.nextset():
        pass
    (RUNTIME / 'BAN_SAO_LUU.txt').write_text(str(target) + '\nChecksum verification passed.\n', encoding='utf8')
    print('Copy-only backup created and checksum verified.')
    print(str(target))
finally:
    conn.close()
