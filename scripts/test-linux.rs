//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Cliente independente de libc para a ABI C. O linker resolve a biblioteca dinâmica entregue.
//! O executável de teste não incorpora nenhum módulo de cálculo.
#![no_std]
use core::ffi::{c_int, c_void};
const MAX: usize = 56 * 1024 * 1024;
unsafe extern "C" {
    fn ldb_abi() -> u32;
    fn ldb_documento(n: usize) -> *mut u8;
    fn ldb_entrada(n: usize) -> *mut u8;
    fn ldb_executar() -> usize;
    fn ldb_saida() -> *const u8;
    fn ldb_liberar();
    fn fgets(p: *mut u8, n: c_int, f: *mut c_void) -> *mut u8;
    fn fwrite(p: *const u8, s: usize, n: usize, f: *mut c_void) -> usize;
    fn putchar(c: c_int) -> c_int;
    fn strcspn(p: *const u8, chars: *const u8) -> usize;
    fn ferror(f: *mut c_void) -> c_int;
    static stdin: *mut c_void;
    static stdout: *mut c_void;
}
static mut LINHA: [u8; MAX + 2] = [0; MAX + 2];
#[unsafe(no_mangle)]
pub extern "C" fn main() -> c_int {
    // SAFETY: cliente de processo único, ponteiros válidos só até a próxima chamada da ABI.
    unsafe {
        if ldb_abi() != 1
            || !ldb_entrada(0).is_null()
            || !ldb_entrada(MAX / 7 + 1).is_null()
            || !ldb_documento(MAX + 1).is_null()
        {
            return 1;
        }
        let linha = (&raw mut LINHA).cast::<u8>();
        while !fgets(linha, (MAX + 2) as c_int, stdin).is_null() {
            let n = strcspn(linha, b"\r\n\0".as_ptr());
            let destino = if n > MAX / 7 {
                ldb_documento(n)
            } else {
                ldb_entrada(n)
            };
            if destino.is_null() || n > MAX {
                return 2;
            }
            core::ptr::copy_nonoverlapping(linha, destino, n);
            let tamanho = ldb_executar();
            let resposta = ldb_saida();
            if tamanho == 0 || tamanho > MAX || resposta.is_null() {
                return 3;
            }
            if fwrite(resposta, 1, tamanho, stdout) != tamanho || putchar(10) < 0 {
                return 4;
            }
            ldb_liberar();
            ldb_liberar();
        }
        ferror(stdin) | ferror(stdout)
    }
}
