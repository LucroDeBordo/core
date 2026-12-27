//! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! API pura e ABI 1 para as mesmas operações em pacote nativo e WebAssembly.
use num_bigint::BigInt;
use num_rational::BigRational as Q;
use serde_json::{Value as Json, json};
use std::cell::RefCell;
mod arquivo;
mod estimativa;
mod financeiro;
mod grade;
pub use estimativa::estimar;

type Resultado = Result<Json, String>;
const LIMITE: usize = 8 * 1024 * 1024;

/// Converte uma contagem pequena sem passar por ponto flutuante.
fn inteiro(n: i64) -> Q {
    Q::from_integer(n.into())
}

/// Aceita números decimais simples. Ausência e separador inválido nunca viram zero.
fn numero(v: &Json, largura: usize) -> Option<Q> {
    let texto = v.as_str()?;
    let (a, b) = match texto.split_once([',', '.']) {
        Some((_, "")) => return None,
        Some(p) => p,
        None => (texto, ""),
    };
    if a.is_empty()
        || a.len() > largura
        || b.len() > 6
        || !a.bytes().chain(b.bytes()).all(|x| x.is_ascii_digit())
    {
        return None;
    }
    Some(Q::new(
        format!("{a}{b}").parse().ok()?,
        BigInt::from(10).pow(b.len() as u32),
    ))
}

/// Arredonda somente a saída não negativa, no mesmo meio para cima da interface TS.
fn br(q: &Q) -> String {
    let n = ((q * inteiro(1_000_000)) + Q::new(1.into(), 2.into())).to_integer();
    let mut s = format!("{n:07}");
    s.insert(s.len() - 6, ',');
    s.trim_end_matches('0').trim_end_matches(',').into()
}

/// Confere quantidade inteira, inclusive JSON representado como 1.0.
fn contar(v: &Json) -> Option<i64> {
    let n = v.as_f64()?;
    (n.fract() == 0.0 && (0.0..=31.0).contains(&n)).then_some(n as i64)
}

/// Calcula o calendário gregoriano em ISO, sem acessar relógio ou fuso do host.
fn escala(v: &Json) -> Result<(i64, i64, i64), String> {
    let erro = "Escolha o mês de trabalho.";
    let mes = v["month"].as_str().ok_or(erro)?;
    if mes.len() != 7
        || !mes.is_ascii()
        || mes.as_bytes()[4] != b'-'
        || !mes[..4]
            .bytes()
            .chain(mes[5..].bytes())
            .all(|b| b.is_ascii_digit())
    {
        return Err(erro.into());
    }
    let ano = mes[..4].parse::<i64>().map_err(|_| erro)?;
    let m = mes[5..].parse::<usize>().map_err(|_| erro)?;
    if ano < 1000 || !(1..=12).contains(&m) {
        return Err(erro.into());
    }
    let bissexto = ano % 4 == 0 && (ano % 100 != 0 || ano % 400 == 0);
    let meses = [
        31,
        if bissexto { 29 } else { 28 },
        31,
        30,
        31,
        30,
        31,
        31,
        30,
        31,
        30,
        31,
    ];
    let a = ano - 1;
    let antes = 365 * a + a / 4 - a / 100 + a / 400 + meses[..m - 1].iter().sum::<i64>();
    let aviso = "Marque pelo menos um dia da semana.";
    let dias = v["days"]
        .as_array()
        .filter(|x| !x.is_empty() && x.len() <= 7)
        .ok_or(aviso)?;
    let (mut ultimo, mut mascara) = (0, 0u32);
    for dia in dias {
        let d = contar(dia)
            .filter(|x| *x > ultimo && *x <= 7)
            .ok_or(aviso)?;
        mascara |= 1 << (d - 1);
        ultimo = d;
    }
    let limite = meses[m - 1];
    let previstos = (0..limite)
        .filter(|i| mascara & (1 << ((antes + i) % 7)) != 0)
        .count() as i64;
    let perda = contar(&v["loss"])
        .filter(|n| *n <= previstos)
        .ok_or_else(|| format!("Informe de 0 a {previstos} folgas extras."))?;
    Ok((previstos, previstos - perda, limite))
}

