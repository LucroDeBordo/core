//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Entradas de grade sem estado global. A solução Rust extrai as referências em cada chamada.
use super::{Json, Resultado, json};

pub fn padrao() -> Json {
    json!({
        "hours":[{"id":"schedule-short","value":4},{"id":"schedule-medium","value":6},
                 {"id":"schedule-long","value":8},{"id":"demo-h-3","value":10}],
        "goals":[{"id":"objective-partial-salary","value":15},{"id":"objective-full-salary","value":100},{"id":"demo-g-2","value":200}],
        "cycle":{"km":"","minutes":""},"salary":{"amount":"1621.00","month":"2026","checked":""}
    })
}

/// Divide por cem deslocando a vírgula. Evita arredondamento binário na taxa.
fn taxa(v: &Json) -> Option<String> {
    let s = if v.is_number() {
        v.to_string()
    } else {
        v.as_str()?.to_string()
    };
    let (a, b) = s.split_once('.').unwrap_or((&s, ""));
    if a.is_empty() || s.len() > 126 || !a.bytes().chain(b.bytes()).all(|x| x.is_ascii_digit()) {
        return None;
    }
    let x = format!("00{a}{b}");
    let (i, f) = x.split_at(a.len());
    let i = i.trim_start_matches('0');
    let f = f.trim_end_matches('0');
    let valor = if i.is_empty() { "0" } else { i };
    Some(if f.is_empty() {
        valor.into()
    } else {
        format!("{valor}.{f}")
    })
}

pub fn referencias(id: &Json, grade: Option<&Json>) -> Resultado {
    let base;
    let g = match grade {
        Some(g) => g,
        None => {
            base = padrao();
            &base
        }
    };
    let erro = "Grade inválida.";
    let horas = g["hours"].as_array().ok_or(erro)?;
    let metas = g["goals"].as_array().ok_or(erro)?;
    if horas.is_empty()
        || metas.is_empty()
        || horas.len() > 12
        || metas.len() > 12
        || !g["salary"]["amount"].is_string()
        || !g["salary"]["month"].is_string()
    {
        return Err(erro.into());
    }
    let mut fracao = Json::Null;
    if let Some(bruto) = id.as_str() {
        if let Ok([perfil, hora, meta]) = serde_json::from_str::<[String; 3]>(bruto) {
            if matches!(
                perfil.as_str(),
                "scenario-optimistic" | "scenario-balanced" | "scenario-pessimistic"
            ) && json!([perfil, hora, meta]).to_string() == bruto
                && horas.iter().any(|h| h["id"] == hora)
            {
                if let Some(m) = metas.iter().find(|m| m["id"] == meta) {
                    fracao = Json::String(taxa(&m["value"]).ok_or(erro)?);
                }
            }
        }
    }
    Ok(
        json!({"id":id,"dizimo":"0.1","fracao":fracao,"salario":g["salary"]["amount"],"competencia":g["salary"]["month"]}),
    )
}

/// O catálogo é incorporado ao binário. O idioma não interfere na execução das regras.
pub fn diagnostico(entrada: &Json) -> Resultado {
    let (texto, idioma) = if entrada.is_array() {
        (&entrada[0], entrada[1].as_str())
    } else {
        (entrada, None)
    };
    let texto = texto.as_str().ok_or("Mensagem inválida.")?;
    let en = idioma
        .unwrap_or("")
        .split('-')
        .next()
        .is_some_and(|i| i.eq_ignore_ascii_case("en"));
    let catalogo: Json = serde_json::from_str(include_str!("../mensagens.json"))
        .map_err(|_| "Catálogo inválido.")?;
    for (codigo, t) in catalogo.as_object().ok_or("Catálogo inválido.")? {
        let pt = t[0].as_str().ok_or("Catálogo inválido.")?;
        let mut parametros = json!({});
        let mut msg = t[1].as_str().ok_or("Catálogo inválido.")?.to_owned();
        let (chave, marcador) = if pt.contains("{campo}") {
            ("campo", "{campo}")
        } else {
            ("n", "{n}")
        };
        if let Some((prefixo, sufixo)) = pt.split_once(marcador) {
            let Some(n) = texto
                .strip_prefix(prefixo)
                .and_then(|s| s.strip_suffix(sufixo))
            else {
                continue;
            };
            if n.is_empty() || chave == "n" && !n.bytes().all(|x| x.is_ascii_digit()) {
                continue;
            }
            parametros[chave] = json!(n);
            msg = msg.replace(marcador, n);
        } else if pt != texto {
            continue;
        }
        return Ok(
            json!({"codigo":codigo,"idioma":if en{"en"}else{"pt-BR"},"mensagem":if en{&msg}else{texto},"parametros":parametros}),
        );
    }
    Ok(json!({"codigo":"original","idioma":"pt-BR","mensagem":texto,"parametros":{}}))
}

