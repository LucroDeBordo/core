//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Custos e simulações com frações da mesma base usada nas projeções.
use super::*;
#[path = "criterios.rs"]
pub(super) mod criterios;

fn dividir(a: Q, b: Q) -> Calculo {
    if b == inteiro(0) {
        return Err(
            json!({"status":"unavailable","code":"division-by-zero","reason":"Divisão por zero: racional direito igual a zero."}),
        );
    }
    Ok(a / b)
}
fn entrada(v: &Json, rotulo: &str, positivo: bool) -> Calculo {
    let erro = |m: &str| {
        if rotulo.is_empty() {
            falha(m)
        } else {
            falha(&format!("{rotulo} — {m}"))
        }
    };
    let invalido = || {
        let mut e = erro("Estado de entrada numérica inválido ou contraditório.");
        if rotulo.is_empty() {
            e["code"] = json!("invalid-input-state")
        }
        e
    };
    let s = match v["status"].as_str() {
        Some("provided") => v["value"]
            .as_str()
            .ok_or_else(|| erro("Formato numérico inválido."))?,
        Some("assumed-zero" | "confirmed-zero") if v["value"] == "0" => "0",
        Some("absent" | "not-provided" | "not-applicable" | "invalid")
            if v.get("value").is_none() =>
        {
            let motivo = v["reason"]
                .as_str()
                .filter(|s| !s.trim().is_empty())
                .ok_or_else(invalido)?;
            let mut e = erro(motivo);
            if rotulo.is_empty() {
                e["code"] = json!("unresolved-input");
                e["inputStatus"] = v["status"].clone()
            }
            return Err(e);
        }
        _ => return Err(invalido()),
    };
    if aparar(s).is_empty() {
        return Err(erro("Valor obrigatório."));
    }
    if s.starts_with('-') {
        return Err(erro("Valor não pode ser negativo."));
    }
    let n = decimal(s, '.').ok_or_else(|| erro("Formato numérico inválido."))?;
    if positivo && n == inteiro(0) {
        return Err(erro("Valor abaixo do mínimo permitido."));
    }
    Ok(n)
}
/// Mantém a prioridade dos erros de cada indicador, sem anular os indicadores independentes.
fn cartao(c: &Json) -> Json {
    let total = |x: &str, y: &str, u: &str| -> Calculo {
        let n = entrada(&c[x], &format!("Coleta ({u})"), false)?
            + entrada(&c[y], &format!("Viagem ({u})"), false)?;
        if n == inteiro(0) {
            Err(falha(&format!(
                "O total de coleta e viagem ({u}) precisa ser positivo."
            )))
        } else {
            Ok(n)
        }
    };
    let km = total("pickupKm", "tripKm", "km");
    let min = total("pickupMinutes", "tripMinutes", "min");
    let repasse = entrada(&c["driverPayout"], "Repasse anunciado ao motorista", true);
    let custo = entrada(
        &c["rotaProCostPerKm"],
        "Custo por quilômetro do veículo no aplicativo de destino",
        false,
    );
    let lucro = repasse.clone().and_then(|r| Ok(r - custo? * km.clone()?));
    let por_km = repasse.clone().and_then(|r| Ok(r / km.clone()?));
    let por_h = repasse
        .clone()
        .and_then(|r| Ok(r / min.clone()? * inteiro(60)));
    let margem = lucro.clone().and_then(|n| Ok(n / repasse? * inteiro(100)));
    json!({"kind":"offer-simulation","distanceKm":estado(km),"durationMinutes":estado(min),
 "payoutPerKm":estado(por_km),"payoutPerHour":estado(por_h),"profit":estado(lucro),"profitPercent":estado(margem)})
}
/// O custo adicional desconta apenas a parte já contabilizada, após piso e teto.
fn retorno(c: &Json, rascunho: bool) -> Json {
    let p = if rascunho { c } else { &c["policy"] };
    let ler = |v: &Json, nome: &str| {
        if rascunho {
            valor(v, nome)
        } else {
            entrada(v, nome, false)
        }
    };
    let informado = |k: &str| {
        if rascunho {
            p[k].as_str().is_some_and(|s| !s.trim().is_empty())
        } else {
            p.get(k).is_some()
        }
    };
    let distancia = ler(&c["distanceKm"], "Distância do retorno (km)");
    let mut minutos = ler(&c["durationMinutes"], "Tempo do retorno (min)");
    if minutos == Ok(inteiro(0)) && distancia != Ok(inteiro(0)) {
        minutos = Err(falha(
            "Para um retorno de zero minutos, confirme distância zero.",
        ))
    }
    let mut origem = None;
    let custo = (|| -> Calculo {
        let limite = |k: &str, n: &str| informado(k).then(|| ler(&p[k], n)).transpose();
        let piso = limite("minimumCost", "Piso do retorno")?;
        let teto = limite("maximumCost", "Teto do retorno")?;
        if matches!((&piso,&teto),(Some(a),Some(b)) if a>b) {
            return Err(falha("O piso do retorno ultrapassa o teto."));
        }
        let tempo = if rascunho {
            c["basis"] == "time"
        } else {
            informado("timeRatePerHour")
        };
        let quantidade = if tempo {
            minutos.clone()? / inteiro(60)
        } else {
            distancia.clone()?
        };
        let mut custo = inteiro(0);
        if quantidade != inteiro(0) {
            let taxa = if tempo {
                ler(&p["timeRatePerHour"], "Custo do tempo de retorno (R$/h)")
            } else {
                ler(&c["variableCostPerKm"], "Custo variável do retorno (R$/km)")
            };
            custo = quantidade * taxa?;
            if let Some(v) = piso {
                if custo < v {
                    origem = Some(&p["minimumCost"]);
                    custo = v;
                }
            }
            if let Some(v) = teto {
                if custo > v {
                    origem = Some(&p["maximumCost"]);
                    custo = v;
                }
            }
        } else if !tempo {
            origem = Some(&c["distanceKm"]);
        }
        if let Some(v) = limite(
            "alreadyCountedCost",
            "Valor já contabilizado para este retorno",
        )? {
            origem = None;
            custo = (custo - v).max(inteiro(0))
        }
        Ok(custo)
    })();
    let preservar = |v: Calculo, fonte: Option<&Json>| {
        let mut m = estado(v);
        if m["status"] == "ready" {
            if let Some(f) = fonte {
                m["inputStatus"] = if rascunho {
                    json!("provided")
                } else {
                    f["status"].clone()
                }
            }
        }
        m
    };
    json!({"distance":preservar(distancia,Some(&c["distanceKm"])),"minutes":preservar(minutos,Some(&c["durationMinutes"])),"additionalCost":preservar(custo,origem)})
}
/// Primeiro valida todas as quantidades. O contrato dá prioridade a esses erros.
fn uso(linhas: &Json, contexto: &Json) -> Calculo {
    let itens = linhas
        .as_array()
        .filter(|a| !a.is_empty())
        .ok_or_else(|| falha("Nenhuma despesa variável cadastrada."))?;
    let mut registros = Vec::new();
    let mut taxas = std::collections::HashMap::new();
    for item in itens {
        let nome = item["name"]
            .as_str()
            .map(str::trim)
            .filter(|n| !n.is_empty())
            .unwrap_or("Despesa variável");
        let unidade = item["unit"].as_str().unwrap_or("");
        let valores = &item["valuesByUnit"][unidade];
        let qtd = if item["enabled"] == true {
            Some(valor(
                &valores["quantity"],
                &format!("Quantidade de {nome}"),
            )?)
        } else {
            None
        };
        if qtd.is_some() {
            *taxas
                .entry(item["id"].as_str().unwrap_or(""))
                .or_insert(0_usize) += 1;
        }
        registros.push((item, nome, unidade, valores, qtd));
    }
    if contexto.as_str().is_none_or(|s| s.trim().is_empty()) {
        return Err(falha(
            "Informe o contexto e o período de apuração das despesas variáveis.",
        ));
    }
    let mut ids = std::collections::HashSet::new();
    let mut total = inteiro(0);
    for (item, nome, unidade, valores, qtd) in registros {
        let id = item["id"].as_str().unwrap_or("").trim();
        if id.is_empty() {
            return Err(falha("Há uma despesa variável sem identificação."));
        }
        if !ids.insert(id) {
            return Err(falha(&format!("Despesa variável repetida: {id}.")));
        }
        if !item["enabled"].is_boolean() {
            return Err(falha(&format!(
                "{nome} — Custo inválido: identidade e estado de ativação são obrigatórios."
            )));
        }
        if let Some(n) = qtd {
            if !matches!(
                unidade,
                "km" | "hour" | "trip" | "working-day" | "passage" | "event"
            ) {
                return Err(falha(&format!(
                    "{nome} — Confira a unidade de uso da taxa e da quantidade informadas."
                )));
            }
            let taxa = if taxas.get(item["id"].as_str().unwrap_or("")) == Some(&1) {
                valor(&valores["rate"], nome)
            } else {
                Err(Json::Null)
            }
            .map_err(|_| {
                falha(&format!(
                    "{nome} — Taxa do custo indisponível; consulte o parâmetro original."
                ))
            })?;
            total += n * taxa;
        }
    }
    Ok(total)
}
fn zero_informado() -> Json {
    json!({"status":"ready","value":fr(&inteiro(0)),"inputStatus":"provided"})
}
fn mensal(adicional: &Json, contagem: &Json) -> Json {
    match valor(contagem, "Quantidade mensal de retornos equivalentes") {
        Ok(n) if n == inteiro(0) => zero_informado(),
        Ok(n) => estado(metrica(adicional).map(|c| c * n)),
        Err(e) => e,
    }
}
fn fixos(linhas: &Json, calendario: &Json) -> Calculo {
    if calendario != "calendar-budget" {
        return Err(falha("Calendário orçamentário indisponível."));
    }
    subtotal(
        linhas,
        &json!("month"),
        &json!({"kind":"budget","daysPerMonth":fr(&inteiro(30)),"monthsPerYear":fr(&inteiro(12))}),
    )
}
fn subtotal(linhas: &Json, alvo: &Json, cal: &Json) -> Calculo {
    let mut ids = std::collections::HashSet::new();
    let itens = linhas
        .as_array()
        .filter(|a| !a.is_empty())
        .ok_or_else(|| falha("Nenhuma despesa fixa cadastrada."))?;
    let mut total = inteiro(0);
    for item in itens {
        let id = item["id"].as_str().unwrap_or("").trim();
        if id.is_empty() {
            return Err(falha("Há uma despesa fixa sem identificação."));
        }
        if !ids.insert(id) {
            return Err(falha("Há duas despesas fixas com a mesma identificação."));
        }
        if item["enabled"] != true {
            continue;
        }
        let nome = item["name"]
            .as_str()
            .map(str::trim)
            .filter(|s| !s.is_empty())
            .unwrap_or("Despesa fixa");
        let p = &item["percentage"];
        let v = if p["enabled"] == true {
            if p["baseName"].as_str().unwrap_or("").trim().is_empty() {
                return Err(falha(&format!(
                    "{nome} — Informe sobre qual base o percentual incide."
                )));
            }
            valor(&p["baseAmount"], &format!("{nome} — Valor da base"))?
                * valor(&p["rate"], &format!("{nome} — Percentual por período"))?
                / inteiro(100)
        } else {
            valor(&item["amount"], nome)?
        };
        total += converter(v, &item["period"], alvo, cal, nome)?;
    }
    Ok(total)
}
/// Cada conversão exige somente as premissas entre os dois períodos.
fn converter(mut v: Q, de: &Json, para: &Json, cal: &Json, nome: &str) -> Calculo {
    let erro = |m: &str| falha(&format!("{nome} — {m}"));
    if cal["kind"] != "budget" {
        return Err(erro(
            "A conversão exige calendário orçamentário; competências reais precisam de regra própria.",
        ));
    }
    let periodo = |p: &Json| match p.as_str() {
        Some("day") => Ok(0),
        Some("week") => Ok(1),
        Some("month") => Ok(2),
        Some("year") => Ok(3),
        _ => Err(erro(
            "Período não reconhecido: use dia de calendário, semana, mês ou ano.",
        )),
    };
    let (a, b) = (periodo(de)?, periodo(para)?);
    let fator = |k: &str| -> Calculo {
        if cal[k].is_null() {
            return Err(erro(&format!(
                "Premissa necessária da convenção orçamentária não informada: {k}."
            )));
        }
        let n = racional(&cal[k]).map_err(|_| erro(LIMITE))?;
        if n <= inteiro(0) {
            return Err(erro(&format!(
                "A premissa necessária da convenção orçamentária deve ser positiva: {k}."
            )));
        }
        Ok(n)
    };
    if a == b {
        return Ok(v);
    }
    if a == 3 {
        v /= fator("monthsPerYear")?;
    }
    if a >= 2 && b < 2 {
        v /= fator("daysPerMonth")?;
    }
    if b >= 2 && a < 2 {
        v *= fator("daysPerMonth")?;
    }
    if b == 3 {
        v *= fator("monthsPerYear")?;
    }
    if a == 1 {
        v /= inteiro(7);
    }
    if b == 1 {
        v *= inteiro(7);
    }
    Ok(v)
}

