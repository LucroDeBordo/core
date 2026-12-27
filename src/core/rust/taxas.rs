//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Indicadores condicionais. Mantém períodos independentes e o diagnóstico da primeira dependência.
use super::*;
const MES: &str = "daysPerMonth";
const SEMANA: &str = "daysPerWeek";
const ANO: &str = "monthsPerYear";
const PERDAS: &str = "lostWorkingDaysPerMonth";
const HORAS: &str = "hoursPerWorkingDay";
const BASE: &str = "budget-calendar-period";

fn erro(c: &str, m: &str) -> Json {
    json!({"status":"unavailable","code":c,"reason":m})
}
fn limite(m: &str) -> Json {
    erro(
        "resource-budget",
        &format!("Orçamento de recurso excedido: {m}."),
    )
}
fn indisponivel(c: &str, k: Option<&str>, m: &str, d: &Json, n: &Json) -> Json {
    json!({"status":"unavailable","code":c,"dependency":k,"reason":m,"diagnostic":d,"denominator":n})
}
fn dependencia(c: &str, k: Option<&str>, d: &Json) -> Json {
    indisponivel(c, k, d["reason"].as_str().unwrap_or(LIMITE), d, &Json::Null)
}
fn falta(k: &str) -> Json {
    indisponivel(
        "missing-calendar-input",
        Some(k),
        &format!("{k} ausente."),
        &Json::Null,
        &Json::Null,
    )
}

struct Politica {
    tamanho: u64,
    digitos: u64,
}
impl Politica {
    fn excede(&self, v: &BigInt) -> bool {
        v.magnitude().to_string().len() as u64 > self.digitos
    }
    fn carregar(&self, v: &Json, produto: bool) -> Calculo {
        let (Some(n), Some(d)) = (v["numerator"].as_str(), v["denominator"].as_str()) else {
            return Err(erro(
                "invalid-rational",
                if produto {
                    "Racional esquerdo inválido: formato ou conteúdo incorreto."
                } else {
                    "Operando esquerdo inválido: estrutura de racional exato."
                },
            ));
        };
        if n.encode_utf16().count().max(d.encode_utf16().count()) as u64 > self.tamanho {
            return Err(limite("comprimento da representação do racional"));
        }
        let positivo =
            |t: &str| !t.is_empty() && !t.starts_with('0') && t.bytes().all(|b| b.is_ascii_digit());
        let m = n.strip_prefix('-').unwrap_or(n);
        if m != "0" && !positivo(m) || !positivo(d) {
            return Err(erro(
                "invalid-rational",
                "Racional inválido: representação inteira não canônica.",
            ));
        }
        if m.len().max(d.len()) as u64 > self.digitos {
            return Err(limite("dígitos do racional"));
        }
        if m.len().max(d.len()) > 4096 {
            return Err(erro("resource-budget", LIMITE));
        }
        let ler = |s: &str| {
            s.parse::<BigInt>()
                .map_err(|_| erro("invalid-rational", LIMITE))
        };
        Ok(Q::new(ler(n)?, ler(d)?))
    }
    fn produto(&self, a: &Q, b: &Q, dividir: bool) -> Calculo {
        self.carregar(&fr(a), true)?;
        let (n, d) = if dividir {
            (a.numer() * b.denom(), a.denom() * b.numer())
        } else {
            (a.numer() * b.numer(), a.denom() * b.denom())
        };
        if d == 0.into() {
            return Err(erro(
                "division-by-zero",
                "Divisão por zero: racional direito igual a zero.",
            ));
        }
        if self.excede(&n) || self.excede(&d) {
            return Err(limite("materialização intermediária ultrapassa limite"));
        }
        Ok(Q::new(n, d))
    }
    fn comparar(&self, a: &Q, b: &Q) -> Result<(), Json> {
        self.carregar(&fr(b), false)?;
        let x = a.numer() * b.denom();
        let y = b.numer() * a.denom();
        if self.excede(&x) {
            return Err(limite("produto a.n * b.d"));
        }
        if self.excede(&y) {
            return Err(limite("produto b.n * a.d"));
        }
        if self.excede(&(x - y)) {
            return Err(limite("diferença intermediária ultrapassa limite"));
        }
        Ok(())
    }

