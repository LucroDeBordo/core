//! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
//! github.com/LucroDeBordo/core · FT-084 · RCF §4.2 e _RCF/distribuicao.md
//! Validação e migração em memória. A escolha de aplicar a prévia pertence ao consumidor.
use super::{Json, LIMITE, financeiro, grade, inteiro, json, numero};
use regex_lite::Regex;
use std::{collections::HashSet, sync::LazyLock};
use tz::UtcDateTime;
type Documento = Result<Json, String>;
const FALHA: &str =
    "Confira versão, jornadas, metas e vínculos do documento. O cálculo atual foi preservado.";
const ERRO_CABECALHO_V1: &str =
    "Confira a origem, as versões, a data de exportação e a competência do arquivo.";
const CAB: &str = "Tipo, versão ou cabeçalho do arquivo de cálculo incompatível.";
const VEICULO: &str = "planejador-veiculo-1";
const GRADE: &str = "planejador-cenarios-1";
const V2: &str = "estudo-cenarios-2";
const V3: &str = "estudo-cenarios-3";
const PERFIS: [&str; 3] = [
    "scenario-optimistic",
    "scenario-balanced",
    "scenario-pessimistic",
];
const HORAS: [&str; 3] = ["schedule-short", "schedule-medium", "schedule-long"];
const METAS: [&str; 2] = ["objective-partial-salary", "objective-full-salary"];
fn eixo(id: &str, hora: bool, legado: bool) -> bool {
    let (base, prefixo): (&[&str], &str) = if hora {
        (&HORAS, "demo-h-")
    } else {
        (&METAS, "demo-g-")
    };
    base.contains(&id) || !legado && (base.len()..12).any(|i| id == format!("{prefixo}{i}"))
}
fn contexto(id: &str, grid: Option<&Json>, legado: bool) -> bool {
    let Ok([p, h, g]) = serde_json::from_str::<[String; 3]>(id) else {
        return false;
    };
    if !PERFIS.contains(&p.as_str()) || json!([p, h, g]).to_string() != id {
        return false;
    }
    match grid {
        Some(v) if !legado => [("hours", h), ("goals", g)].iter().all(|(k, chave)| {
            v[*k]
                .as_array()
                .is_some_and(|a| a.iter().any(|r| r["id"] == *chave))
        }),
        _ => eixo(&h, true, legado) && eixo(&g, false, legado),
    }
}
fn uuid(id: &str) -> bool {
    static PADRAO: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(r"^[\da-fA-F]{8}(?:-[\da-fA-F]{4}){3}-[\da-fA-F]{12}$").unwrap()
    });
    PADRAO.is_match(id)
}
fn salario(valor: &Json) -> bool {
    static SAL: LazyLock<Regex> =
        LazyLock::new(|| Regex::new(r"^[1-9]\d{0,7}(\.\d{1,2})?$").unwrap());
    valor.as_str().is_some_and(|s| SAL.is_match(s))
}
/// O cliente entrega apenas o instante UTC e as linhas da consulta, sem escolher a competência.
pub fn referencia_mensal(a: &Json, interpretar: bool) -> Documento {
    let agora = if interpretar { &a[0] } else { a };
    let data = utc(agora).ok_or("Invalid time value")?;
    let local = data
        .project(tzdb::time_zone::america::SAO_PAULO)
        .map_err(|_| "Invalid time value")?;
    let mes = format!("{}-{:02}", local.year(), local.month());
    if !interpretar {
        return Ok(json!(mes));
    }
    let dia = format!("01/{:02}/{}", local.month(), local.year());
    let mut linhas = a[1]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|r| r["data"] == dia);
    let erro = "Sem referência válida no mês";
    let linha = linhas.next().ok_or(erro)?;
    if linhas.next().is_some() || !salario(&linha["valor"]) {
        return Err(erro.into());
    }
    Ok(json!({"month":mes,"amount":linha["valor"],"checked":agora}))
}
pub(crate) fn competencia(m: &str) -> bool {
    static PADRAO: LazyLock<Regex> =
        LazyLock::new(|| Regex::new(r"^\d{4}-(0[1-9]|1[0-2])$").unwrap());
    PADRAO.is_match(m)
}
pub(crate) fn utc(v: &Json) -> Option<UtcDateTime> {
    let s = v.as_str()?;
    static FORMATO: LazyLock<Regex> =
        LazyLock::new(|| Regex::new(r"^\d{4}-\d\d-\d\dT\d\d:\d\d:[0-5]\d\.\d{3}Z$").unwrap());
    if !FORMATO.is_match(s) {
        return None;
    }
    UtcDateTime::new(
        s[..4].parse().ok()?,
        s[5..7].parse().ok()?,
        s[8..10].parse().ok()?,
        s[11..13].parse().ok()?,
        s[14..16].parse().ok()?,
        s[17..19].parse().ok()?,
        s[20..23].parse::<u32>().ok()? * 1_000_000,
    )
    .ok()
}
fn campos(v: &Json, chaves: &[&str]) -> bool {
    v.as_object()
        .is_some_and(|obj| obj.len() == chaves.len() && chaves.iter().all(|k| obj.contains_key(*k)))
}
fn cabeçalho(h: &Json, versao: u64) -> bool {
    if h["applicationId"] != "jcem.pro-uber"
        || h["schemaVersion"] != versao
        || h["exportVersion"] != versao
        || utc(&h["exportedAt"]).is_none()
        || !h
            .get("competence")
            .is_some_and(|v| v.is_null() || v.as_str().is_some_and(competencia))
    {
        return false;
    }
    let n = if versao == 1 { 5 } else { 7 };
    h.as_object().is_some_and(|o| o.len() == n)
        && (n == 5 || h["kind"] == "calculation" && h["calculationId"].as_str().is_some_and(uuid))
}