fn situacao(a: &Json) -> Resultado {
    let base = crate::grade::estaticos()?;
    let refs = &base["components_fixed_expense_references"];
    let chave = &a[0];
    let referencia = match chave.as_str() {
        Some("licensing") => Some(&refs["licensingReference"]),
        Some("ipva") => Some(&refs["ipvaReference"]),
        _ => None,
    };
    let contrato = base["components_contract_expenses"]["contractExpenses"]
        .as_array()
        .and_then(|itens| itens.iter().find(|c| &c["category"] == chave));
    if referencia.is_none() && contrato.is_none() {
        return Ok(Json::Null);
    }
    let Some(linha) = a[1].as_array().and_then(|itens| {
        itens.iter().find(|item| match referencia {
            Some(r) => item["referenceId"] == r["id"],
            None => &item["category"] == chave,
        })
    }) else {
        return Ok(contrato
            .map(|c| c["hint"].clone())
            .unwrap_or_else(|| json!("Referência ainda não adotada neste cenário.")));
    };
    if linha["archived"] == true {
        return Ok(json!(
            "Lançamento excluído do orçamento. Pode ser restaurado."
        ));
    }
    if linha["enabled"] != true {
        return Ok(json!("Lançamento desativado neste cenário."));
    }
    let mut texto = match fixos(&json!([linha]), &a[2]) {
        Ok(v) => format!("Valor mensal cadastrado · R$ {}", moeda(&v)),
        Err(e) => e["reason"].as_str().unwrap_or(LIMITE).to_owned(),
    };
    if let Some(ano) = referencia.and_then(|r| r["year"].as_str()) {
        if !a[3].as_str().is_some_and(|s| s.starts_with(ano)) {
            texto.push_str(&format!(" · Confira o exercício da referência de {ano}."))
        }
    }
    Ok(json!(texto))
}
fn veiculo(c: &Json, k: &str) -> Calculo {
    valor(&c[k], "Valor")
}
fn reserva(c: &Json) -> Calculo {
    if c["reserva"] != "sim" {
        return Ok(inteiro(0));
    }
    let atual = veiculo(c, "fipe")?;
    let taxa = if c["origemDep"] == "historico" {
        let anterior = veiculo(c, "fipeAnterior")?;
        if anterior < atual {
            inteiro(0)
        } else {
            dividir(&anterior - &atual, anterior)?
        }
    } else {
        veiculo(c, "depreciacao")? / inteiro(100)
    };
    Ok(atual * taxa / inteiro(12))
}
pub(super) fn tarifa(c: &Json) -> Option<Q> {
    let positivo = |k: &str| {
        let s = c[k].as_str()?;
        if s.is_empty() || s.len() > 128 || s.split_once(',').is_some_and(|(_, b)| b.len() > 6) {
            return None;
        }
        decimal(s, ',').filter(|n| n > &inteiro(0))
    };
    let tipo = c["tipo"].as_str().filter(|s| !s.is_empty())?;
    let eletrico = || Some(positivo("tarifaKwh")? / positivo("autonomia")?);
    let taxa = if tipo == "eletrico" {
        eletrico()?
    } else {
        c["fonte"].as_str().filter(|s| !s.is_empty())?;
        let combustivel = positivo("preco")? / positivo("rendimento")?;
        if tipo == "plugin" {
            let parte = positivo("parcela")? / inteiro(100);
            if parte >= inteiro(1) {
                return None;
            }
            combustivel * (inteiro(1) - &parte) + eletrico()? * parte
        } else {
            combustivel
        }
    };
    Some(taxa)
}
fn energia(c: &Json, km: &Json) -> Option<String> {
    let taxa = tarifa(c)?;
    let mes = &taxa * valor(km, "Valor").ok()?;
    Some(format!(
        "R$ {}/km · R$ {} no mês",
        moeda(&taxa),
        moeda(&mes)
    ))
}
fn essencial(a: &Json) -> Calculo {
    let c = &a[0];
    let id = a[1].as_str().unwrap_or("");
    let periodo = &c[format!("{id}Periodo")];
    if periodo == "na" {
        return Ok(inteiro(0));
    }
    if periodo == "year" || periodo == "month" {
        return fixos(
            &json!([{"id":id,"name":id,"period":periodo,"amount":c[id],"enabled":true}]),
            &a[3],
        );
    }
    let km = valor(&a[2], "Valor")?;
    let v = veiculo(c, id)?;
    Ok(km
        * if c[format!("{id}Base")] == "ciclo" {
            dividir(v, veiculo(c, &format!("{id}Km"))?)?
        } else {
            v
        })
}
pub(super) fn avaliar(nome: &str, a: &Json) -> Resultado {
    let dado = match nome {
        "calculateOfferCard" => cartao(&a[0]),
        "calculateGreenMargin" => estado(
            entrada(&a[1], "Custo por km do veículo", false).and_then(|c| {
                let r = entrada(&a[0], "Limite bom de ganho por km", true)?;
                Ok((inteiro(1) - c / r) * inteiro(100))
            }),
        ),
        "calculateReturnLeg" => retorno(&a[0], false),
        "calculateOfferReturn" | "previewOfferReturn" => {
            let t = retorno(&a[1], nome == "previewOfferReturn");
            let soma =
                |k: &str, l: &str| estado(metrica(&a[0][k]).and_then(|n| Ok(n + metrica(&t[l])?)));
            json!({"totalDistanceKm":soma("distanceKm","distance"),"totalMinutes":soma("durationMinutes","minutes"),"additionalCost":t["additionalCost"]})
        }
        "monthlyReturnExpense" => mensal(&a[0], &a[1]),
        "monthlyDraftReturnExpense" => mensal(
            &retorno(&a[0], true)["additionalCost"],
            &a[0]["monthlyEquivalentReturns"],
        ),
        "monthlyUsageExpenseSubtotal" => estado(uso(&a[0], &a[1])),
        "monthlyFixedExpenseSubtotal" => estado(fixos(&a[0], &a[1])),
        "reservaMensal" if a["reserva"] != "sim" => zero_informado(),
        "reservaMensal" => estado(reserva(a)),
        "previaEnergia" => json!(energia(&a[0], &a[1])),
        "custoEssencial" if a[0][format!("{}Periodo", a[1].as_str().unwrap_or(""))] == "na" => {
            zero_informado()
        }
        "custoEssencial" => estado(essencial(a)),
        "fixedExpenseSubtotal" => estado(subtotal(&a[0], &a[1], &a[2])),
        "fixedReferenceStatus" => return situacao(a),
        _ => return criterios::avaliar(nome, a),
    };
    Ok(dado)
}