    fn converter(&self, valor: &Q, de: &str, para: &str, c: &Json) -> Result<Json, Json> {
        // Verificar todas as dependências na ordem da convenção antes de fazer o primeiro produto.
        let etapas: &[(&str, bool)] = match (de, para) {
            ("day", "week") => &[("seven", false)],
            ("day", "month") => &[(MES, false)],
            ("day", "year") => &[(MES, false), (ANO, false)],
            ("week", "month") => &[(MES, false), ("seven", true)],
            ("week", "year") => &[(MES, false), (ANO, false), ("seven", true)],
            ("month", "week") => &[("seven", false), (MES, true)],
            ("month", "year") => &[(ANO, false)],
            ("year", "week") => &[("seven", false), (ANO, true), (MES, true)],
            ("year", "month") => &[(ANO, true)],
            _ => &[],
        };
        let mut fatores = vec![];
        for &(k, dividir) in etapas {
            let fator = if k == "seven" {
                inteiro(7)
            } else {
                let ausente = c[k].is_null();
                let falha = || {
                    let mut e = if ausente {
                        erro(
                            "missing-calendar-input",
                            &format!(
                                "Premissa necessária da convenção orçamentária não informada: {k}."
                            ),
                        )
                    } else {
                        erro(
                            "invalid-calendar",
                            &format!(
                                "A premissa necessária da convenção orçamentária deve ser positiva: {k}."
                            ),
                        )
                    };
                    e["dependency"] = json!(k);
                    e
                };
                if ausente {
                    return Err(falha());
                }
                let x = self.carregar(&c[k], false)?;
                if x <= inteiro(0) {
                    return Err(falha());
                }
                x
            };
            fatores.push((fator, dividir))
        }
        let mut x = valor.clone();
        for (q, dividir) in fatores {
            x = self.produto(&x, &q, dividir)?
        }
        Ok(
            json!({"status":"ready","value":fr(&x),"sourcePeriod":de,"targetPeriod":para,"basis":BASE}),
        )
    }
    fn dias(&self, c: &Json) -> Calculo {
        let w = self.carregar(&c[SEMANA], false)?;
        self.comparar(&w, &inteiro(7))?;
        let m = self.carregar(&c[MES], false)?;
        if w < inteiro(0) || w > inteiro(7) || m <= inteiro(0) {
            return Err(erro(
                "invalid-calendar",
                "Calendário inválido: dias por semana devem estar entre 0 e 7 e dias por mês devem ser positivos.",
            ));
        }
        self.produto(&self.produto(&w, &m, false)?, &inteiro(7), true)
    }
    fn efetivos(&self, c: &Json, dias: &Q) -> Calculo {
        self.carregar(&fr(dias), false)?;
        let perda = self.carregar(&c[PERDAS], false)?;
        self.comparar(&perda, dias)?;
        if perda < inteiro(0) || &perda > dias {
            return Err(erro(
                "invalid-calendar",
                "Dias programados e perdas devem ser não negativos; perdas não podem exceder dias programados.",
            ));
        }
        if self.excede(&(dias.denom() * perda.denom())) {
            return Err(limite("produto a.d * b.d"));
        }
        Ok(dias - perda)
    }
    fn horas(&self, c: &Json, dias: &Q) -> Calculo {
        let h = self.carregar(&c[HORAS], false)?;
        self.comparar(&h, &inteiro(24))?;
        if h <= inteiro(0) || h > inteiro(24) {
            return Err(erro(
                "invalid-calendar",
                "Disponibilidade inválida: dias e perdas não negativos, perdas até os dias programados e jornada maior que 0 e até 24 horas.",
            ));
        }
        self.produto(dias, &h, false)
    }
    fn taxa(&self, mes: &Json, n: &Q, unidade: &str) -> Json {
        let falhou = |e: Json| dependencia("calculation-unavailable", None, &e);
        if let Err(e) = self.carregar(&fr(n), false) {
            return falhou(e);
        }
        if n <= &inteiro(0) {
            return indisponivel(
                "non-positive-availability",
                None,
                "Disponibilidade mensal deve ser positiva para calcular este indicador.",
                &Json::Null,
                &fr(n),
            );
        }
        // Uma jornada ausente ou nula tem precedência sobre a conversão do total do mês.
        let valor = match self.carregar(&mes["value"], true) {
            Ok(q) => q,
            Err(e) => return falhou(e),
        };
        match self.produto(&valor, n, true) {
            Err(e) => falhou(e),
            Ok(q) => {
                json!({"status":"ready","unit":unidade,"amountPeriod":"month","sourceAmount":fr(&valor),"denominator":fr(n),"value":fr(&q)})
            }
        }
    }
    fn trabalho(&self, c: &Json, mes: &Json) -> (Json, Json) {
        let ambos = |x: Json| (x.clone(), x);
        let calendario = |k: &str, e: &Json| dependencia("calendar-unavailable", Some(k), e);
        if mes["status"] != "ready" {
            return ambos(dependencia("source-unavailable", Some("perMonth"), mes));
        }
        for k in [MES, SEMANA, PERDAS] {
            if c[k].is_null() {
                return ambos(falta(k));
            }
        }
        let previstos = match self.dias(c) {
            Ok(q) => q,
            Err(e) => return ambos(calendario("scheduledWorkingDaysPerMonth", &e)),
        };
        let dias = match self.efetivos(c, &previstos) {
            Ok(q) => q,
            Err(e) => return ambos(calendario("effectiveWorkingDaysPerMonth", &e)),
        };
        let diaria = self.taxa(mes, &dias, "BRL/working-day");
        let hora = if c[HORAS].is_null() {
            falta(HORAS)
        } else {
            match self.horas(c, &dias) {
                Ok(q) => self.taxa(mes, &q, "BRL/connected-hour"),
                Err(e) => calendario("connectedHoursPerMonth", &e),
            }
        };
        (diaria, hora)
    }
}