fn grade_valida(g: &Json, agora: Option<i64>) -> bool {
    if !g
        .as_object()
        .is_some_and(|o| o.len() == 4 + usize::from(o.contains_key("kmFora")))
    {
        return false;
    }
    if let Some(v) = g.get("kmFora") {
        if v.as_str().is_none_or(|s| s.len() > 128 || s.contains('.'))
            || numero(v, 128).is_none_or(|n| n >= inteiro(100))
        {
            return false;
        }
    }
    for (k, hora) in [("hours", true), ("goals", false)] {
        let Some(linhas) = g[k].as_array().filter(|v| (1..=12).contains(&v.len())) else {
            return false;
        };
        let mut ids = HashSet::new();
        let mut valores = HashSet::new();
        for item in linhas {
            let Some(id) = item["id"].as_str() else {
                return false;
            };
            let Some(v) = item["value"].as_f64() else {
                return false;
            };
            let centavos = (v * 100.0).round();
            let limite = if hora { 24.0 } else { 99999.0 };
            if !campos(item, &["id", "value"])
                || !eixo(id, hora, false)
                || !ids.insert(id)
                || v < 0.01
                || v > limite
                || hora && v == 3.0
                || centavos / 100.0 != v
                || !valores.insert(centavos as u64)
            {
                return false;
            }
        }
    }
    let ciclo = &g["cycle"];
    static DEC: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"^\d{1,8}(,\d{1,2})?$").unwrap());
    if !campos(ciclo, &["km", "minutes"])
        || !(ciclo["km"] == "" && ciclo["minutes"] == ""
            || ["km", "minutes"].iter().all(|k| {
                ciclo[*k].as_str().is_some_and(|s| DEC.is_match(s))
                    && numero(&ciclo[*k], 8).is_some_and(|q| q > inteiro(0))
            }))
    {
        return false;
    }
    let sal = &g["salary"];
    if *sal == grade::padrao()["salary"] {
        return true;
    }
    let Some(data) = utc(&sal["checked"]) else {
        return false;
    };
    let Ok(local) = data.project(tzdb::time_zone::america::SAO_PAULO) else {
        return false;
    };
    let instante = data.unix_time() * 1000 + i64::from(data.nanoseconds() / 1_000_000);
    campos(sal, &["month", "amount", "checked"])
        && agora.is_some_and(|t| instante <= t)
        && salario(&sal["amount"])
        && sal["month"] == format!("{}-{:02}", local.year(), local.month())
}

