param([ValidateRange(1024,65535)][int]$Port = 7070)

$ErrorActionPreference = 'Stop'
foreach ($name in 'DB_URL', 'DB_PASSWORD') {
    if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, 'Process'))) {
        $saved = [Environment]::GetEnvironmentVariable($name, 'User')
        if (-not [string]::IsNullOrWhiteSpace($saved)) {
            [Environment]::SetEnvironmentVariable($name, $saved, 'Process')
        }
    }
    if ([string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($name, 'Process'))) {
        throw "$name is missing. Configure the database connection using README.md."
    }
}

$env:KYUSEELAB_PORT = "$Port"
Push-Location -LiteralPath $PSScriptRoot
try {
    & mvn.cmd compile exec:java
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    Pop-Location
}
