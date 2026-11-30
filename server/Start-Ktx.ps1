$ErrorActionPreference = 'Stop'
$taskRepo = Split-Path -Parent $PSScriptRoot
$taskPython = Join-Path $PSScriptRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $taskPython)) { throw 'Run: python -m venv server/.venv; then install server/requirements.txt' }
Set-Location -LiteralPath $taskRepo
& $taskPython (Join-Path $PSScriptRoot 'app.py')
