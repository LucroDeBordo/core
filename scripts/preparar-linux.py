# MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
"""Prepare a raiz GNU/Linux no cache local com os hashes do índice APT do Ubuntu."""
import hashlib
from pathlib import Path
import subprocess
import urllib.request

repo = Path(__file__).resolve().parents[1]
cache = repo / '.cache' / 'linux-cross'
if Path.cwd() != repo or cache.resolve() != cache:
    raise ValueError('Execute na raiz do CORE, sem redirecionar o cache.')
cache.mkdir(parents=True, exist_ok=True)
destino = cache / 'sysroot'
if destino.resolve() != destino:
    raise ValueError('Destino indireto.')
pacotes = ['qemu-user-static'] + [
    f'{pacote}-{arq}-cross'
    for pacote in ['libc6', 'libgcc-s1', 'libc6-dev']
    for arq in ['armhf', 'arm64', 'i386']
]
for pacote in pacotes:
    linha = subprocess.check_output(
        ['apt-get', '--print-uris', 'download', pacote], cwd=cache, text=True
    )
    uri, _, tamanho, soma = linha.split()
    uri = uri.strip("'").replace('http://', 'https://', 1)
    if not uri.startswith('https://archive.ubuntu.com/ubuntu/') or not soma.startswith('SHA512:'):
        raise ValueError(f'Origem ou digest incompatível para {pacote}.')
    arquivo = cache / (pacote + '.deb')
    if arquivo.resolve() != arquivo:
        raise ValueError('Pacote indireto.')
    if arquivo.exists():
        dados = arquivo.read_bytes()
    else:
        with urllib.request.urlopen(uri, timeout=90) as resposta:
            dados = resposta.read(int(tamanho) + 1)
    if len(dados) != int(tamanho) or hashlib.sha512(dados).hexdigest() != soma[7:]:
        raise ValueError(f'Pacote inválido ou índice alterado. Confira {arquivo}.')
    if not arquivo.exists():
        with arquivo.open('xb') as saida:
            saida.write(dados)
    subprocess.run(['dpkg-deb', '-x', str(arquivo), str(destino)], check=True)
    print(pacote, soma)