/// Dias previstos, efetivos e limite do mês, sem arredondamento.
pub fn contar_semana(v: &Json) -> Resultado {
    let (previstos, efetivos, limite) = escala(v)?;
    Ok(json!({"previstos":previstos,"efetivos":efetivos,"limite":limite}))
}

/// Reprojeta sempre os totais originais para evitar deriva entre edições.
pub fn escalar_semana(v: &Json) -> Resultado {
    let (_, dias, _) = escala(v)?;
    if dias == 0 {
        return Err(
            "Nenhum dia de trabalho no mês. Revise as folgas para projetar a produção.".into(),
        );
    }
    let b = &v["basis"];
    let erro = "Confira os dias e os totais de origem.";
    let quantidade = contar(&b["count"]).filter(|n| *n > 0).ok_or(erro)?;
    let projetar = |nome: &str| -> Result<String, &str> {
        if b[nome].as_str().is_some_and(|x| x.contains('.')) {
            return Err(erro);
        }
        Ok(br(
            &(numero(&b[nome], 32).ok_or(erro)? * inteiro(dias) / inteiro(quantidade))
        ))
    };
    Ok(json!({"totalDistanceKm":projetar("km")?,"revenue":projetar("revenue")?}))
}

/// Consolida uma duração ou toda a amostra, sem refazer a soma por destino.
#[derive(Default)]
struct Amostra {
    tempo: Q,
    km: Q,
    repasse: Q,
}
impl Amostra {
    /// Soma medições totais e exposição efetiva em horas.
    fn adicionar(&mut self, tempo: &Q, km: &Q, repasse: &Q) {
        self.tempo += tempo;
        self.km += km;
        self.repasse += repasse;
    }
}

/// Prioriza observações da mesma duração. Sem extrapolação, mantém lacunas explícitas.
pub fn comparar_turnos(v: &Json) -> Resultado {
    let registros = v["registros"]
        .as_array()
        .filter(|x| !x.is_empty())
        .ok_or("Inclua pelo menos uma medição.")?;
    let ler = |v: &Json, nome: &str, positivo: bool| -> Result<Q, String> {
        let n = numero(v, 32)
            .ok_or_else(|| format!("Confira {nome}. Use números sem separador de milhar."))?;
        if positivo && n == inteiro(0) {
            return Err(format!("Informe {nome} acima de zero."));
        }
        Ok(n)
    };
    let dias = ler(&v["dias"], "dias previstos", true)?;
    let limite = v["limite"].as_i64().unwrap_or(31);
    if !dias.is_integer() || dias > inteiro(limite) {
        return Err(format!(
            "Informe dias inteiros até {limite} no mês escolhido."
        ));
    }
    let mut geral = Amostra::default();
    let mut grupos = std::collections::BTreeMap::<Q, Amostra>::new();
    for (i, r) in registros.iter().enumerate() {
        let campo = |k: &str, nome: &str, p| ler(&r[k], &format!("{nome} no grupo {}", i + 1), p);
        let d = r
            .get("dias")
            .map(|_| campo("dias", "dias", true))
            .transpose()?;
        let horas = campo("horas", "horas conectadas", true)?;
        if d.as_ref()
            .is_some_and(|n| !n.is_integer() || horas > inteiro(24))
        {
            return Err(format!(
                "Use dias inteiros e até 24 h por dia no grupo {}.",
                i + 1
            ));
        }
        let km = campo("km", "km", false)?;
        let repasse = campo("repasse", "repasse", false)?;
        let tempo = &horas * d.clone().unwrap_or_else(|| inteiro(1));
        geral.adicionar(&tempo, &km, &repasse);
        if d.is_some() {
            grupos
                .entry(horas)
                .or_default()
                .adicionar(&tempo, &km, &repasse)
        }
    }
    let aviso = "Revise a jornada de destino.";
    let mut saida = Vec::new();
    // Restringir a expansão do JSON antes de alocar os resultados do lote.
    let destinos = v["duracoes"].as_array().ok_or(aviso)?;
    if destinos.len() > 4096 {
        return Err("Divida o lote em até 4096 jornadas.".into());
    }
    for h in destinos {
        let f = h
            .as_f64()
            .filter(|n| *n > 0.0 && *n <= 24.0 && *n != 3.0)
            .ok_or(aviso)?;
        let duracao = numero(&Json::String(f.to_string()), 32).ok_or(aviso)?;
        let (a, metodo) = match grupos.get(&duracao) {
            Some(a) => (a, "Mesma duração"),
            None if v["extrapolar"] == true => (&geral, "Ritmo constante"),
            None => {
                saida.push(Json::Null);
                continue;
            }
        };
        let fator = &duracao * &dias / &a.tempo;
        let memoria = format!(
            "{} · {} km e R$ {} em {} h · fator = {} dias × {} h/d ÷ {} h",
            metodo,
            br(&a.km),
            br(&a.repasse),
            br(&a.tempo),
            br(&dias),
            br(&duracao),
            br(&a.tempo)
        );
        saida.push(json!({"metodo":metodo,"memoria":memoria,"revenue":br(&(&a.repasse*&fator)),
            "totalDistanceKm":br(&(&a.km*&fator)),"kmHora":br(&(&a.km/&a.tempo)),"repasseHora":br(&(&a.repasse/&a.tempo))}));
    }
    Ok(Json::Array(saida))
}

