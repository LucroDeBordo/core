# MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
"""Verifica o contrato C da biblioteca local pelo mesmo corpus enviado ao WASM."""
import ctypes as c
import json
from pathlib import Path
import sys

raiz = Path(__file__).resolve().parents[1] / ".cache"
arquivo = Path(sys.argv[1]).resolve(strict=True)
if not arquivo.is_relative_to(raiz.resolve()) or arquivo.suffix not in (".so", ".dll", ".dylib"):
    raise ValueError("A biblioteca de teste deve pertencer ao cache local.")
lib = c.CDLL(str(arquivo))
lib.ldb_entrada.argtypes = [c.c_size_t]
lib.ldb_entrada.restype = c.c_void_p
lib.ldb_documento.argtypes = [c.c_size_t]
lib.ldb_documento.restype = c.c_void_p
lib.ldb_saida.restype = c.c_void_p
lib.ldb_executar.restype = c.c_size_t
lib.ldb_liberar.restype = None
if lib.ldb_abi() != 1 or lib.ldb_entrada(8 * 1024 * 1024 + 1):
    raise ValueError("ABI ou limite inválido.")
def equivalente(a, b):
    """Compara também presença de campos e distingue booleanos de números."""
    if type(a) is not type(b):
        return type(a) in (int, float) and type(b) in (int, float) and a == b
    if isinstance(a, dict):
        return a.keys() == b.keys() and all(equivalente(a[k], b[k]) for k in a)
    if isinstance(a, list):
        return len(a) == len(b) and all(equivalente(x, y) for x, y in zip(a, b))
    return a == b


vetores = json.loads(sys.stdin.buffer.read())
for vetor in vetores:
    esperado = vetor.pop("esperado")
    entrada = json.dumps(vetor, ensure_ascii=False).encode()
    reservar = lib.ldb_documento if len(entrada) > 8 * 1024 * 1024 else lib.ldb_entrada
    endereco = reservar(len(entrada))
    if not endereco:
        raise MemoryError("Reserva recusada.")
    try:
        c.memmove(endereco, entrada, len(entrada))
        tamanho = lib.ldb_executar()
        if not 0 < tamanho <= 56 * 1024 * 1024:
            raise ValueError("Tamanho de saída inválido.")
        saida = json.loads(c.string_at(lib.ldb_saida(), tamanho))
        if not equivalente(saida, esperado):
            raise ValueError((vetor, esperado, saida))
        if '--saida' in sys.argv:
            sys.stdout.buffer.write(c.string_at(lib.ldb_saida(), tamanho) + b'\n')
    finally:
        lib.ldb_liberar()
if '--saida' not in sys.argv:
    print(len(vetores), "comparações JS/nativo validadas.")