fn chave(tipo: &str, s: &str) -> bool {
    match tipo {
        "cenario" => PERFIS.contains(&s),
        "cenario_opcional" => s.is_empty() || PERFIS.contains(&s),
        "projecoes" => contexto(s, None, false),
        "contexto" => s.is_empty() || contexto(s, None, false),
        "unidade" => matches!(
            s,
            "km" | "hour" | "trip" | "working-day" | "passage" | "event"
        ),
        "uuid" => uuid(s),
        "competencia" => !s.starts_with("0000") && competencia(s),
        "texto" => s.encode_utf16().count() <= 32768,
        "numero" => s.encode_utf16().count() <= 128,
        "string" => true,
        _ if tipo.starts_with('=') => &tipo[1..] == s,
        _ => tipo.split('|').any(|x| x == s),
    }
}

// O esquema é incorporado ao binário. "?" indica opcional, "#" indica mapa de chaves restritas.
// A ordem de gravação é a do formato histórico, inclusive em objetos aninhados.
static ESQUEMA: LazyLock<Json> = LazyLock::new(|| {
    serde_json::from_str(include_str!("formato.json")).expect("Esquema estático inválido")
});
fn caminho(p: &str, k: &str) -> String {
    if p.is_empty() {
        k.to_string()
    } else {
        format!("{p}.{k}")
    }
}
fn converter(tipo: &str, v: &Json, p: &str) -> Documento {
    let falha = || p.to_owned();
    if tipo == "bruto" {
        return Ok(v.clone());
    }
    if let Some((k, t)) = tipo.strip_prefix('#').and_then(|s| s.split_once(':')) {
        let o = v.as_object().ok_or_else(falha)?;
        if o.keys().any(|x| !chave(k, x)) {
            return Err(falha());
        }
        let mut novo = json!({});
        for (id, val) in o {
            novo[id] = converter(t, val, &caminho(p, id))?
        }
        return Ok(novo);
    }
    match ESQUEMA.get(tipo) {
        Some(Json::Object(schema)) => {
            let o = v.as_object().ok_or_else(falha)?;
            let estrito = matches!(
                tipo,
                "fixa" | "uso" | "projecao" | "fontes" | "reserva" | "rubrica"
            );
            if !estrito && (o.len() != schema.len() || schema.keys().any(|k| !o.contains_key(k))) {
                return Err(falha());
            }
            let mut novo = json!({});
            for (k, regra) in schema {
                let campo = k.trim_end_matches('?');
                if let Some(valor) = v.get(campo) {
                    novo[campo] = converter(regra.as_str().unwrap(), valor, &caminho(p, campo))?
                } else if !k.ends_with('?') {
                    return Err(caminho(p, campo));
                }
            }
            if let Some(k) = o.keys().find(|k| novo.get(*k).is_none()) {
                return Err(caminho(p, k));
            }
            Ok(novo)
        }
        Some(Json::Array(l)) => {
            let a = v.as_array().ok_or_else(falha)?;
            let mut itens = Vec::new();
            for (i, val) in a.iter().enumerate() {
                itens.push(converter(
                    l[0].as_str().unwrap(),
                    val,
                    &caminho(p, &i.to_string()),
                )?)
            }
            Ok(Json::Array(itens))
        }
        Some(Json::String(t)) => converter(t, v, p),
        _ if tipo == "logico" && v.is_boolean()
            || v.as_str()
                .is_some_and(|s| tipo != "logico" && chave(tipo, s)) =>
        {
            Ok(v.clone())
        }
        _ => Err(falha()),
    }
}
fn valores(v: &Json) -> impl Iterator<Item = &Json> {
    v.as_object().into_iter().flat_map(|o| o.values())
}
pub(crate) fn manutencao(m: &Json) -> Documento {
    if m["schemaVersion"] != 1
        || !matches!(
            m["profile"].as_str(),
            Some("optimistic" | "balanced" | "pessimistic")
        )
    {
        return Err("Formato ou versão de rascunho incompatível.".into());
    }
    let mut copia = m.clone();
    copia.as_object_mut().unwrap().shift_remove("schemaVersion");
    let resultado = converter("manutencao", &copia, "")
        .map_err(|_| "Formato ou versão de rascunho incompatível.")?;
    if m.to_string().encode_utf16().count() > 32768 {
        return Err("O rascunho excede o limite de armazenamento da prévia.".into());
    }
    Ok(resultado)
}
fn despesas(d: &Json, versao: u64) -> Result<(), String> {
    let mut ids = HashSet::new();
    for (k, uso) in [
        ("fixedExpensesByScenario", false),
        ("usageExpensesByScenario", true),
    ] {
        for linhas in valores(&d[k]) {
            let mut refs = HashSet::new();
            for item in linhas.as_array().unwrap() {
                let referencia = item.get("referenceId");
                if let Some(cat) = item["category"].as_str() {
                    let minimo = if uso { 15 } else { 13 };
                    if versao < minimo || referencia.is_some() || !refs.insert(cat) {
                        return Err(
                            "Categoria de despesa incompatível ou repetida no cenário.".into()
                        );
                    }
                }
                if uso {
                    let contem =
                        |u: &str| item["unit"] == u || item["valuesByUnit"].get(u).is_some();
                    if versao < 15 && contem("event") {
                        return Err("O lançamento por ocorrência exige a versão 15.".into());
                    }
                    if versao < 13 && (referencia.is_some() || contem("passage")) {
                        return Err("O lançamento por passagem e a referência de pedágio exigem a versão 13.".into());
                    }
                    if referencia.is_some() && item["unit"] != "passage" {
                        return Err(
                            "A tarifa de pedágio referenciada é cobrada por passagem.".into()
                        );
                    }
                }
                if let Some(r) = referencia {
                    if versao < 9 {
                        return Err(
                            "Esta versão não comporta referências de despesas fixas.".into()
                        );
                    }
                    if versao == 9 && r != "sp-licenciamento-2026" {
                        return Err(
                            "A versão 9 admite apenas a referência de licenciamento.".into()
                        );
                    }
                    if !refs.insert(r.as_str().unwrap()) {
                        return Err("Referência de despesa repetida no cenário.".into());
                    }
                }
                if versao < 5 && item.get("percentage").is_some() {
                    return Err("A versão informada não comporta despesas percentuais.".into());
                }
                if !ids.insert(item["id"].as_str().unwrap().to_ascii_lowercase()) {
                    return Err("Identificação de despesa repetida no cálculo.".into());
                }
            }
        }
    }
    Ok(())
}
fn completar(v: &mut Json, k: &str, tipo: &str, erro: &str) -> Result<(), String> {
    for (id, item) in v.as_object_mut().ok_or(erro)? {
        if !chave(
            if tipo == "fluxo" {
                "contexto"
            } else {
                "projecoes"
            },
            id,
        ) || !item.is_object()
            || item.get(k).is_some()
            || tipo == "projecao" && item.as_object().unwrap().len() != 7
        {
            return Err(erro.into());
        }
        item[k] = json!("");
        converter(tipo, item, "").map_err(|_| erro)?;
    }
    Ok(())
}
fn entradas(mut dados: Json, versao: u64) -> Documento {
    if dados.is_object() {
        if versao < 7 {
            if dados.get("projectionsByContext").is_some() {
                return Err(
                    "A versão informada não comporta projeções mensais por contexto.".into(),
                );
            }
            dados["projectionsByContext"] = json!({});
        } else if versao == 7 {
            completar(
                &mut dados["projectionsByContext"],
                "totalDistanceKm",
                "projecao",
                "As premissas mensais são incompatíveis com a versão 7.",
            )?;
        }
        if versao < 16 && dados["offer"].is_object() {
            completar(
                &mut dados["offer"]["flowByContext"],
                "averageDriverPayout",
                "fluxo",
                "Premissas de demanda incompatíveis com a versão informada.",
            )?;
        }
    }
    let mut d = converter("dados", &dados, "").map_err(|p| {
        let campo = if p.is_empty() { p } else { format!(": {p}") };
        format!("Estrutura, campo ou referência incompatível no cálculo{campo}.")
    })?;
    for (minimo, ptr, erro) in [
        (
            15,
            "/extraordinaryByMonth",
            "Despesas extraordinárias detalhadas por competência exigem a versão 15.",
        ),
        (
            14,
            "/excludedGroups",
            "Esta versão do cálculo não comporta a exclusão de grupos por contexto.",
        ),
        (
            12,
            "/sources/maintenance/items",
            "As escolhas individuais de manutenção exigem a versão 12 do cálculo.",
        ),
        (
            11,
            "/sources",
            "A versão informada não comporta vínculos de combustível e manutenção.",
        ),
    ] {
        if versao < minimo && valores(&d["projectionsByContext"]).any(|v| v.pointer(ptr).is_some())
        {
            return Err(erro.into());
        }
    }
    despesas(&d, versao)?;
    let mut m = d["maintenance"].clone();
    m["schemaVersion"] = json!(1);
    d["maintenance"] = manutencao(&m)?;
    validar_retornos(&mut d["offer"]["returnsByContext"], versao < 6, |id| {
        chave("contexto", id)
    })?;
    Ok(d)
}
fn validar_retornos(
    dados: &mut Json,
    legado: bool,
    aceitar: impl Fn(&str) -> bool,
) -> Result<(), String> {
    let retornos = dados
        .as_object_mut()
        .ok_or("Os retornos precisam estar agrupados por contexto.")?;
    for (id, r) in retornos {
        if !aceitar(id) {
            return Err("O arquivo contém um contexto de retorno desconhecido.".into());
        }
        let erro = "Confira os campos, a modalidade e o tamanho dos dados de retorno.";
        if legado {
            if !r.is_object() || r.get("monthlyEquivalentReturns").is_some() {
                return Err(erro.into());
            }
            r["monthlyEquivalentReturns"] = json!("");
        }
        *r = converter("retorno", r, "").map_err(|_| erro)?;
    }
    Ok(())
}
pub fn inspecionar_retornos(a: &Json) -> Json {
    let mut dados = a[0].clone();
    let ids: HashSet<_> = a[1]
        .as_array()
        .into_iter()
        .flatten()
        .filter_map(Json::as_str)
        .collect();
    let legado = a[2].as_i64().unwrap_or(6) < 6;
    match validar_retornos(&mut dados, legado, |id| id.is_empty() || ids.contains(id)) {
        Ok(()) => json!({"status":"ready","drafts":dados}),
        Err(m) => json!({"status":"unavailable","reason":m}),
    }
}

