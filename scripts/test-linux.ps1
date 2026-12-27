# MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
# Executar após build:core -- --matrix. O Ubuntu no WSL fornece a libc e o QEMU no cache.
$ErrorActionPreference = 'Stop'
if ((Resolve-Path .).Path -ne (Split-Path $PSScriptRoot)) { throw 'Execute na raiz de core.' }
$hostRust = ((rustc -vV | Select-String '^host: ').Line -split ' ')[1]
$lld = Join-Path (rustc --print sysroot) "lib/rustlib/$hostRust/bin/rust-lld.exe"
$raiz = '.cache/linux-cross'
$saida = '.cache/core-native'
$matriz = Get-Content -Raw "$saida/matrix.json" | ConvertFrom-Json
if (!$matriz.matriz) { throw 'Matriz incompleta.' }
$mapa = "$raiz/abi.map"
Set-Content -Encoding ascii -LiteralPath $mapa -Value '{global: ldb_*; local: *;};'
$lista = foreach ($config in @(
    'arm32 armv7-unknown-linux-gnueabihf arm-linux-gnueabihf ld-linux-armhf.so.3',
    'arm64 aarch64-unknown-linux-gnu aarch64-linux-gnu ld-linux-aarch64.so.1',
    'x86 i686-unknown-linux-gnu i686-linux-gnu ld-linux.so.2'
)) {
    $arq,$alvo,$tripla,$loader = $config.Split(' ')
    $lib = "$raiz/sysroot/usr/$tripla/lib"
    $dir = "$saida/$alvo"
    [void][IO.Directory]::CreateDirectory((Join-Path $PWD $dir))
    $base = "lucrodebordo-core-$arq-linux"
    $estatica = "$saida/$base.a"
    $entrada = $matriz.entradas | Where-Object { $_.target -eq $alvo -and $_.nome -eq "$base.a" }
    if (!$entrada -or (Get-FileHash $estatica).Hash -ne $entrada.sha256) {throw "Arquivo não verificado em $alvo"}
    $deps = @("$lib/libgcc_s.so.1","$lib/libm.so.6","$lib/libc.so.6","$lib/$loader")
    & $lld -flavor gnu -shared -z defs --gc-sections --version-script=$mapa -soname "$base.so" -o "$dir/$base.so" --whole-archive $estatica --no-whole-archive @deps
    if ($LASTEXITCODE) {throw "Biblioteca inválida em $alvo"}
    & rustc --edition 2024 --target $alvo --crate-type lib --emit obj -O -C panic=abort scripts/test-linux.rs -o "$raiz/$arq.o"
    if ($LASTEXITCODE) {throw "Falha ao compilar cliente em $alvo"}
    & $lld -flavor gnu --dynamic-linker "/lib/$loader" -o "$dir/test-abi" "$lib/crt1.o" "$raiz/$arq.o" "$dir/$base.so" @deps
    if ($LASTEXITCODE) {throw "Falha ao ligar o cliente em $alvo"}
    $hash = (Get-FileHash "$dir/$base.so").Hash.ToLowerInvariant()
    [pscustomobject]@{nome="$base.so";target=$alvo;ambiente='QEMU user, WSL Ubuntu';origem=$entrada.sha256;bytes=(Get-Item "$dir/$base.so").Length;sha256=$hash;abi=1}
}
& node scripts/test-core.mjs --linux-cross
if ($LASTEXITCODE) { throw 'Paridade GNU/Linux emulada falhou.' }
foreach ($item in $lista) {
    if ((Get-FileHash "$saida/$($item.target)/$($item.nome)").Hash -ne $item.sha256) {throw 'Biblioteca alterada durante a execução.'}
}
$lista | ConvertTo-Json | Set-Content -Encoding utf8NoBOM -LiteralPath "$saida/emulados.json"
$lista | Format-Table nome,target,bytes