#[cfg(test)]
mod testes {
    use super::*;
    #[test]
    fn metas_decimais_e_ausencia() {
        for (n, esperado) in [
            (json!(15), "0.15"),
            (json!(0.21), "0.0021"),
            (json!(123.45), "1.2345"),
            (json!(0), "0"),
        ] {
            assert_eq!(taxa(&n).as_deref(), Some(esperado));
        }
        assert!(referencias(&json!("inexistente"), None).unwrap()["fracao"].is_null());
        assert!(referencias(&json!("id"), Some(&Json::Null)).is_err());
    }
}

/// A identidade de cada referência é estável e independe da posição do cenário.
fn cenarios() -> Vec<Json> {
    let itens = [
        "oil-service",
        "tires-alignment",
        "brakes-fluids",
        "suspension-steering",
        "cvt-preventive",
        "battery-consumables",
        "routine-repairs",
    ];
    [("optimistic","Otimista"),("balanced","Equilibrado"),("pessimistic","Pessimista")].iter().map(|(perfil,nome)|{
 let id=format!("scenario-{perfil}");
 let ids=|grupo:&str|itens.map(|item|json!([grupo,id,item]).to_string());
 json!({"id":id,"name":nome,"enabled":true,"referenceProfileId":perfil,"vehicleId":"vehicle-yaris-2019","fuelConfigurationId":"fuel-yaris-operational-ethanol","calendarId":"calendar-budget","parameterIds":ids("maintenance-rate"),"costItemIds":ids("maintenance-reserve"),"provenance":{"kind":"current-decision","source":"RCF§§4/7","date":null,"competence":null,"scope":{"kind":"scenario","scenarioId":id},"reliability":"confirmed"}})
 }).collect()
}
fn dimensao<'a>(lista: &'a Json, nome: &str) -> Result<Vec<&'a str>, String> {
    let itens = lista
        .as_array()
        .filter(|a| a.len() <= 12)
        .ok_or("Grade inválida.")?;
    let mut ids = Vec::new();
    for item in itens {
        let id = item["id"]
            .as_str()
            .filter(|s| !s.trim().is_empty())
            .ok_or_else(|| format!("ID inválido na dimensão {nome}: esperado texto não vazio."))?;
        if ids.contains(&id) {
            return Err(format!("ID duplicado na dimensão {nome}: \"{id}\"."));
        }
        ids.push(id);
    }
    Ok(ids)
}
pub fn catalogo(grade: Option<&Json>) -> Resultado {
    let base;
    let g = match grade {
        Some(g) => g,
        None => {
            base = padrao();
            &base
        }
    };
    let horas = dimensao(&g["hours"], "jornada")?;
    let metas = dimensao(&g["goals"], "objetivo")?;
    let perfis = cenarios();
    let mut contextos = Vec::new();
    for p in &perfis {
        let id = &p["id"];
        for h in &horas {
            for m in &metas {
                contextos.push(json!({"id":json!([id,h,m]).to_string(),"scenarioId":id,"scheduleId":h,"objectiveId":m}));
            }
        }
    }
    Ok(
        json!({"cenarios":perfis,"contextos":contextos,"projecao":{"revenue":"","assumption":"","extraordinary":"","fixedTaxes":"","totalDistanceKm":"","titheEnabled":true,"taxMode":"","taxPercent":""}}),
    )
}
pub fn entradas() -> Json {
    let perfis = cenarios();
    let ativos = || perfis.iter().filter(|p| p["enabled"] == true);
    let id = ativos()
        .find(|p| p["referenceProfileId"] == "balanced")
        .or_else(|| ativos().next())
        .and_then(|p| p["id"].as_str())
        .unwrap_or("");
    json!({"dashboardScenarioId":id,"projectionsByContext":{},"fixedExpensesByScenario":{},"usageExpensesByScenario":{},
 "maintenance":{"profile":"balanced","adopted":false,"reason":"","kilometers":""},
 "fuel":{"ethanol":{"price":"","efficiency":"6,8","usableLitres":""},"cycle":"","trialsByCycle":{},"blendsByCycle":{}},
 "offer":{"contextId":"","card":{"driverPayout":"","rotaProCostPerKm":"","pickupKm":"","pickupMinutes":"","tripKm":"","tripMinutes":""},"rating":"","destination":"","territoriesByContext":{},"policiesByContext":{},"returnsByContext":{},"flowByContext":{}}})
}