// Um buffer por thread. Não aceitar ponteiros externos nem conservar fatias entre chamadas.
thread_local! {static BUFFER: RefCell<Vec<u8>>=const{RefCell::new(Vec::new())};}

/// Versão do protocolo de memória, independente da versão do arquivo do planejador.
#[unsafe(no_mangle)]
pub extern "C" fn ldb_abi() -> u32 {
    1
}

/// Reserva entrada UTF-8 inicializada. Ponteiro válido até a próxima mutação na mesma thread.
#[unsafe(no_mangle)]
pub extern "C" fn ldb_entrada(n: usize) -> *mut u8 {
    reservar(n, LIMITE)
}

/// Canal adicional para a representação escapada do documento. O limite do arquivo não muda.
#[unsafe(no_mangle)]
pub extern "C" fn ldb_documento(n: usize) -> *mut u8 {
    reservar(n, 7 * LIMITE)
}

fn reservar(n: usize, limite: usize) -> *mut u8 {
    BUFFER.with_borrow_mut(|buf| {
        buf.clear();
        if n == 0 || n > limite || buf.try_reserve(n).is_err() {
            return std::ptr::null_mut();
        }
        buf.resize(n, 0);
        buf.as_mut_ptr()
    })
}

/// Executa uma operação pura e devolve o tamanho do envelope de saída ou zero em falha de transporte.
#[unsafe(no_mangle)]
pub extern "C" fn ldb_executar() -> usize {
    BUFFER.with_borrow_mut(|buf| {
        let mut max_saida = LIMITE;
        let resposta = match serde_json::from_slice::<Json>(buf) {
            Ok(v)
                if buf.len() > LIMITE
                    && !matches!(
                        v["operacao"].as_str(),
                        Some(
                            "readCalculationFile"
                                | "writeCalculationFile"
                                | "calculation_file.readCalculationFile"
                                | "calculation_file.writeCalculationFile"
                        )
                    ) =>
            {
                Err("Entrada superior a 8 MiB.".into())
            }
            Ok(v) => match v["operacao"].as_str() {
                Some("maxCalculationFileBytes") => Ok(json!(LIMITE)),
                Some("catalogo") => grade::catalogo(v.get("grade")),
                Some("createCalculationInputs") => Ok(grade::entradas()),
                Some(op @ ("inspectPlannerFileHeader" | "createPlannerFileHeader")) => Ok(
                    arquivo::cabecalho_legado(&v["entrada"], op == "createPlannerFileHeader"),
                ),
                Some("separar") => Ok(arquivo::separar_vinculos(&v["entrada"])),
                Some("restaurar") => Ok(arquivo::restaurar_vinculos(&v["entrada"])),
                Some("catalogosGrade") => grade::tabelas(&v["entrada"]),
                Some(op @ ("newPlannerId" | "newCalculationDocument")) => {
                    arquivo::novo(&v["entrada"], op == "newCalculationDocument")
                }
                Some(
                    op @ ("readCalculationFile"
                    | "writeCalculationFile"
                    | "calculation_file.readCalculationFile"
                    | "calculation_file.writeCalculationFile"),
                ) => {
                    max_saida = 7 * LIMITE;
                    Ok(arquivo::executar(
                        op.ends_with("writeCalculationFile"),
                        op.starts_with("calculation_file."),
                        &v["entrada"],
                        v["agora"].as_i64(),
                    ))
                }
                Some("currentMonth" | "interpretarMinimo") => {
                    arquivo::referencia_mensal(&v["entrada"], v["operacao"] == "interpretarMinimo")
                }
                Some("inspectReturnDrafts") => Ok(arquivo::inspecionar_retornos(&v["entrada"])),
                Some("defaults") => Ok(grade::padrao()),
                Some("diagnostico") => grade::diagnostico(&v["entrada"]),
                Some("referenciasMensais") => grade::referencias(&v["entrada"], v.get("grade")),
                Some("incluirVeiculo") => financeiro::projecao::incluir_veiculo(&v["entrada"]),
                Some("projetar") => financeiro::projecao::projetar(&v["entrada"], v.get("grade")),
                Some("projectMonth") => grade::referencias(&v["entrada"][0], v.get("grade"))
                    .and_then(|r| financeiro::executar("projectMonth", &v["entrada"], &r)),
                Some("previewOfferFlow") => Ok(financeiro::fluxos::ofertas(&v["entrada"])),
                Some("previewScheduledFlow" | "resolveScheduleForContext") => {
                    financeiro::fluxos::jornada(
                        &v["entrada"],
                        v.get("grade"),
                        v["operacao"] == "previewScheduledFlow",
                    )
                }
                Some("estimar") => estimar(&v["entrada"]),
                Some("contarSemana") => contar_semana(&v["entrada"]),
                Some("escalarSemana") => escalar_semana(&v["entrada"]),
                Some("compararTurnos") => comparar_turnos(&v["entrada"]),
                Some(nome) => financeiro::executar(nome, &v["entrada"], &Json::Null),
                _ => Err("Operação desconhecida.".into()),
            },
            Err(_) => Err("JSON inválido.".into()),
        };
        let envelope = match resposta {
            Ok(dados) => json!({"dados":dados}),
            Err(erro) => json!({"erro":erro}),
        };
        buf.clear();
        if serde_json::to_writer(&mut *buf, &envelope).is_err() || buf.len() > max_saida {
            buf.clear()
        }
        buf.len()
    })
}

