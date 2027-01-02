param([ValidateSet('serve','check','test','start','show')] [string]$Action='check')
$ErrorActionPreference='Stop'
if ([IO.Path]::GetPathRoot($PSScriptRoot) -ne 'D:\') { throw 'Run from the D drive checkout.' }
Set-Location -LiteralPath $PSScriptRoot
$work=Join-Path (Split-Path -Parent $PSScriptRoot) 'Phase1Work'
foreach($name in 'tmp','cache','pip','npm','hf'){
    [void][IO.Directory]::CreateDirectory((Join-Path $work $name))
}
$env:TEMP=$env:TMP=Join-Path $work 'tmp'
$env:XDG_CACHE_HOME=Join-Path $work 'cache'
$env:PIP_CACHE_DIR=Join-Path $work 'pip'
$env:npm_config_cache=Join-Path $work 'npm'
$env:HF_HOME=Join-Path $work 'hf'
$env:PYTHONDONTWRITEBYTECODE='1'
$env:PYTHONPATH=Join-Path $PSScriptRoot '.deps'
$env:OLLAMA_MODELS='D:\OllamaModels'
$env:OLLAMA_NO_CLOUD='1'
$env:OLLAMA_NOPRUNE='1'
$env:OLLAMA_HOST='127.0.0.1:11449'
$env:OLLAMA_MAX_LOADED_MODELS='1'
$env:OLLAMA_NUM_PARALLEL='1'
$env:FIELDSAKSHI_OLLAMA_PORT='11449'
$env:FIELDSAKSHI_MODEL='qwen2.5:0.5b'
$env:FIELDSAKSHI_EMBED_MODEL='all-minilm:latest'
$env:FIELDSAKSHI_VISION_MODEL='qwen3-vl:2b'
if($Action -eq 'serve'){
    $env:CUDA_VISIBLE_DEVICES='-1'
    $env:OLLAMA_VULKAN='0'
    $env:USERPROFILE=$env:HOME=$work
    $env:LOCALAPPDATA=$env:APPDATA=$env:XDG_CACHE_HOME
    ollama serve
    exit $LASTEXITCODE
}
$models=(Invoke-RestMethod 'http://127.0.0.1:11449/api/tags' -TimeoutSec 10).models
foreach($name in $env:FIELDSAKSHI_MODEL,$env:FIELDSAKSHI_EMBED_MODEL,$env:FIELDSAKSHI_VISION_MODEL){
    $model=$models | Where-Object name -eq $name
    $manifest=Join-Path $env:OLLAMA_MODELS ('manifests\registry.ollama.ai\library\'+$name.Replace(':','\'))
    if(!$model -or !(Test-Path -LiteralPath $manifest)){
        throw "Missing or mismatched local model $name"
    }
    $info=Invoke-RestMethod 'http://127.0.0.1:11449/api/show' -Method Post -ContentType application/json -Body (@{model=$name}|ConvertTo-Json)
    $layers=(Get-Content -LiteralPath $manifest -Raw | ConvertFrom-Json).layers
    $weight=$layers | Where-Object mediaType -eq 'application/vnd.ollama.image.model' | Select-Object -First 1
    if(!$weight -or $weight.digest -notmatch '^sha256:[0-9a-f]{64}$'){throw "Invalid manifest for $name"}
    $blob=Join-Path $env:OLLAMA_MODELS ('blobs\'+$weight.digest.Replace(':','-'))
    if($info.modelfile.Split("`n").Trim() -notcontains "FROM $blob" -or (Get-Item -LiteralPath $blob).Length -ne $weight.size){
        throw "Wrong model location or size for $name"
    }
    Write-Output "Verified D drive location and size for $name"
}
if($Action -in 'test','show'){
    $local=Join-Path $work 'node_modules\@electric-sql\pglite\dist\index.js'
    if(Test-Path -LiteralPath $local){$env:PGLITE_MODULE=([uri]$local).AbsoluteUri}
    if($Action -eq 'show'){
        node pilot-live.mjs --show
        exit $LASTEXITCODE
    }
    python -S -m unittest discover -s api
    if($LASTEXITCODE){exit $LASTEXITCODE}
    $vite=Join-Path $PSScriptRoot 'node_modules\vite\bin\vite.js'
    if(!(Test-Path -LiteralPath $vite)){
        $vite=Join-Path (Split-Path -Parent $PSScriptRoot) 'node_modules\vite\bin\vite.js'
    }
    node $vite build
    if($LASTEXITCODE){exit $LASTEXITCODE}
    foreach($script in 'test','test:integration'){
        npm.cmd run $script
        if($LASTEXITCODE){exit $LASTEXITCODE}
    }
    node connected-browser.mjs
    exit $LASTEXITCODE
}
if($Action -eq 'start'){
    python -S start_pilot.py
    exit $LASTEXITCODE
}