pub(super) fn calcular(a: &Json) -> Json {
    let v = &a[0];
    let recusar = |code: &str, m: &str, origem: &Json| json!({"status":"unavailable","code":code,"reason":m,"source":origem});
    let rejeitar = |m: &str| recusar("unsupported-input", m, &Json::Null);
    let p = match orcamento(&a[1]) {
        Ok((tamanho, digitos)) => Politica { tamanho, digitos },
        Err(m) => return recusar("invalid-budget", &m, &Json::Null),
    };
    if !v.is_object() && !v.is_array() {
        return rejeitar("Input deve ser um objeto não nulo.");
    }
    if v["currency"] != "BRL" {
        return rejeitar("Moeda suportada é apenas BRL.");
    }
    if v["sourceBasis"] != BASE {
        return rejeitar("Base de origem suportada é apenas budget-calendar-period.");
    }
    let c = &v["calendar"];
    let de = v["sourcePeriod"].as_str().unwrap_or_default();
    let origem = || -> Calculo {
        if c["kind"] != "budget" {
            return Err(erro(
                "unsupported-calendar",
                "A conversão exige calendário orçamentário; competências reais precisam de regra própria.",
            ));
        }
        if !matches!(de, "day" | "week" | "month" | "year") {
            return Err(erro(
                "invalid-period",
                "Período não reconhecido: use dia de calendário, semana, mês ou ano.",
            ));
        }
        p.carregar(&v["amount"], true)
    };
    let valor = match origem() {
        Ok(q) => q,
        Err(e) => {
            return recusar(
                "source-unavailable",
                e["reason"].as_str().unwrap_or(LIMITE),
                &e,
            );
        }
    };
    let converter = |para: &str| p.converter(&valor, de, para, c).unwrap_or_else(|e| e);
    let mes = converter("month");
    let (dia, hora) = p.trabalho(c, &mes);
    json!({"status":"conditional","currency":"BRL","sourceBasis":BASE,"source":converter(de),"financialAssessment":"not-evaluated","perMonth":mes,"perWeek":converter("week"),"perYear":converter("year"),"perWorkingDay":dia,"perConnectedHour":hora})
}

/// Aritmética de planejamento. Mantém a precedência de falhas e verifica os produtos antes da redução.
pub(super) fn operar(l: &Json, op: &str, a: &Json, b: &Json) -> Result<Json, Json> {
    if a["status"] == "unavailable" {
        return Err(a.clone());
    }
    if b["status"] == "unavailable" {
        return Err(b.clone());
    }
    let (tamanho, digitos) = orcamento(l).map_err(|m| erro("invalid-budget", &m))?;
    let p = Politica { tamanho, digitos };
    let produto = matches!(op, "multiply" | "divide");
    if !produto && !matches!(op, "add" | "subtract") {
        return Err(erro(
            "invalid-operation",
            "Operação inválida: somente multiply e divide são suportadas.",
        ));
    }
    let x = p.carregar(&a["value"], produto)?;
    let y = p.carregar(&b["value"], produto).map_err(|mut e| {
        if let Some(t) = e["reason"].as_str() {
            e["reason"] = json!(t.replace("esquerdo", "direito"))
        }
        e
    })?;
    let q = if produto {
        p.produto(&x, &y, op == "divide")?
    } else {
        let n = x.numer() * y.denom();
        let m = y.numer() * x.denom();
        let d = x.denom() * y.denom();
        if p.excede(&n) {
            return Err(limite("produto a.n * b.d"));
        }
        if p.excede(&m) {
            return Err(limite("produto b.n * a.d"));
        }
        if p.excede(&d) {
            return Err(limite("produto a.d * b.d"));
        }
        let soma = if op == "add" { n + m } else { n - m };
        if p.excede(&soma) {
            return Err(limite("overflow na soma de magnitudes"));
        }
        Q::new(soma, d)
    };
    Ok(estado(Ok(q)))
}

pub(super) fn ler_racional(v: &Json, produto: bool, tamanho: u64, digitos: u64) -> Calculo {
    Politica { tamanho, digitos }.carregar(v, produto)
}
