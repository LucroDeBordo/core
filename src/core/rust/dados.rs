//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! ABI por dados. As operações não recebem funções nem dependem do hospedeiro.
use super::*;
use crate::arquivo;

fn regras(a: &Json) -> Resultado {
    let v = &a[1];
    let n = veiculo::decimal_local(v);
    let valor = match a[0].as_str().unwrap_or_default() {
        "catalogo" => {
            return Ok(serde_json::from_str(include_str!("regras-carro.json"))
                .map_err(|_| "Catálogo inválido.")?);
        }
        "positivo" => json!(veiculo::positivo(v).is_some()),
        "parcial" => json!(veiculo::positivo(v).is_some_and(|x| x < inteiro(100))),
        "kmForaValido" => json!(n.is_some_and(|x| x < inteiro(100))),
        "taxaAnual" => json!(n.is_some_and(|x| x <= inteiro(100))),
        "custosSP.calcular" => json!(
            veiculo::positivo(v)
                .map(|x| moeda(&(x / inteiro(25))).replace('.', ""))
                .unwrap_or_default()
        ),
        "referenciaKm" => match veiculo::referencia(v.as_str().unwrap_or_default(), &a[2]) {
            Some(s) => json!(s),
            None => return Ok(json!({"presente":false})),
        },
        "aplicaveis" => {
            let mut pares = vec![json!(["pneus", "Pneus"])];
            if v != "eletrico" {
                pares.push(json!(["oleo", "Óleo do motor e filtro de óleo"]))
            }
            pares.push(json!(["manutencao", "Serviço de manutenção"]));
            json!(pares)
        }
        "prestacao" => json!(v.as_array().ok_or("Despesas inválidas.")?.iter().any(
            |l| l["enabled"] == true
                && l["archived"] != true
                && (l["category"] == "financing"
                    || aparar(l["name"].as_str().unwrap_or("")).to_lowercase() == "financiamento")
        )),
        _ => return Err("Regra de veículo desconhecida.".into()),
    };
    Ok(json!({"presente":true,"valor":valor}))
}

