//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Critérios independentes das ofertas e comparação literal dos escopos.
use super::*;

#[path = "metas.rs"]
pub(crate) mod metas;

fn escopo(a: &Json) -> Json {
    let (s, c) = if a.is_array() {
        (&a[0], &a[1])
    } else {
        (a, &Json::Null)
    };
    let recusar = |code: &str, field: &str, reason: &str| json!({"status":"unavailable","code":code,"field":field,"reason":reason,"precedence":"not-evaluated"});
    let invalido = || {
        recusar(
            "invalid-scope",
            "scope",
            "Escopo inválido; confira a estrutura e o identificador declarado.",
        )
    };
    let status = |status: &str, id: &Json| json!({"status":status,"scope":s,"targetId":id,"precedence":"not-evaluated"});
    let n = s.as_object().map_or(0, |obj| obj.len());
    let campo = match s["kind"].as_str() {
        Some("global") if n == 1 => return status("scope-matched", &Json::Null),
        Some("scenario") if n == 2 => "scenarioId",
        Some("vehicle") if n == 2 => "vehicleId",
        _ => return invalido(),
    };
    let valido = |v: &Json| v.as_str().is_some_and(|t| !aparar(t).is_empty());
    if !valido(&s[campo]) {
        return invalido();
    }
    if c[campo].is_null() {
        return recusar(
            "missing-context-id",
            campo,
            "Informe o identificador do contexto correspondente ao escopo.",
        );
    }
    if !valido(&c[campo]) {
        return recusar(
            "invalid-context-id",
            campo,
            "O identificador do contexto deve ser textual e não vazio.",
        );
    }
    status(
        if s[campo] == c[campo] {
            "scope-matched"
        } else {
            "outside-scope"
        },
        &c[campo],
    )
}

fn faixa(m: Calculo, b: &Json, nota: bool) -> Json {
    let resultado = || -> Result<Json, Json> {
        let n = m?;
        let limite = |k: &str, nome: &str| -> Calculo {
            let q = entrada(&b[k], nome, false)?;
            if nota && q < inteiro(24) / inteiro(5) {
                return Err(falha(&format!(
                    "{nome} — Valor abaixo do mínimo permitido."
                )));
            }
            if nota && q > inteiro(5) {
                return Err(falha(&format!("{nome} — Valor acima do máximo permitido.")));
            }
            Ok(q)
        };
        let baixo = limite("badBelow", "Ruim abaixo de")?;
        let alto = limite("goodFrom", "Bom a partir de")?;
        if baixo >= alto {
            return Err(falha("O limite ruim deve ser inferior ao limite bom."));
        }
        Ok(json!({"status":if n<baixo{"red"}else if n<alto{"yellow"}else{"green"}}))
    };
    resultado().unwrap_or_else(|e| e)
}

fn ganhos(a: &Json) -> Json {
    let classificar = |k: &str| faixa(metrica(&a[0][k]), &a[1][k], false);
    let km = classificar("payoutPerKm");
    let hora = classificar("payoutPerHour");
    let pior = ["red", "unavailable", "yellow"]
        .into_iter()
        .find(|s| km["status"] == *s || hora["status"] == *s)
        .unwrap_or("green");
    json!({"payoutPerKm":km,"payoutPerHour":hora,"worst":pior})
}
fn tetos(a: &Json) -> Json {
    let mut bloqueios = vec![];
    let mut pendentes = vec![];
    for (k, rotulo) in [
        ("pickupKm", "Distância da coleta"),
        ("pickupMinutes", "Tempo da coleta"),
        ("tripKm", "Distância da viagem"),
        ("tripMinutes", "Tempo da viagem"),
    ] {
        if a[1][k] == "disabled" {
            continue;
        }
        match entrada(
            &a[1][k],
            &format!("Teto de {}", rotulo.to_lowercase()),
            false,
        )
        .and_then(|max| Ok(entrada(&a[0][k], rotulo, false)? > max))
        {
            Ok(true) => bloqueios.push(format!("{rotulo} acima do teto informado.")),
            Ok(false) => (),
            Err(e) => pendentes.push(e["reason"].clone()),
        }
    }
    json!({"blockers":bloqueios,"pending":pendentes})
}
fn filtrar(a: &Json, com_faixa: bool) -> Json {
    let mut bloqueios = vec![];
    let mut pendentes = vec![];
    let nota = entrada(&a[0], "", false).and_then(|v| {
        if v > inteiro(5) {
            Err(falha("Valor acima do máximo permitido."))
        } else {
            Ok(v)
        }
    });
    let banda = com_faixa.then(|| faixa(nota.clone(), &a[2], true));
    if let Ok(n) = nota {
        if n < inteiro(24) / inteiro(5) {
            bloqueios.push("Nota do passageiro abaixo de 4,80.")
        } else if banda.as_ref().is_some_and(|b| b["status"] == "red") {
            bloqueios.push("Nota do passageiro abaixo do limite ruim configurado.")
        }
        if let Some(b) = &banda {
            if b["status"] == "unavailable" {
                pendentes.push(format!(
                    "Faixa de nota pendente — {}",
                    b["reason"].as_str().unwrap_or(LIMITE)
                ))
            }
        }
    } else {
        pendentes.push("Confira a nota do passageiro na escala de 0 a 5.".to_string())
    }
    if a[1] == "outside" {
        bloqueios.push("Destino fora do território de operação.")
    } else if a[1] != "inside" {
        pendentes.push("Confira manualmente o território do destino.".to_string())
    }
    let status = if !bloqueios.is_empty() {
        "reject"
    } else if !pendentes.is_empty() {
        "pending"
    } else {
        "continue-assessment"
    };
    let mut dados = json!({"status":status,"blockers":bloqueios,"pending":pendentes});
    if let Some(b) = banda {
        dados["band"] = b
    }
    dados
}

