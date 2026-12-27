//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Fluxo condicional de ofertas e disponibilidade por jornada da grade ativa.
use super::*;
use crate::grade;

pub(crate) fn ofertas(d: &Json) -> Json {
    let mut hipoteses = Vec::new();
    let ler = |k: &str, nome: &str| valor(&d[k], nome);
    let taxa = |k: &str, nome: &str| -> Calculo {
        let n = ler(k, nome)?;
        if n > inteiro(100) {
            return Err(falha(&format!("{nome} — Valor acima do máximo permitido.")));
        }
        Ok(n / inteiro(100))
    };
    let mut etapa = |k: &str, nome: &str| -> Calculo {
        let base = &d[format!("{k}Basis")];
        if base != "conditional" {
            let t = aparar(d[format!("{k}Assumption")].as_str().unwrap_or(""));
            if base != "marginal" || t.is_empty() {
                return Err(falha(&format!(
                    "{nome} exige taxa condicional ou hipótese identificada para usar a marginal."
                )));
            }
            hipoteses.push(format!("{nome} — {t}"))
        }
        taxa(k, nome)
    };
    let multiplicar = |a: &Calculo, b: Calculo| -> Calculo { Ok(a.clone()? * b?) };
    let ofertas = ler("offers", "Ofertas recebidas por hora");
    let nota = multiplicar(&ofertas, taxa("rating", "Fração elegível por nota"));
    let zona = multiplicar(&nota, etapa("zone", "Zona após nota"));
    let verde = multiplicar(&zona, etapa("green", "Verdes após nota e zona"));
    let ciclo = (|| -> Calculo {
        Ok(ler("pickup", "Minutos de coleta")?
            + ler("trip", "Minutos de viagem")?
            + ler("reposition", "Minutos de reposicionamento")?
            + ler("other", "Demais minutos do ciclo")?)
    })();
    let capacidade = if ciclo == Ok(inteiro(0)) {
        Err(falha("A duração total do ciclo precisa ser positiva."))
    } else {
        taxa("occupancy", "Fração de ocupação").and_then(|t| Ok(inteiro(60) * t / ciclo.clone()?))
    };
    let executar = verde.clone().and_then(|n| Ok(n.min(capacidade.clone()?)));
    let mut recebidas = estado(ofertas);
    if recebidas["status"] == "ready" {
        recebidas["inputStatus"] = json!("provided")
    }
    json!({"kind":"conditional-projection","assumptions":hipoteses,"offersPerHour":recebidas,
 "afterRatingPerHour":estado(nota),"afterZonePerHour":estado(zona),"greenPerHour":estado(verde),
 "cycleMinutes":estado(ciclo),"capacityPerHour":estado(capacidade),"executablePerHour":estado(executar)})
}

