# MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
# Prova adicional após npm run build:core -- --matrix em Windows x64 com MSVC e Ubuntu x64 em WSL.
# Requer ferramentas Visual Studio, SDK Windows 10, Python 3, binutils e glibc. Não instala SDKs.
$ErrorActionPreference = 'Stop'
if ((Resolve-Path .).Path -ne (Split-Path $PSScriptRoot)) { throw 'Execute na raiz de core.' }
$env:CARGO_TARGET_DIR = Join-Path $PWD '.cache\core-rust'
$saida = Join-Path $PWD '.cache\core-native'
$vswhere = Join-Path ${env:ProgramFiles(x86)} 'Microsoft Visual Studio\Installer\vswhere.exe'
$vs = & $vswhere -latest -products '*' -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
$msvc = Get-ChildItem (Join-Path $vs 'VC\Tools\MSVC') -Directory | Sort-Object Name -Descending | Select-Object -First 1
$kits = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10'
$sdk = Get-ChildItem "$kits\Lib" -Directory | Where-Object { Test-Path "$($_.FullName)\um\x64\kernel32.lib" } | Sort-Object Name -Descending | Select-Object -First 1
$headers = Join-Path "$kits\Include" $sdk.Name
$env:INCLUDE = "$msvc\include;$headers\ucrt;$headers\shared;$headers\um"
$arquivos = @()
foreach ($arch in 'x86','x64') {
    $alvo = if ($arch -eq 'x86') { 'i686-pc-windows-msvc' } else { 'x86_64-pc-windows-msvc' }
    & cargo rustc --locked --release --manifest-path src/core/rust/Cargo.toml --lib --crate-type cdylib --target $alvo
    if ($LASTEXITCODE) { throw "Compilação Rust falhou para $alvo." }
    $dir = Join-Path $env:CARGO_TARGET_DIR "$alvo\release"
    $bin = Join-Path $msvc.FullName "bin\Hostx64\$arch"
    $env:LIB = "$msvc\lib\$arch;$sdk\ucrt\$arch;$sdk\um\$arch"
    & "$bin\cl.exe" /nologo /utf-8 /W4 /WX /O2 "/Fo$dir\test-abi.obj" "/Fe$dir\test-abi.exe" scripts/test-abi.c "$dir\lucrodebordo_core.dll.lib"
    if ($LASTEXITCODE) { throw "Cliente C falhou para $arch." }
    $arquivos += [pscustomobject]@{nome="lucrodebordo-core-$arch-windows.dll"; target=$alvo; origem="$dir\lucrodebordo_core.dll"}
}
& node scripts/test-core.mjs --msvc
if ($LASTEXITCODE) { throw 'Paridade MSVC falhou.' }
# O linker da distribuição usa explicitamente a biblioteca de TLS do sistema testado.
& wsl.exe -d Ubuntu --exec bash -c 'ld -shared --gc-sections --no-undefined -z relro -z now -soname lucrodebordo-core-x64-linux.so -o .cache/core-native/lucrodebordo-core-x64-linux.so -u ldb_abi -u ldb_documento -u ldb_entrada -u ldb_executar -u ldb_saida -u ldb_liberar --version-script=<(echo "{global: ldb_*; local: *;};") .cache/core-native/lucrodebordo-core-x64-linux.a -L/usr/lib/x86_64-linux-gnu -l:libgcc_s.so.1 -l:libc.so.6 -l:libm.so.6 -l:ld-linux-x86-64.so.2'
if ($LASTEXITCODE) { throw 'Linkedição no Ubuntu falhou.' }
& node scripts/test-core.mjs --wsl
if ($LASTEXITCODE) { throw 'Paridade Ubuntu falhou.' }
$arquivos += [pscustomobject]@{nome='lucrodebordo-core-x64-linux.so'; target='x86_64-unknown-linux-gnu'; origem="$saida\lucrodebordo-core-x64-linux.so"}
$lista = foreach ($arquivo in $arquivos) {
    $pasta = Join-Path $saida $arquivo.target
    [void][IO.Directory]::CreateDirectory($pasta)
    $destino = Join-Path $pasta $arquivo.nome
    Copy-Item -LiteralPath $arquivo.origem -Destination $destino
    $hash = (Get-FileHash -LiteralPath $destino).Hash
    if ($hash -ne (Get-FileHash -LiteralPath $arquivo.origem).Hash) { throw 'Cópia divergente.' }
    [pscustomobject]@{nome=$arquivo.nome; target=$arquivo.target; bytes=(Get-Item -LiteralPath $destino).Length; sha256=$hash.ToLowerInvariant(); abi=1}
}
$lista | ConvertTo-Json | Set-Content -Encoding utf8NoBOM -LiteralPath "$saida\executados.json"
$lista | Format-Table nome,target,bytes