fn margem(a: &Json, descrever: bool) -> Json {
    let valor = &a[0]["value"];
    if descrever {
        if a[0]["status"] == "unavailable" {
            return a[0]["reason"].clone();
        }
        if valor["numerator"]
            .as_str()
            .is_some_and(|s| s.starts_with('-'))
        {
            return json!("Referência negativa: fora do intervalo de um piso ativo.");
        }
        if valor["numerator"] == "0" {
            return json!("A referência é zero. Configurar zero desativa o piso.");
        }
        if valor["numerator"] == "100" && valor["denominator"] == "1" {
            return json!("A referência é 100%. O piso ativo deve ser inferior a 100%.");
        }
    }
    let diferenca = entrada(&a[1], "", false).and_then(|piso| {
        if piso >= inteiro(100) {
            return Err(falha("Valor acima do máximo permitido."));
        }
        if piso == inteiro(0) {
            return Err(falha(
                "Zero desativa o filtro. Informe um piso percentual ativo.",
            ));
        }
        Ok(metrica(&a[0])? - piso)
    });
    match diferenca {
        Err(e) if descrever => json!(format!(
            "Comparação com o piso pendente — {}",
            e["reason"].as_str().unwrap_or(LIMITE)
        )),
        Err(e) => json!({"status":"pending","reason":e["reason"]}),
        Ok(n) if descrever => json!(if n < inteiro(0) {
            "O piso informado é mais restritivo e exclui a oferta situada nessa fronteira."
        } else if n > inteiro(0) {
            "O piso informado admite margens abaixo dessa referência. Os demais filtros continuam aplicáveis."
        } else {
            "O piso informado coincide com a referência. Os demais filtros continuam aplicáveis."
        }),
        Ok(n) if n < inteiro(0) => {
            json!({"status":"reject","reason":"Lucro percentual da oferta abaixo do piso informado."})
        }
        Ok(_) => {
            json!({"status":"met","reason":"O lucro percentual da oferta atende ao piso informado."})
        }
    }
}
pub(super) fn avaliar(nome: &str, a: &Json) -> Resultado {
    Ok(match nome {
        "checkLegCaps" => tetos(a),
        "classifyOfferGains" => ganhos(a),
        "matchParameterScope" => escopo(a),
        "resolveMonthlyProfitGoal" => metas::resolver(a).unwrap_or_else(|e| e),
        "checkOfferProfitFloor" | "describeGreenMargin" => margem(a, nome == "describeGreenMargin"),
        "screenOffer" | "screenOfferWithRatingBand" => {
            filtrar(a, nome == "screenOfferWithRatingBand")
        }
        "projectDriverRevenue" => estado(
            metrica(&a[0]).and_then(|v| Ok(v * entrada(&a[1], "Repasse médio projetado", false)?)),
        ),
        _ => return Err("Operação desconhecida.".into()),
    })
}