fn calendario(turno: &Json, h: &Q, perdas: &Json) -> Resultado {
    let id = &turno["id"];
    let entrada = modulos::simulacao(perdas)?;
    let ausente = entrada["status"] == "not-provided";
    let perdido = if ausente {
        json!({"status":"unavailable","code":"unresolved-input","inputStatus":"not-provided","reason":"Dias efetivamente perdidos ainda não informados."})
    } else if entrada["status"] == "invalid" {
        json!({"status":"unavailable","code":"unresolved-input","inputStatus":"invalid","reason":entrada["reason"]})
    } else {
        estado(valor(perdas, "Dias perdidos"))
    };
    let campo = |k: &str, p: &str, u: &str, mut r: Json| {
        if r["status"] == "ready" {
            r["inputStatus"] = json!("provided")
        }
        r["parameterId"] = json!(p);
        r["unit"] = json!(u);
        json!({"field":k,"resolution":r})
    };
    let dias = inteiro(5);
    let mes = inteiro(30);
    let ano = inteiro(12);
    let horas = if h > &inteiro(24) || h <= &inteiro(0) {
        json!({"status":"invalid","validation":{"valid":false,"code":"out-of-range","message":if h>&inteiro(24){"Valor acima do máximo permitido."}else{"Valor abaixo do mínimo permitido."}}})
    } else {
        estado(Ok(h.clone()))
    };
    let vinculos = [
        campo(
            "daysPerWeek",
            "time-workdays-week",
            "working-day/week",
            estado(Ok(dias.clone())),
        ),
        campo(
            "daysPerMonth",
            "time-days-month",
            "day/month",
            estado(Ok(mes.clone())),
        ),
        campo(
            "monthsPerYear",
            "time-months-year",
            "month/year",
            estado(Ok(ano.clone())),
        ),
        campo(
            "lostWorkingDaysPerMonth",
            "time-lost-days",
            "working-day",
            perdido.clone(),
        ),
        campo(
            "hoursPerWorkingDay",
            id.as_str().ok_or("Grade inválida.")?,
            "h",
            horas.clone(),
        ),
    ];
    let periodo = if ausente {
        json!({"status":"unavailable","calendarId":"calendar-budget","code":"unresolved-loss-period","reason":"O período dos dias perdidos não foi declarado para este calendário."})
    } else {
        json!({"status":"ready","calendarId":"calendar-budget","period":"month"})
    };
    let mut r = json!({"calendarId":"calendar-budget","scheduleId":id,"bindings":vinculos,"lossPeriod":periodo});
    if perdido["status"] != "ready" || horas["status"] != "ready" {
        r["status"] = json!("unavailable");
        r["code"] = json!("calendar-dependencies");
        r["reason"] =
            json!("Há entradas ou período das perdas não resolvidos; consulte os vínculos.");
        r["calculation"] = Json::Null;
        return Ok(r);
    }
    let previstos = &dias * &mes / inteiro(7);
    let efetivos = &previstos - metrica(&perdido).map_err(|_| LIMITE)?;
    if efetivos < inteiro(0) {
        let motivo = "Disponibilidade inválida: dias e perdas não negativos, perdas até os dias programados e jornada maior que 0 e até 24 horas.";
        r["status"] = json!("unavailable");
        r["code"] = json!("calculation-unavailable");
        r["reason"] = json!(motivo);
        r["calculation"] =
            json!({"status":"unavailable","code":"invalid-calendar","reason":motivo});
        return Ok(r);
    }
    let semana = &efetivos * inteiro(7) / &mes;
    r["status"] = json!("ready");
    r["value"] = json!({"kind":"budget","calendarDaysPerYear":fr(&(&mes*&ano)),"scheduledWorkingDaysPerMonth":fr(&previstos),
 "effectiveWorkingDaysPerMonth":fr(&efetivos),"effectiveWorkingDaysPerWeek":fr(&semana),"effectiveWorkingDaysPerYear":fr(&(&efetivos*&ano)),
 "connectedHoursPerMonth":fr(&(&efetivos*h)),"connectedHoursPerWeek":fr(&(&semana*h)),"connectedHoursPerYear":fr(&(&efetivos*&ano*h))});
    Ok(r)
}
pub(crate) fn jornada(a: &Json, g: Option<&Json>, previa: bool) -> Resultado {
    let padrao;
    let dados = match g {
        Some(v) => v,
        None => {
            padrao = grade::padrao();
            &padrao
        }
    };
    if grade::referencias(&a[0], Some(dados))?["fracao"].is_null() {
        return Ok(Json::Null);
    }
    let [_, id, _]: [String; 3] =
        serde_json::from_str(a[0].as_str().unwrap_or("")).map_err(|_| "Grade inválida.")?;
    let turno = dados["hours"]
        .as_array()
        .and_then(|l| l.iter().find(|h| h["id"] == id))
        .ok_or("Grade inválida.")?;
    let h = decimal(&turno["value"].to_string(), '.').ok_or("Grade inválida.")?;
    let perdas = &a[if previa { 2 } else { 1 }];
    let r = calendario(turno, &h, perdas)?;
    if !previa {
        return Ok(r);
    }
    let taxa = metrica(&a[1]);
    let periodo = |q: Calculo| json!({"hours":estado(q.clone()),"trips":estado(q.and_then(|n|Ok(n*taxa.clone()?)))});
    let dia = metrica(&r["bindings"][4]["resolution"])
        .map_err(|_| falha("Duração da jornada indisponível."));
    let diaria = periodo(dia.clone());
    let semana = &a[3];
    if !semana.is_null() {
        let efetivos = crate::contar_semana(semana)?["efetivos"]
            .as_i64()
            .unwrap_or(0);
        let projetar = |n| periodo(dia.clone().map(|q| q * inteiro(n)));
        return Ok(
            json!({"day":diaria,"week":projetar(semana["days"].as_array().map_or(0,|d|d.len() as i64)),"month":projetar(efetivos),"year":projetar(efetivos*12)}),
        );
    }
    let projetar = |k: &str| {
        if r["status"] == "ready" {
            return periodo(racional(&r["value"][k]));
        }
        let motivo = r["calculation"]["reason"].as_str().unwrap_or_else(|| {
            if aparar(perdas.as_str().unwrap_or("")).is_empty() {
                "Informe os dias de trabalho perdidos por mês, inclusive zero quando aplicável."
            } else {
                r["reason"].as_str().unwrap_or(LIMITE)
            }
        });
        periodo(Err(falha(motivo)))
    };
    Ok(
        json!({"day":diaria,"week":projetar("connectedHoursPerWeek"),"month":projetar("connectedHoursPerMonth"),"year":projetar("connectedHoursPerYear")}),
    )
}
