//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Custos por distância e autonomia são independentes. Volume ausente não invalida o custo.
use super::*;

fn dependencia(k: &str) -> Json {
    json!({"status":"unavailable","code":"dependency-unavailable","reason":"Parâmetro indisponível; consulte o diagnóstico original em bindings.","dependency":k,"calculation":null})
}
fn indicador(x: Calculo, y: Calculo, dividir: bool) -> Json {
    let a = match x {
        Ok(n) => n,
        Err(e) => return e,
    };
    let b = match y {
        Ok(n) => n,
        Err(e) => return e,
    };
    let valor = if dividir { a / b } else { a * b };
    json!({"status":"ready","value":fr(&valor),"verification":"not-evaluated"})
}
fn positivo(v: &Json, nome: &str) -> Calculo {
    let q = valor(v, nome)?;
    if q == inteiro(0) {
        return Err(falha(&format!(
            "{nome} — Valor abaixo do mínimo permitido."
        )));
    }
    Ok(q)
}
fn custo(d: &Json) -> Json {
    let ler = |k: &str| positivo(&d[k], k).map_err(|_| dependencia(k));
    indicador(ler("price"), ler("efficiency"), true)
}
fn comparar(a: &Json) -> Resultado {
    let ciclo = &a[0];
    if !matches!(
        ciclo.as_str(),
        Some("urban" | "highway" | "mixed" | "unspecified")
    ) {
        let mut r = falha("Selecione configurações distintas e ativas de etanol e gasolina.");
        r["costs"] = json!({"ethanol":null,"gasoline":null});
        return Ok(r);
    }
    let et = custo(&a[1]["ethanol"]);
    let gas = custo(&a[1]["gasoline"]);
    let mut r = if ciclo == "unspecified" {
        falha("Informe o mesmo ciclo de condução para os dois combustíveis.")
    } else if et["status"] != "ready" {
        falha("Confira o preço e a eficiência do etanol.")
    } else if gas["status"] != "ready" {
        falha("Confira o preço e a eficiência da gasolina.")
    } else {
        let ordem = match metrica(&et)
            .map_err(|_| LIMITE)?
            .cmp(&metrica(&gas).map_err(|_| LIMITE)?)
        {
            std::cmp::Ordering::Equal => "equal",
            std::cmp::Ordering::Less => "ethanol",
            std::cmp::Ordering::Greater => "gasoline",
        };
        let base = grade::estaticos()?;
        json!({"status":"compared","vehicleId":base["domain_defaults"]["INITIAL_VEHICLES"][0]["id"],"cycle":ciclo,"lowerCost":ordem,"ethanolCost":et["value"],"gasolineCost":gas["value"]})
    };
    r["costs"] = json!({"ethanol":et,"gasoline":gas});
    Ok(r)
}
fn etanol(d: &Json, previa: bool) -> Resultado {
    let base = grade::estaticos()?;
    let catalogo = &base["domain_defaults"];
    let interface = &base["components_ethanol_preview"];
    let veiculo = &catalogo["INITIAL_VEHICLES"][0];
    let parametros = catalogo["INITIAL_VEHICLE_PARAMETERS"]
        .as_array()
        .ok_or("Catálogo inválido.")?;
    let combustivel = catalogo["INITIAL_FUEL_CONFIGURATIONS"]
        .as_array()
        .and_then(|lista| {
            lista.iter().find(|c| {
                c["id"] == veiculo["defaultFuelConfigurationId"]
                    && c["vehicleId"] == veiculo["id"]
                    && c["kind"] == "ethanol"
            })
        });
    let Some(f) = combustivel else {
        return Ok(falha("Configuração de etanol do veículo ausente."));
    };
    let mut dados = json!({});
    for (k, id) in [
        ("price", "pricePerLitreParameterId"),
        ("efficiency", "efficiencyKmPerLitreParameterId"),
        ("usableLitres", "usableLitresParameterId"),
    ] {
        let p = parametros
            .iter()
            .find(|p| p["id"] == f[id])
            .ok_or("Parâmetro ausente.")?;
        let entrada = if d[k] == interface["ethanolReference"][k] {
            p["input"].clone()
        } else {
            simulacao(&d[k])?
        };
        let mut campo = if entrada["status"] == "provided" {
            let n = decimal(entrada["value"].as_str().unwrap_or(""), '.').ok_or(LIMITE)?;
            if n == inteiro(0) && k != "usableLitres" {
                json!({"status":"invalid","validation":{"valid":false,"code":"out-of-range","message":"Valor abaixo do mínimo permitido."}})
            } else {
                json!({"status":"ready","inputStatus":"provided","value":fr(&n)})
            }
        } else {
            json!({"status":"unavailable","code":"unresolved-input","inputStatus":entrada["status"],"reason":entrada["reason"]})
        };
        campo["parameterId"] = p["id"].clone();
        campo["unit"] = p["unit"].clone();
        dados[k] = campo;
    }
    let ler = |k: &str| metrica(&dados[k]).map_err(|_| dependencia(k));
    let custo = indicador(ler("price"), ler("efficiency"), true);
    let alcance = indicador(ler("usableLitres"), ler("efficiency"), false);
    if !previa {
        return Ok(
            json!({"status":"resolved","fuelId":f["id"],"vehicleId":veiculo["id"],"kind":"ethanol","cycle":f["cycle"],"bindings":dados,"costPerKm":custo,"rangeKm":alcance}),
        );
    }
    let exibir = |m: &Json, preco: bool| -> String {
        if let Ok(q) = metrica(m) {
            return if preco {
                format!("R$ {}/km", formatar(&q, 3))
            } else {
                format!("{} km", moeda(&q))
            };
        }
        let k = m["dependency"].as_str().unwrap_or("");
        let rotulo = interface["ethanolFields"]
            .as_array()
            .and_then(|a| a.iter().find(|item| item["key"] == k))
            .and_then(|item| item["label"].as_str())
            .unwrap_or("");
        let motivo = dados[k]["reason"]
            .as_str()
            .or_else(|| dados[k]["validation"]["message"].as_str())
            .unwrap_or(LIMITE);
        format!("{rotulo} — {motivo}")
    };
    Ok(json!({"status":"preview","cost":exibir(&custo,true),"range":exibir(&alcance,false)}))
}
fn classificar(n: &Q, puros: &Json) -> Resultado {
    let melhor = puros["lowerCost"].as_str().unwrap_or("");
    let (k, nome) = if melhor == "gasoline" {
        ("gasolineCost", "gasolina")
    } else {
        ("ethanolCost", "etanol")
    };
    let referencia = racional(&puros[k]).map_err(|_| LIMITE)?;
    Ok(if n < &referencia {
        json!("A mistura tem o menor custo por quilômetro.")
    } else if melhor == "equal" {
        json!(if n == &referencia {
            "As três alternativas têm o mesmo custo por quilômetro."
        } else {
            "Etanol e gasolina empatam com custo por quilômetro menor que o da mistura."
        })
    } else if n == &referencia {
        json!(format!(
            "Mistura e {nome} empatam no menor custo por quilômetro."
        ))
    } else {
        json!(format!(
            "Menor custo por quilômetro entre as três alternativas: {nome}."
        ))
    })
}
fn mistura(a: &Json) -> Resultado {
    let d = &a[2];
    let etanol = match valor(&d["percent"], "Percentual de etanol") {
        Err(e) => return Ok(e),
        Ok(q) if q > inteiro(100) => {
            return Ok(falha(
                "Percentual de etanol — Valor acima do máximo permitido.",
            ));
        }
        Ok(q) => q / inteiro(100),
    };
    let gasolina = inteiro(1) - &etanol;
    let composicao = if etanol == inteiro(0) {
        "gasoline"
    } else if gasolina == inteiro(0) {
        "ethanol"
    } else {
        "blend"
    };
    let parte = |fracao: Q, k: &str, rotulo: &str| -> Calculo {
        if fracao == inteiro(0) {
            return Ok(fracao);
        }
        Ok(fracao * positivo(&a[1][k]["price"], rotulo)?)
    };
    let preco = parte(etanol, "ethanol", "Preço do etanol")
        .and_then(|e| Ok(e + parte(gasolina, "gasoline", "Preço da gasolina")?));
    let eficiencia = positivo(&d["efficiency"], "Eficiência da composição");
    let custo = preco.clone().and_then(|p| Ok(p / eficiencia.clone()?));
    let alcance = eficiencia.and_then(|e| Ok(e * valor(&d["volume"], "Volume utilizável")?));
    let ranking = match &custo {
        Ok(q) if composicao == "blend" && a[3]["status"] == "compared" && a[3]["cycle"] == a[0] => {
            classificar(q, &a[3])?
        }
        _ => Json::Null,
    };
    Ok(
        json!({"status":"composition","composition":composicao,"pricePerLitre":estado(preco),"costPerKm":estado(custo),"rangeKm":estado(alcance),"ranking":ranking}),
    )
}
pub(super) fn executar(nome: &str, a: &Json) -> Resultado {
    match nome {
        "previewBlend" => mistura(a),
        "compareFuelDrafts" => comparar(a),
        "previewEthanol" | "resolveOperationalEthanol" => etanol(a, nome == "previewEthanol"),
        _ => Err("Operação desconhecida.".into()),
    }
}
