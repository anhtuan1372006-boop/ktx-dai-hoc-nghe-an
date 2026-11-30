# Runs as the current Windows user, without storing a Windows password or changing SQL/firewall settings.
$ErrorActionPreference = 'Stop'
$taskRepo = Split-Path -Parent $PSScriptRoot
$taskPython = Join-Path $PSScriptRoot '.venv\Scripts\pythonw.exe'
$taskService = Join-Path $PSScriptRoot 'service.py'
if (-not (Test-Path -LiteralPath $taskPython)) { throw 'Python virtual environment is missing.' }
$taskArguments = '"' + $taskService + '" --publish'
try {
  $taskOwner = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
  $taskAction = New-ScheduledTaskAction -Execute $taskPython -Argument $taskArguments -WorkingDirectory $taskRepo
  $taskTrigger = New-ScheduledTaskTrigger -AtLogOn -User $taskOwner
  $taskPrincipal = New-ScheduledTaskPrincipal -UserId $taskOwner -LogonType Interactive -RunLevel Limited
  $taskSettings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -ExecutionTimeLimit ([TimeSpan]::Zero) -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1) -MultipleInstances IgnoreNew
  Register-ScheduledTask -TaskName 'KTXNgheAn-SharedSQL' -Action $taskAction -Trigger $taskTrigger -Principal $taskPrincipal -Settings $taskSettings -Description 'KTX SQL API and temporary HTTPS access; publishes only the API address to the existing gh-pages branch.' -Force | Out-Null
  Start-ScheduledTask -TaskName 'KTXNgheAn-SharedSQL'
  Write-Output 'Shared SQL service enabled at Windows sign-in.'
} catch {
  # A per-user Startup shortcut works when Task Scheduler registration is unavailable.
  $taskStartup = [Environment]::GetFolderPath('Startup')
  $taskShell = New-Object -ComObject WScript.Shell
  $taskShortcut = $taskShell.CreateShortcut((Join-Path $taskStartup 'KTXNgheAn-SharedSQL.lnk'))
  $taskShortcut.TargetPath = $taskPython
  $taskShortcut.Arguments = $taskArguments
  $taskShortcut.WorkingDirectory = $taskRepo
  $taskShortcut.WindowStyle = 7
  $taskShortcut.Save()
  Start-Process -FilePath $taskPython -ArgumentList $taskArguments -WorkingDirectory $taskRepo -WindowStyle Hidden
  Write-Output 'Shared SQL service enabled through this user''s Startup shortcut.'
}