/// Empresta a saída da última execução. Copiar antes de liberar ou iniciar nova entrada.
#[unsafe(no_mangle)]
pub extern "C" fn ldb_saida() -> *const u8 {
    BUFFER.with_borrow(|buf| buf.as_ptr())
}

/// Descarta o espaço retido pela thread. Repetir a operação é seguro.
#[unsafe(no_mangle)]
pub extern "C" fn ldb_liberar() {
    BUFFER.with_borrow_mut(|buf| *buf = Vec::new())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn gregoriano_e_escala() {
        let v = json!({"month":"2000-02","days":[1,2,3,4,5,6,7],"loss":1,"basis":{"count":3,"km":"1","revenue":"0,25"}});
        assert_eq!(contar_semana(&v).unwrap()["previstos"], 29);
        assert_eq!(escalar_semana(&v).unwrap()["totalDistanceKm"], "9,333333");
        assert!(contar_semana(&json!({"month":"2026-13"})).is_err());
    }
    #[test]
    fn duracoes_e_lacunas() {
        let v = json!({"dias":"20","registros":[{"dias":"2","horas":"6","km":"120","repasse":"240"}],"duracoes":[6,8],"extrapolar":false});
        let r = comparar_turnos(&v).unwrap();
        assert_eq!(r[0]["revenue"], "2400");
        assert_eq!(r[1], Json::Null);
        assert!(ldb_entrada(LIMITE + 1).is_null());
        assert!(ldb_documento(7 * LIMITE + 1).is_null());
        assert_eq!(br(&Q::new(1.into(), 2_000_000.into())), "0,000001");
    }
}
