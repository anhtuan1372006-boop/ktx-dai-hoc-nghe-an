$ErrorActionPreference = 'Stop'
$taskRepo = Split-Path -Parent $PSScriptRoot
try { Stop-ScheduledTask -TaskName 'KTXNgheAn-SharedSQL' -ErrorAction Stop } catch { }
foreach ($taskName in @('service.pid','tunnel.pid','api.pid')) {
  $taskPidFile = Join-Path $PSScriptRoot ('.runtime\' + $taskName)
  if (-not (Test-Path -LiteralPath $taskPidFile)) { continue }
  $taskProcessId = 0
  if (-not [int]::TryParse((Get-Content -LiteralPath $taskPidFile -Raw).Trim(), [ref]$taskProcessId)) { continue }
  $taskProcess = Get-CimInstance Win32_Process -Filter ('ProcessId=' + $taskProcessId)
  if ($taskProcess -and $taskProcess.CommandLine -and $taskProcess.CommandLine.IndexOf($taskRepo,[StringComparison]::OrdinalIgnoreCase) -ge 0) {
    Stop-Process -Id $taskProcessId -ErrorAction SilentlyContinue
  }
}
Write-Output 'Stopped only the recorded KTX app processes. SQL Server was left running.'