fn vinculos(d: &Json, g: &Json, antigo: bool) -> bool {
    let oferta = &d["offer"];
    let valido = |k: &str| k.is_empty() || contexto(k, Some(g), antigo);
    valido(oferta["contextId"].as_str().unwrap_or(""))
        && [
            &d["projectionsByContext"],
            &oferta["flowByContext"],
            &oferta["returnsByContext"],
            &oferta["territoriesByContext"],
            &oferta["policiesByContext"],
        ]
        .iter()
        .all(|o| o.as_object().is_some_and(|m| m.keys().all(|k| valido(k))))
}
fn carro(c: &Json, mes: &Json, d: &Json) -> bool {
    financeiro::veiculo::configurar(c, mes).as_ref() == Some(c)
        && valores(&d["projectionsByContext"]).all(|p| p["sources"]["ethanol"]["enabled"] != true)
        && valores(&d["fixedExpensesByScenario"]).all(|linhas| {
            linhas.as_array().is_some_and(|a| {
                a.iter()
                    .all(|r| r.get("referenceId").is_none() && r["category"] != "insurance")
            })
        })
}
pub(crate) fn semana(w: &Json, d: &Json) -> bool {
    if !campos(w, &["month", "days", "loss", "basis"])
        || !campos(&w["basis"], &["count", "km", "revenue"])
    {
        return false;
    }
    let Ok(escala) = crate::escalar_semana(w) else {
        return false;
    };
    ["totalDistanceKm", "revenue"].iter().all(|k| {
        let v = &d[*k];
        v.as_str().is_some_and(|s| !s.contains('.'))
            && numero(v, 32).is_some_and(|n| Some(n) == numero(&escala[*k], 40))
    })
}
fn tirar(obj: &mut Json, k: &str) -> Option<Json> {
    obj.as_object_mut()?.shift_remove(k)
}
fn separar(d: &mut Json) -> Documento {
    let mut semanas = json!({});
    let mut ofertas = json!({});
    let mut links = vec![];
    for (id, p) in d["projectionsByContext"].as_object_mut().ok_or(FALHA)? {
        if let Some(w) = tirar(p, "week") {
            if !semana(&w, p) {
                return Err(FALHA.into());
            }
            semanas[id] = w
        }
        if let Some(o) = tirar(p, "pledge") {
            if financeiro::pacto(&o).is_none() {
                return Err(FALHA.into());
            }
            ofertas[id] = o
        }
    }
    for (perfil, linhas) in d["usageExpensesByScenario"].as_object_mut().ok_or(FALHA)? {
        for l in linhas.as_array_mut().ok_or(FALHA)? {
            if let Some(v) = tirar(l, "byDistance") {
                if v != true || l["unit"] != "km" || !l["valuesByUnit"]["km"].is_object() {
                    return Err(FALHA.into());
                }
                links.push(json!([perfil, l["id"]]));
            }
        }
    }
    if links.is_empty() && ofertas == json!({}) && semanas == json!({}) {
        return Ok(Json::Null);
    }
    let mut e = json!({"links":links,"pledges":ofertas});
    if semanas != json!({}) {
        e["weeks"] = semanas
    }
    Ok(e)
}
fn restaurar(d: &mut Json, e: &Json, semanal: bool, mut registrar: impl FnMut(Json)) -> Option<()> {
    if semanal {
        for (id, w) in e["weeks"].as_object().filter(|o| !o.is_empty())? {
            let p = d["projectionsByContext"].get_mut(id)?;
            if !semana(w, p) {
                return None;
            }
            p["week"] = w.clone();
            registrar(json!(["week", id]));
        }
    }
    if e.as_object()?.len() != 2 + usize::from(semanal) || !e["links"].is_array() {
        return None;
    }
    for (id, o) in e["pledges"].as_object()? {
        financeiro::pacto(o)?;
        let projecao = d["projectionsByContext"].get_mut(id)?.as_object_mut()?;
        projecao.insert("pledge".into(), o.clone());
        registrar(json!(["pledge", id]));
    }
    for link in e["links"].as_array()? {
        if link.as_array()?.len() != 2 {
            return None;
        }
        let (chave, id) = (link[0].as_str()?, link[1].as_str()?);
        let (indice, r) = d["usageExpensesByScenario"]
            .get_mut(chave)?
            .as_array_mut()?
            .iter_mut()
            .enumerate()
            .find(|(_, x)| x["id"] == id)?;
        if r["byDistance"] == true || r["unit"] != "km" || !r["valuesByUnit"]["km"].is_object() {
            return None;
        }
        r["byDistance"] = json!(true);
        registrar(json!(["byDistance", chave, indice]));
    }
    Some(())
}
fn escrever(a: &Json, agora: Option<i64>, simples: bool) -> Documento {
    if simples {
        return Ok(json!({"status":"ready","text":documento(a[0].clone(), &a[1])?.to_string()}));
    }
    let mut d = a[0].clone();
    let m = &a[1];
    let grade = tirar(&mut d, "grid").ok_or(FALHA)?;
    let veiculo = tirar(&mut d, "veiculo");
    if veiculo
        .as_ref()
        .is_some_and(|c| !carro(c, &m["competence"], &d))
        || !grade_valida(&grade, agora)
        || !vinculos(&d, &grade, false)
    {
        return Err(FALHA.into());
    }
    let extras = separar(&mut d)?;
    let documento = documento(d, m)?;
    let mut arquivo = json!({});
    let tipo = if let Some(c) = veiculo {
        arquivo["veiculo"] = c;
        VEICULO
    } else if !extras["weeks"].is_null() {
        V3
    } else if !extras.is_null() {
        V2
    } else {
        GRADE
    };
    arquivo["kind"] = json!(tipo);
    if tipo != GRADE {
        arquivo["extras"] = extras
    }
    arquivo["grid"] = grade;
    arquivo["document"] = documento;
    let texto = arquivo.to_string();
    if texto.len() > LIMITE {
        return Err(FALHA.into());
    }
    Ok(json!({"status":"ready","text":texto}))
}
fn documento(d: Json, m: &Json) -> Documento {
    let cab = json!({"applicationId":"jcem.pro-uber","kind":"calculation","schemaVersion":16,"exportVersion":16,"calculationId":m["calculationId"],"exportedAt":m["exportedAt"],"competence":m["competence"]});
    if !campos(m, &["calculationId", "exportedAt", "competence"]) || !cabeçalho(&cab, 16) {
        return Err("Confira a identificação, a data e a competência do cálculo.".into());
    }
    let documento = json!({"header":cab,"data":entradas(d,16)?});
    if documento.to_string().len() > LIMITE {
        return Err("O cálculo excede o limite de 8 MiB em UTF-8.".into());
    }
    Ok(documento)
}
fn ler(a: &Json, agora: Option<i64>, simples: bool) -> Documento {
    let texto = a.as_str().filter(|s| s.len() <= LIMITE).ok_or(if simples {
        "Confira o texto e o limite de 8 MiB do arquivo."
    } else {
        FALHA
    })?;
    let mut original: Json = serde_json::from_str(texto).map_err(|_| {
        if simples {
            "O arquivo contém JSON inválido."
        } else {
            FALHA
        }
    })?;
    let tipo = if simples {
        String::new()
    } else {
        original["kind"].as_str().unwrap_or("").to_string()
    };
    let guiado = tipo == VEICULO;
    let externo = guiado || tipo == V2 || tipo == V3;
    let estudo = externo || tipo == GRADE || tipo == "estudo-cenarios-1";
    let quantidade = if guiado {
        5
    } else if externo {
        4
    } else {
        3
    };
    if estudo
        && (original.as_object().is_none_or(|o| o.len() != quantidade)
            || original["document"]["header"]["schemaVersion"] != 16)
    {
        return Err(FALHA.into());
    }
    if guiado
        && (original.get("extras").is_none()
            || financeiro::veiculo::configurar(
                &original["veiculo"],
                &original["document"]["header"]["competence"],
            )
            .as_ref()
                != Some(&original["veiculo"]))
    {
        return Err(FALHA.into());
    }
    let mut doc = if estudo {
        tirar(&mut original, "document").ok_or(FALHA)?
    } else {
        original.take()
    };
    let h = &doc["header"];
    let versao = h["schemaVersion"].as_u64().ok_or(CAB)?;
    if versao == 1 {
        if !campos(&doc, &["header", "data"]) || !campos(&doc["data"], &["maintenanceDraft"]) {
            return Err(
                "O arquivo precisa de um cabeçalho e da seção de manutenção reconhecida.".into(),
            );
        }
        if !cabeçalho(h, 1) {
            return Err(ERRO_CABECALHO_V1.into());
        }
        let m = manutencao(&doc["data"]["maintenanceDraft"])?;
        return Ok(json!({"status":"maintenance-only","header":h,"maintenance":m}));
    }
    if !campos(&doc, &["header", "data"])
        || !(2..=16).contains(&versao)
        || !cabeçalho(h, versao)
        || versao < 16 && !doc["data"].is_object()
    {
        return Err(CAB.into());
    }
    let mut dados = tirar(&mut doc, "data").ok_or(CAB)?;
    if versao < 4 {
        if dados.get("usageExpensesByScenario").is_some()
            || versao == 2 && dados.get("fixedExpensesByScenario").is_some()
        {
            return Err(CAB.into());
        }
        if versao == 2 {
            dados["fixedExpensesByScenario"] = json!({})
        }
        dados["usageExpensesByScenario"] = json!({})
    }
    let mut d = entradas(dados, versao)?;
    if simples {
        return Ok(json!({"status":"preview","header":doc["header"],"inputs":d}));
    }
    let g = if estudo {
        tirar(&mut original, "grid").ok_or(FALHA)?
    } else {
        grade::padrao()
    };
    if !grade_valida(&g, agora) || !vinculos(&d, &g, !estudo) {
        return Err(FALHA.into());
    }
    let extras = &original["extras"];
    if externo && !(guiado && extras.is_null()) {
        restaurar(
            &mut d,
            extras,
            tipo == V3 || guiado && !extras["weeks"].is_null(),
            |_| {},
        )
        .ok_or(FALHA)?
    }
    if guiado {
        let c = &original["veiculo"];
        if !carro(c, &doc["header"]["competence"], &d) {
            return Err(FALHA.into());
        }
        d["veiculo"] = c.clone();
    }
    d["grid"] = g;
    Ok(json!({"status":"preview","header":doc["header"],"inputs":d,"legacy":!estudo}))
}
pub fn executar(escrita: bool, simples: bool, a: &Json, agora: Option<i64>) -> Json {
    let r = if escrita {
        escrever(a, agora, simples)
    } else {
        ler(a, agora, simples)
    };
    r.unwrap_or_else(|motivo| json!({"status":"unavailable","reason":motivo}))
}

