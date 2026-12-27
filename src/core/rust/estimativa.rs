//! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! FT-084 · cálculo decimal de estimativas por base de observação.
use super::{Json, Q, Resultado, br, inteiro, numero};
use serde_json::json;
use std::collections::BTreeMap;

/// Divisão ausente preserva a distinção entre indicador indisponível e valor zero.
fn dividir(a: Option<&Q>, b: Option<&Q>) -> Option<Q> {
    let d = b?;
    if d == &inteiro(0) {
        return None;
    }
    Some(a? / d)
}

/// Os campos da base, da distância e do repasse determinam a ordem de validação.
pub fn estimar(entrada: &Json) -> Resultado {
    let base = entrada["base"].as_str().unwrap_or("");
    let distancia = entrada["distancia"].as_str().unwrap_or("");
    let receita = entrada["receita"].as_str().unwrap_or("");
    let unitario = base == "lote" && distancia == "media" && matches!(receita, "media" | "tarifa");
    let km_campos: &[&str] = match distancia {
        "total" => &["km"],
        "odometro" => &["inicio", "fim"],
        "media" => &["viagens", "kmViagem"],
        "ritmo" => &["horas", "kmHora"],
        "litros" => &["volume", "rendimento"],
        "gasto" => &["valor", "preco", "rendimento"],
        _ => return Err("Distância inválida.".into()),
    };
    let rep_campos: &[&str] = match receita {
        "total" => &["repasse"],
        "media" => &["viagens", "porViagem"],
        "ritmo" => &["horas", "porHora"],
        "tarifa" => &["porKm"],
        _ => return Err("Repasse inválido.".into()),
    };
    let escala: &[&str] = match base {
        "lote" => &["viagens", "previstas"],
        "dia" => &["dias"],
        "periodo" => &["observados", "dias"],
        "mes" => &[],
        _ => return Err("Período inválido.".into()),
    };
    let mut obrigatorios = Vec::new();
    for &k in km_campos.iter().chain(rep_campos).chain(escala) {
        if !(obrigatorios.contains(&k) || unitario && k == "viagens") {
            obrigatorios.push(k)
        }
    }
    let opcionais: Vec<_> = ["viagens", "horas"]
        .into_iter()
        .filter(|k| !unitario && !obrigatorios.contains(k))
        .collect();
    let mut faltam = Vec::new();
    let mut erros = BTreeMap::new();
    let mut n = BTreeMap::new();
    for &k in obrigatorios.iter().chain(&opcionais) {
        let s = entrada["valores"][k].as_str().unwrap_or("").trim();
        if s.is_empty() {
            if obrigatorios.contains(&k) {
                faltam.push(k)
            }
            continue;
        }
        let Some(v) = numero(&json!(s), 12) else {
            erros.insert(
                k,
                "Use até 12 dígitos e 6 casas decimais, sem separador de milhar.",
            );
            continue;
        };
        if matches!(
            k,
            "observados" | "dias" | "previstas" | "preco" | "rendimento" | "horas" | "viagens"
        ) && v == inteiro(0)
        {
            erros.insert(k, "Informe um valor maior que zero.");
        } else if (matches!(k, "observados" | "dias" | "previstas")
            || k == "viagens" && base != "dia" && entrada["hipotese"] != true)
            && !v.is_integer()
        {
            erros.insert(k, "Informe uma quantidade inteira.");
        } else if k == "dias" && v > inteiro(31) {
            erros.insert(k, "O mês tem no máximo 31 dias.");
        } else {
            n.insert(k, v);
        }
    }
    if unitario {
        n.insert("viagens", inteiro(1));
    }
    if n.get("inicio")
        .zip(n.get("fim"))
        .is_some_and(|(a, b)| b < a)
    {
        erros.insert(
            "fim",
            "A leitura final precisa ser igual ou superior à inicial.",
        );
        n.remove("fim");
    }
    let limite = match base {
        "dia" => Some(inteiro(1)),
        "mes" => Some(inteiro(31)),
        _ => n.get("observados").cloned(),
    };
    if limite
        .zip(n.get("horas"))
        .is_some_and(|(d, h)| *h > d * inteiro(24))
    {
        erros.insert("horas", "As horas excedem a duração da base.");
        n.remove("horas");
    }

    // A mesma razão exata alimenta o mês e os indicadores sem arredondar subtotais.
    let produto = |a: Option<&Q>, b: Option<&Q>| Some(a? * b?);
    let litros = if distancia == "gasto" {
        dividir(n.get("valor"), n.get("preco"))
    } else {
        n.get("volume").cloned()
    };
    let km = match distancia {
        "total" => n.get("km").cloned(),
        "odometro" => n
            .get("fim")
            .zip(n.get("inicio"))
            .map(|(fim, inicio)| fim - inicio),
        "media" => produto(n.get("viagens"), n.get("kmViagem")),
        "ritmo" => produto(n.get("horas"), n.get("kmHora")),
        _ => produto(litros.as_ref(), n.get("rendimento")),
    };
    let repasse = match receita {
        "total" => n.get("repasse").cloned(),
        "media" => produto(n.get("viagens"), n.get("porViagem")),
        "ritmo" => produto(n.get("horas"), n.get("porHora")),
        _ => produto(km.as_ref(), n.get("porKm")),
    };
    let mensal = |v: Option<&Q>| match base {
        "lote" => dividir(produto(v, n.get("previstas")).as_ref(), n.get("viagens")),
        "mes" => v.cloned(),
        "dia" => produto(v, n.get("dias")),
        _ => dividir(produto(v, n.get("dias")).as_ref(), n.get("observados")),
    };
    let horas = mensal(n.get("horas"));
    if base == "lote" && horas.as_ref().is_some_and(|v| *v > inteiro(744)) {
        erros.insert("previstas", "O volume excede as horas disponíveis no mês.");
    }
    let km_mes = mensal(km.as_ref());
    let repasse_mes = mensal(repasse.as_ref());
    let pronto = erros.is_empty() && faltam.is_empty() && km_mes.is_some() && repasse_mes.is_some();
    let mut r = json!({"obrigatorios":obrigatorios,"opcionais":opcionais,"faltam":faltam,"erros":erros,"unitario":unitario,"pronto":pronto});
    for (chave, valor) in [
        ("kmDia", dividir(km.as_ref(), n.get("observados"))),
        ("repasseDia", dividir(repasse.as_ref(), n.get("observados"))),
        ("viagensDia", dividir(n.get("viagens"), n.get("observados"))),
        ("porKm", dividir(repasse.as_ref(), km.as_ref())),
        ("porViagem", dividir(repasse.as_ref(), n.get("viagens"))),
        ("kmViagem", dividir(km.as_ref(), n.get("viagens"))),
        ("porHora", dividir(repasse.as_ref(), n.get("horas"))),
        ("kmHora", dividir(km.as_ref(), n.get("horas"))),
        ("viagensMes", mensal(n.get("viagens"))),
        ("horasMes", horas),
        ("litros", litros),
        ("km", km),
        ("kmMes", km_mes),
        ("repasse", repasse),
        ("repasseMes", repasse_mes),
    ] {
        if let Some(v) = valor {
            r[chave] = json!(br(&v))
        }
    }
    Ok(r)
}