/// Acesso a propriedades preservando a diferença entre null e posição omitida.
pub(super) fn propriedade(v: Option<&Json>, campo: &str) -> Result<(), String> {
    let tipo = match v {
        None => "undefined",
        Some(Json::Null) => "null",
        _ => return Ok(()),
    };
    Err(format!(
        "Cannot read properties of {tipo} (reading '{campo}')"
    ))
}
fn politica(a: &Json) -> Resultado {
    let chave = match a.get(0) {
        None => "undefined",
        Some(v) => v.as_str().unwrap_or("null"),
    };
    propriedade(a.get(1), chave)?;
    let id = a[0].as_str().ok_or("Contexto inválido.")?;
    let mut lista = a[1].as_object().ok_or("Políticas inválidas.")?.clone();
    let anterior=lista.get(id).filter(|p|!p.is_null()).cloned().unwrap_or_else(||{
 let faixa=json!({"badBelow":"","goodFrom":""});
 json!({"bounds":{"payoutPerKm":faixa,"payoutPerHour":faixa},"ratingBounds":faixa,"profitFloor":"",
 "caps":{"pickupKm":"","pickupMinutes":"","tripKm":"","tripMinutes":""},"disabledCaps":{"pickupKm":false,"pickupMinutes":false,"tripKm":false,"tripMinutes":false}})
 });
    if let Some(troca) = a.get(2) {
        lista.insert(id.to_string(), troca.clone());
    }
    Ok(json!({"policy":anterior,"policies":lista}))
}
fn subtotal(a: &Json) -> Resultado {
    let com_lote = a.get(0) != Some(&Json::Null);
    let mut mapa = serde_json::Map::new();
    if com_lote && a.get(0).is_some() {
        for par in a[0].as_array().ok_or("Lote inválido.")? {
            mapa.insert(
                par[0].as_str().ok_or("Chave inválida.")?.into(),
                par[1].clone(),
            );
        }
    }
    if a.get(1).is_none() {
        let mut lote = if com_lote {
            json!(mapa.into_iter().collect::<Vec<_>>())
        } else {
            Json::Null
        };
        if let Some(lista) = lote.as_array_mut() {
            lista.push(json!([null, null]))
        }
        return Ok(json!({"usado":true,"lote":lote}));
    }
    let chave = a[1].as_str().ok_or("Chave inválida.")?;
    let usado = !mapa.contains_key(chave);
    let valor = mapa.entry(chave).or_insert_with(|| a[2].clone()).clone();
    let lote = if !com_lote {
        Json::Null
    } else {
        json!(mapa.into_iter().collect::<Vec<_>>())
    };
    let mut resposta = json!({"usado":usado,"lote":lote});
    if !usado || a.get(2).is_some() {
        resposta["valor"] = valor
    }
    Ok(resposta)
}
pub(super) fn chamar(nome: &str, a: &Json) -> Resultado {
    match nome {
        "regrasCarro" if a[0].is_null() => Err("api[x] is not a function".into()),
        "fileDateFields" if a[0].is_null() => {
            Err("Cannot read properties of undefined (reading '~run')".into())
        }
        "planningArithmetic" if a[1].is_null() => Err("api(...)[y] is not a function".into()),
        "regrasCarro" => regras(a),
        "fileDateFields" => Ok(json!(match a[0].as_str() {
            Some("competence") => a
                .get(1)
                .is_some_and(|v| v.is_null() || v.as_str().is_some_and(arquivo::competencia)),
            Some("exportedAt") => arquivo::utc(&a[1]).is_some(),
            _ => return Err("Campo de data desconhecido.".into()),
        })),
        "offerPolicyFor" => politica(a),
        "subtotal" => subtotal(a),
        "aplicarPacto" => {
            propriedade(a.get(0), "value")?;
            Ok(aplicar(a).unwrap_or_else(|e| e))
        }
        "planningArithmetic" => match a[1].as_str() {
            Some("read") => {
                let p = json!({"input":a[2],"constraints":a[3]});
                let resultado = orcamento(&a[0])
                    .map_err(|e| falha(&e))
                    .and_then(|(tam, dig)| simulacao::criterios::metas::numerico(&p, tam, dig));
                Ok(match resultado {
                    Ok(v) => json!({"status":"ready","inputStatus":a[2]["status"],"value":fr(&v)}),
                    Err(e) => falha(&format!(
                        "{} — {}",
                        a[4].as_str().unwrap_or(""),
                        e["reason"].as_str().unwrap_or(LIMITE)
                    )),
                })
            }
            Some("arithmetic") => {
                Ok(
                    taxas::operar(&a[0], a[2].as_str().unwrap_or(""), &a[3], &a[4])
                        .unwrap_or_else(|e| e),
                )
            }
            _ => Err("Operação desconhecida.".into()),
        },
        _ => gestao::executar(nome, a),
    }
}
fn aplicar(a: &Json) -> Result<Json, Json> {
    let mut base = a[0].clone();
    let v = base
        .get_mut("value")
        .filter(|v| v.is_object())
        .ok_or_else(|| falha("Base inválida."))?;
    let zero = fr(&inteiro(0));
    if a[1].is_null() {
        for k in ["pledge", "pledgeFixed", "pledgeRate"] {
            v[k] = zero.clone()
        }
        return Ok(base);
    }
    pacto(&a[1])
        .ok_or_else(|| falha("Informe uma oferta positiva em reais ou até 100% do repasse."))?;
    let texto = a[1]["value"].as_str().unwrap_or_default();
    let casas = texto.split_once(',').map_or(0, |(_, d)| d.len());
    let n = texto
        .replace(',', "")
        .parse::<BigInt>()
        .map_err(|_| falha(LIMITE))?;
    let entrada =
        json!({"numerator":n.to_string(),"denominator":10i64.pow(casas as u32).to_string()});
    let pronto = |q: &Json| json!({"status":"ready","value":q});
    let op = |k: &str, x: &Json, y: &Json| taxas::operar(&a[3], k, x, y);
    let rev = &a[2];
    let (fixo, taxa, valor) = if a[1]["mode"] == "percent" {
        let taxa = op("divide", &pronto(&entrada), &pronto(&fr(&inteiro(100))))?;
        let valor = op("multiply", rev, &taxa)?;
        (zero, taxa, valor)
    } else {
        (entrada.clone(), pronto(&zero), pronto(&entrada))
    };
    let total = op("add", &pronto(&v["plannedTotalCost"]), &valor)?;
    let net = op("subtract", rev, &total)?;
    let fator = op("subtract", &pronto(&v["remainingRevenueFactor"]), &taxa)?;
    if rev["value"]["numerator"] != "0" {
        v["margin"] = op("divide", &net, rev).unwrap_or_else(|e| e)
    }
    for (k, x) in [
        ("pledge", valor),
        ("pledgeRate", taxa),
        ("plannedTotalCost", total),
        ("netProfit", net),
        ("remainingRevenueFactor", fator),
    ] {
        v[k] = x["value"].clone()
    }
    v["pledgeFixed"] = fixo;
    Ok(base)
}
