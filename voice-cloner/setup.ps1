$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ScriptDir

Write-Host "== Brief25 Local Voice Cloner (XTTS-v2) Setup ==" -ForegroundColor Cyan

# 1. Ensure uv is available (manages an isolated Python 3.11 venv cleanly)
$uvCmd = Get-Command uv -ErrorAction SilentlyContinue
if (-not $uvCmd) {
  Write-Host "Installing uv package manager..." -ForegroundColor Yellow
  python -m pip install --user uv
  $userScripts = python -c "import sysconfig; print(sysconfig.get_path('scripts', 'nt_user'))"
  $env:Path = "$userScripts;$env:Path"
  $uvCmd = Get-Command uv -ErrorAction SilentlyContinue
}
if (-not $uvCmd) {
  throw "Could not find 'uv' after install. Restart PowerShell and re-run .\voice-cloner\setup.ps1"
}

# 2. Create isolated Python 3.11 virtual environment inside voice-cloner\.venv
if (-not (Test-Path ".venv\Scripts\python.exe")) {
  Write-Host "Creating isolated Python 3.11 environment (.venv)..." -ForegroundColor Yellow
  uv venv --python 3.11 .venv
}

$venvPy = Join-Path $ScriptDir ".venv\Scripts\python.exe"

# 3. Install PyTorch (CUDA if NVIDIA GPU detected, otherwise CPU wheel)
$hasNvidia = [bool](Get-Command nvidia-smi -ErrorAction SilentlyContinue)
if ($hasNvidia) {
  Write-Host "NVIDIA GPU detected — installing CUDA PyTorch..." -ForegroundColor Green
  uv pip install --python $venvPy torch torchaudio --index-url https://download.pytorch.org/whl/cu124
} else {
  Write-Host "No NVIDIA GPU detected — installing CPU PyTorch (free, works on any PC)..." -ForegroundColor Yellow
  uv pip install --python $venvPy torch torchaudio --index-url https://download.pytorch.org/whl/cpu
}

# 4. Install Coqui XTTS-v2 and audio utilities
Write-Host "Installing coqui-tts, soundfile, and numpy..." -ForegroundColor Yellow
uv pip install --python $venvPy -r requirements.txt

# 5. Verify installation
Write-Host "Verifying XTTS-v2 worker..." -ForegroundColor Cyan
$checkJson = & $venvPy clone_tts.py --check
Write-Host $checkJson
Write-Host ""
Write-Host "Setup complete! Start Brief25 with 'node server.mjs' and open http://localhost:4175/studio" -ForegroundColor Green
Write-Host "Note: The first generation downloads the ~2 GB XTTS-v2 model once." -ForegroundColor DarkGray
