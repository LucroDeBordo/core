//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Nomes de operações compartilhadas por vários grupos do contrato público.
use super::*;
use crate::{arquivo, grade};

#[path = "combustiveis.rs"]
mod combustiveis;

fn rascunho(d: &Json) -> Json {
    json!({"schemaVersion":1,"profile":d["profile"],"adopted":d["adopted"],"reason":d["reason"],"kilometers":d["kilometers"]})
}
fn validar(m: &Json) -> Json {
    match arquivo::manutencao(m) {
        Ok(d) => json!({"status":"ready","draft":d}),
        Err(m) => falha(&m),
    }
}
pub(super) fn simulacao(v: &Json) -> Resultado {
    let s = v.as_str().ok_or("Texto inválido.")?;
    let limpo = s.trim_matches(|c: char| c == '\u{feff}' || c.is_whitespace() && c != '\u{85}');
    if limpo.is_empty() {
        return Ok(json!({"status":"not-provided","reason":"Valor ainda não informado."}));
    }
    if s.encode_utf16().count() > 128 || decimal(limpo, ',').is_none() {
        return Ok(
            json!({"status":"invalid","reason":"Use um número com vírgula decimal, sem separador de milhar."}),
        );
    }
    Ok(json!({"status":"provided","value":limpo.replace(',',".")}))
}
pub(super) fn resolver(nome: &str, a: &Json) -> Resultado {
    let dado = match nome {
        "extraordinaryBreakdown" | "extraordinaryItemCost" => {
            let rotulo = EXTRAS
                .iter()
                .find(|(k, _)| a[0] == *k)
                .map_or("undefined", |(_, nome)| *nome);
            let (bruto, coberto, liquido) = detalhar(&a[1], rotulo);
            if nome == "extraordinaryItemCost" {
                return Ok(estado(liquido));
            }
            let bruto_informado = |v: Calculo| {
                let mut d = estado(v);
                if d["status"] == "ready" {
                    d["inputStatus"] = json!("provided");
                }
                d
            };
            json!({"gross":bruto_informado(bruto),"covered":bruto_informado(coberto),"net":estado(liquido)})
        }
        "monthlyExtraordinaryCost" => {
            let (outro, itens) = if a.is_array() {
                (&a[0], &a[1])
            } else {
                (a, &Json::Null)
            };
            let mut d = estado(extraordinarias(outro, itens));
            if d["status"] == "ready" && !EXTRAS.iter().any(|(k, _)| itens[*k]["enabled"] == true) {
                d["inputStatus"] = json!("provided");
            }
            d
        }
        "previewEthanol" | "resolveOperationalEthanol" | "previewBlend" | "compareFuelDrafts" => {
            return combustiveis::executar(nome, a);
        }
        "maintenancePreview" => projecao::previa_manutencao(a),
        "editBlendDraft" => {
            let mut draft = a[0].clone();
            let campo = a[1].as_str().ok_or("Campo inválido.")?;
            if !draft.is_object() {
                return Err("Rascunho inválido.".into());
            }
            if campo == "percent" && draft[campo] != a[2] {
                draft["efficiency"] = json!("");
            }
            draft[campo] = a[2].clone();
            draft
        }
        "catalogosEstaticos" => return grade::estaticos(),
        "parseSimulationInput" => return simulacao(a),
        "normalizarCusto" => json!(veiculo::normalizar(a.as_str().unwrap_or(""))),
        "erroIndividual" => {
            let (nome, tipo) = if a.is_array() {
                (&a[0], a[1].as_str())
            } else {
                (a, None)
            };
            json!(veiculo::erro_servico(nome.as_str().unwrap_or(""), tipo).unwrap_or(""))
        }
        "correspondeAoModelo" => json!(veiculo::corresponde(&a[0], &a[1])?),
        "erroOpcionais" => json!(
            veiculo::erro_opcionais(&a[0], a[1].as_array().ok_or("Despesas inválidas.")?.iter())
                .unwrap_or("")
        ),
        "hipoteseAnual" => {
            if a["origemDep"] == "manual" {
                a["depreciacao"].clone()
            } else if a["fipeAnterior"].as_str().unwrap_or("").is_empty() {
                json!("5")
            } else {
                match (
                    veiculo::positivo(&a["fipeAnterior"]),
                    valor(&a["fipe"], "Valor"),
                ) {
                    (Some(antes), Ok(hoje)) => json!(veiculo::historico(&hoje, antes)),
                    _ => json!(""),
                }
            }
        }
        "carroValido" => json!(veiculo::configurar(&a[0], &a[1]).as_ref() == Some(&a[0])),
        "semanaValida" => json!(arquivo::semana(&a[0], &a[1])),
        "pactoValido" | "valido" => json!(pacto(a).is_some()),
        "formatAmount" => {
            let casas = a[1].as_u64().filter(|n| *n <= 128).ok_or(LIMITE)? as usize;
            let n = racional(&a[0]).map_err(|_| LIMITE)?;
            if casas == 0 {
                let s = formatar(&n, 0);
                json!(s.trim_end_matches(','))
            } else {
                json!(formatar(&n, casas))
            }
        }
        "slots" => {
            let prefixo = a[0].as_str().ok_or("Prefixo inválido.")?;
            Json::Array(
                (0..12)
                    .map(|i| {
                        if a[1][i].is_null() {
                            json!(format!("{prefixo}{i}"))
                        } else {
                            a[1][i].clone()
                        }
                    })
                    .collect(),
            )
        }
        "label" => json!(format!(
            "{}% · {}S",
            a.to_string().replace('.', ","),
            grade::taxa(a).ok_or("Meta inválida.")?.replace('.', ",")
        )),
        "monthlySourceCost" => estado(projecao::fonte(
            &a[2],
            &json!({"fuel":{"ethanol":a[3]["ethanol"]},"maintenance":a[3]["maintenance"]}),
            a[0].as_str().unwrap_or(""),
        )),
        "mensal" => {
            let mut item = a[0].clone();
            if !item.is_object() {
                return Err("Despesa inválida.".into());
            }
            item["enabled"] = json!(true);
            let i = a[1]
                .as_u64()
                .filter(|i| *i <= 2)
                .ok_or("Perfil inválido.")? as usize;
            if item.get("unit").is_some() {
                let c = [
                    "scenario-optimistic",
                    "scenario-balanced",
                    "scenario-pessimistic",
                ][i];
                return simulacao::avaliar(
                    "monthlyUsageExpenseSubtotal",
                    &json!([[item], c, a[2]]),
                );
            }
            return simulacao::avaliar(
                "monthlyFixedExpenseSubtotal",
                &json!([[item], "calendar-budget"]),
            );
        }
        "previaRetorno" => return simulacao::avaliar("monthlyDraftReturnExpense", &json!([a])),
        "createMaintenanceDraftRecord" => rascunho(a),
        "inspectMaintenanceDraft" => validar(a),
        "decodeMaintenanceDraft" => {
            if a.is_null() {
                json!({"status":"empty"})
            } else {
                let s = a.as_str().ok_or("Rascunho inválido.")?;
                if s.encode_utf16().count() > 32768 {
                    falha("O rascunho local excede o limite da prévia.")
                } else {
                    match serde_json::from_str(s) {
                        Ok(v) => validar(&v),
                        Err(_) => falha("O rascunho local contém JSON inválido."),
                    }
                }
            }
        }
        "encodeMaintenanceDraft" => {
            let registro = rascunho(a);
            match arquivo::manutencao(&registro) {
                Err(m) if m.starts_with("O rascunho excede") => {
                    falha("O rascunho excede o limite do armazenamento da prévia.")
                }
                Err(_) => falha("Confira o formato e o tamanho das entradas da prévia."),
                Ok(_) => json!({"status":"ready","text":registro.to_string()}),
            }
        }
        _ => return simulacao::avaliar(nome, a),
    };
    Ok(dado)
}
