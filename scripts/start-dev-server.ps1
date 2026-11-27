# 在后台长开 Expo 测试服务（隧道模式），供 iPhone 上的 Expo Go 多天试用。
# 用法：powershell -NoProfile -ExecutionPolicy Bypass -File scripts\start-dev-server.ps1 -TokenFile <存 Expo 访问令牌的文件>
# 令牌文件不进仓库；日志写到 %TEMP%\praxis-expo.log。停：结束命令行里含 "expo start" 且在本文件夹的 node 进程。
param([Parameter(Mandatory = $true)][string]$TokenFile)
$root = Split-Path $PSScriptRoot -Parent
$log = Join-Path $env:TEMP 'praxis-expo.log'
$cmd = "`$env:EXPO_TOKEN = (Get-Content -Raw '$TokenFile').Trim(); Set-Location '$root'; npx expo start --tunnel *> '$log'"
Start-Process powershell.exe -WindowStyle Hidden -ArgumentList '-NoProfile', '-Command', $cmd
"已在后台启动，日志：$log"
