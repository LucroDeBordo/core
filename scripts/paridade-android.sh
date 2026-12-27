#!/usr/bin/env bash
# MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
# Emulador efêmero do runner. Somente prova e biblioteca cifrada, sem APK ou chave privada.
set -euo pipefail
test "$GITHUB_ACTIONS" = true
test "$GITHUB_REPOSITORY" = LucroDeBordo/core
test "$GITHUB_REF" = refs/heads/dev
test "$(git rev-parse HEAD)" = "$GITHUB_SHA"
echo "$SUITE  .cache/corpus.json" | sha256sum --check --strict
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/build-tools/35.0.0:$PATH"
bin="$ANDROID_HOME/ndk/27.3.13750724/toolchains/llvm/prebuilt/linux-x86_64/bin"
test -x "$bin/clang"
work="$PWD/.cache/android"
mkdir "$work"
export CARGO_TARGET_DIR="$work/rust"
export ANDROID_AVD_HOME="$work/avds"
mkdir "$ANDROID_AVD_HOME" "$work/classes"
rustc -vV
"$bin/clang" --version
jar="$ANDROID_HOME/platforms/android-35/android.jar"
javac --release 8 -classpath "$jar" -d "$work/classes" scripts/android/Prova.java
d8 --min-api 26 --lib "$jar" --output "$work" "$work/classes/pro/jcem/paridade/Prova.class"
# Certificado descartável para instalar apenas o cliente de testes no dispositivo efêmero.
keytool -genkeypair -keystore "$work/debug.p12" -storepass android -keypass android -alias debug -keyalg RSA -validity 2 -dname CN=Teste
node scripts/casos-android.mjs entrada
abis=(x86_64 x86 arm64-v8a armeabi-v7a)
alvos=(x86_64-linux-android i686-linux-android aarch64-linux-android armv7-linux-androideabi)
rustup target add "${alvos[@]}"
for i in "${!abis[@]}"; do
  abi=${abis[i]}
  alvo=${alvos[i]}
  cc="$bin/${alvo/armv7-/armv7a-}26-clang"
  var="CARGO_TARGET_${alvo^^}_LINKER"
  export "${var//-/_}=$cc"
  cargo rustc --locked --release --manifest-path src/core/rust/Cargo.toml --lib --crate-type cdylib --target "$alvo"
  dir="$work/$abi/lib/$abi"
  mkdir -p "$dir"
  cp "$CARGO_TARGET_DIR/$alvo/release/liblucrodebordo_core.so" "$dir/"
  "$cc" -fPIC -shared -O2 -Wall -Werror scripts/test-abi.c -L"$dir" -llucrodebordo_core -Wl,-z,defs -o "$dir/libprova.so"
  "$bin/llvm-readelf" -d "$dir/libprova.so" | grep 'NEEDED.*liblucrodebordo_core.so'
  sha256sum "$dir/liblucrodebordo_core.so"
  aapt package -f -M scripts/android/AndroidManifest.xml -I "$jar" -F "$work/$abi/app.apk"
  cp "$work/classes.dex" "$work/$abi"
  (cd "$work/$abi" && zip -q app.apk classes.dex lib/"$abi"/*.so && zipalign -f 4 app.apk alinhado.apk &&
    apksigner sign --ks "$work/debug.p12" --ks-pass pass:android alinhado.apk)
done
imagem='system-images;android-30;google_apis;x86_64'
sdkmanager "$imagem" emulator
echo no | avdmanager create avd --name teste --package "$imagem" --device pixel_2
test -c /dev/kvm
if ! test -w /dev/kvm; then sudo setfacl -m "u:$(id -un):rw" /dev/kvm; fi
export ANDROID_SERIAL=emulator-5554
emulator -avd teste -port 5554 -no-window -no-audio -no-snapshot -no-boot-anim -gpu swiftshader_indirect -accel on > "$work/emulador.log" 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
timeout 150 adb wait-for-device || { tail -40 "$work/emulador.log"; exit 1; }
timeout 240 bash -c 'until [[ $(adb shell getprop sys.boot_completed | tr -d "\r") = 1 ]]; do sleep 5; done'
adb shell getprop ro.build.fingerprint
adb shell getprop ro.product.cpu.abilist
pkg=pro.jcem.paridade
provar(){
  local abi="$1"
  echo "Testando $abi"
  adb install --abi "$abi" "$work/$abi/alinhado.apk"
  adb shell -T run-as "$pkg" tee casos < .cache/entrada.ndjson > /dev/null
  timeout 240 adb shell am instrument -w "$pkg/.Prova" | tee "$work/$abi/instrumentacao"
  grep -q 'INSTRUMENTATION_CODE: -1' "$work/$abi/instrumentacao"
  adb exec-out run-as "$pkg" cat saida > "$work/$abi/saida"
  node scripts/casos-android.mjs "$abi"
}
falhas=0
for abi in "${abis[@]}"; do
  set +e
  (set -e; provar "$abi")
  resultado=$?
  set -e
  if ((resultado==0)); then echo "ABI conferida: $abi"; else falhas=1; fi
  adb uninstall "$pkg" || true
done
exit "$falhas"