/// A fonte fornece só 16 bytes de entropia. A versão e a variante são definidas no CORE.
pub fn novo(bytes: &Json, documento: bool) -> Documento {
    let invalido = "Entropia inválida.";
    let mut b = [0u8; 16];
    for (i, v) in bytes
        .as_array()
        .filter(|a| a.len() == 16)
        .ok_or(invalido)?
        .iter()
        .enumerate()
    {
        b[i] = v
            .as_u64()
            .and_then(|x| u8::try_from(x).ok())
            .ok_or(invalido)?;
    }
    b[6] = (b[6] & 15) | 64;
    b[8] = (b[8] & 63) | 128;
    let hex = format!("{:032x}", u128::from_be_bytes(b));
    let id = format!(
        "{}-{}-{}-{}-{}",
        &hex[..8],
        &hex[8..12],
        &hex[12..16],
        &hex[16..20],
        &hex[20..]
    );
    Ok(if documento {
        json!({"calculationId":id,"competence":null,"inputs":grade::entradas()})
    } else {
        json!(id)
    })
}

/// Valida o formato de manutenção v1 antes de processar os dados do arquivo.
pub fn cabecalho_legado(a: &Json, criar: bool) -> Json {
    let h = if criar && a.as_array().is_some_and(|itens| itens.len() >= 2) {
        json!({"schemaVersion":1,"applicationId":"jcem.pro-uber","exportVersion":1,"exportedAt":a[0],"competence":a[1]})
    } else if criar {
        Json::Null
    } else {
        a.clone()
    };
    if !cabeçalho(&h, 1) {
        return json!({"status":"unavailable","reason":ERRO_CABECALHO_V1});
    }
    json!({"status":"compatible-header","header":{"schemaVersion":1,"applicationId":"jcem.pro-uber","exportVersion":1,"exportedAt":h["exportedAt"],"competence":h["competence"]}})
}

/// Projeta os vínculos fora do documento sem modificar o argumento.
pub fn separar_vinculos(a: &Json) -> Json {
    let mut copia = a.clone();
    let Ok(extras) = separar(&mut copia) else {
        return Json::Null;
    };
    if extras.is_null() {
        json!({"copy":copia})
    } else {
        json!({"copy":copia,"extras":extras})
    }
}

/// A API histórica altera a prévia na ordem de validação, inclusive antes de certas recusas.
/// O consumidor apenas transfere as alterações indicadas, sem recalcular os vínculos.
pub fn restaurar_vinculos(a: &Json) -> Json {
    let mut previa = a[0].clone();
    let mut alteracoes = Vec::new();
    let resultado = restaurar(&mut previa, &a[1], a[2] == true, |item| {
        alteracoes.push(item)
    })
    .is_some();
    json!({"resultado":resultado,"alteracoes":alteracoes})
}
