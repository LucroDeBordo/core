//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Gestão, incidências e limites por dados. Os valores decimais trafegam em texto.
use super::*;
type Valor = Result<Q, String>;
fn positivo(n: Q) -> Q {
    n.max(inteiro(0))
}
fn dez(n: usize) -> BigInt {
    BigInt::from(10).pow(n as u32)
}
fn arredondar(v: Q) -> Q {
    let n = (v * inteiro(100) + Q::new(1.into(), 2.into())).floor();
    n / inteiro(100)
}
fn parte(v: &Q, taxa: &Q) -> Q {
    arredondar(v * taxa / inteiro(100))
}
fn ler(v: &Json) -> Valor {
    let texto = v.as_str().ok_or("Decimal inválido.")?;
    let erro = || format!("[DecimalError] Invalid argument: {texto}");
    let s = texto.strip_prefix(['+', '-']).unwrap_or(texto);
    let (mantissa, expoente) = s.split_once(['e', 'E']).unwrap_or((s, "0"));
    let exp = expoente.parse::<i64>().map_err(|_| erro())?;
    let (a, b) = mantissa.split_once('.').unwrap_or((mantissa, ""));
    if a.is_empty() && b.is_empty() || !a.bytes().chain(b.bytes()).all(|c| c.is_ascii_digit()) {
        return Err(erro());
    }
    if a.len() + b.len() > 4096 || exp.unsigned_abs() > 4096 {
        return Err(LIMITE.into());
    }
    let escala = b.len() as i64 - exp;
    let mut n = format!("{a}{b}").parse::<BigInt>().map_err(|_| erro())?;
    if texto.starts_with('-') {
        n = -n
    }
    let fator = dez(escala.unsigned_abs() as usize);
    Ok(if escala < 0 {
        Q::from_integer(n * fator)
    } else {
        Q::new(n, fator)
    })
}
/// Decimal.js exibe expoentes fora da faixa -6..20. Arredondamento de empate para longe de zero.
fn texto(q: &Q, precisao: usize) -> String {
    if q == &inteiro(0) {
        return "0".into();
    }
    let n = BigInt::from(q.numer().magnitude().clone());
    let d = q.denom();
    let mut e = n.to_string().len() as i64 - d.to_string().len() as i64;
    let abaixo = if e >= 0 {
        n < d * dez(e as usize)
    } else {
        &n * dez((-e) as usize) < *d
    };
    if abaixo {
        e -= 1
    }
    let escala = precisao as i64 - e - 1;
    let (a, b) = if escala >= 0 {
        (n * dez(escala as usize), d.clone())
    } else {
        (n, d * dez((-escala) as usize))
    };
    let mut s = ((a + &b / BigInt::from(2)) / b).to_string();
    if s.len() > precisao {
        e += 1
    }
    s.truncate(s.trim_end_matches('0').len());
    if !(-6..=20).contains(&e) {
        if s.len() > 1 {
            s.insert(1, '.')
        }
        s.push_str(&format!("e{e:+}"))
    } else if e < 0 {
        s = format!("0.{}{s}", "0".repeat((-e - 1) as usize))
    } else {
        let pos = (e + 1) as usize;
        if pos < s.len() {
            s.insert(pos, '.')
        } else {
            s.push_str(&"0".repeat(pos - s.len()))
        }
    }
    if q < &inteiro(0) {
        s.insert(0, '-')
    }
    s
}
fn valor(v: &Q) -> Json {
    json!(texto(v, 48))
}
fn moeda_br(v: &Q) -> String {
    format!("R$ {}", moeda(v))
}
fn numero_g(v: &Json, label: &str) -> Valor {
    let t = v.as_str().unwrap_or("");
    let (a, b) = t.split_once([',', '.']).unwrap_or((t, ""));
    if a.len() <= 13 && b.len() <= 2 {
        if let Some(q) = decimal(t, if t.contains(',') { ',' } else { '.' }) {
            return Ok(q);
        }
    }
    Err(format!(
        "Revise {label}. Use valores positivos ou zero, sem separador de milhar."
    ))
}
fn combinar(v: &Json, p: &Json, w: &Json, nome: &str) -> Valor {
    let vazio = |x: &Json| x.is_null() || x == "";
    if vazio(p) {
        return numero_g(v, nome);
    }
    if vazio(w) {
        return Err(
            "Consulte o mínimo ou selecione a referência documentada antes de usar proporções."
                .into(),
        );
    }
    let base = if vazio(v) {
        inteiro(0)
    } else {
        numero_g(v, nome)?
    };
    Ok(base + parte(&ler(w)?, &numero_g(p, nome)?))
}
fn cents(n: i64) -> Q {
    inteiro(n) / inteiro(100)
}
fn irpf(renda: &Q, deducao: &Q) -> (Json, Q, String) {
    let base = positivo(renda - deducao);
    let (taxa, abatimento) = if base <= cents(242880) {
        (0, 0)
    } else if base <= cents(282665) {
        (750, 18216)
    } else if base <= cents(375105) {
        (1500, 39416)
    } else if base <= cents(466468) {
        (2250, 67549)
    } else {
        (2750, 90873)
    };
    let bruto = positivo(parte(&base, &cents(taxa)) - cents(abatimento));
    let teto = if renda <= &inteiro(5000) {
        cents(31289)
    } else if renda <= &inteiro(7350) {
        positivo(arredondar(
            cents(97862) - renda * inteiro(133145) / inteiro(1000000),
        ))
    } else {
        inteiro(0)
    };
    let reducao = bruto.clone().min(teto);
    let devido = &bruto - &reducao;
    let nota = format!(
        "Base {} × {}% − {} = {}. Redução de {}.",
        moeda_br(&base),
        texto(&cents(taxa), 48),
        moeda_br(&cents(abatimento)),
        moeda_br(&bruto),
        moeda_br(&reducao)
    );
    let num = |c: i64| {
        if c % 100 == 0 {
            json!(c / 100)
        } else {
            json!(c as f64 / 100.0)
        }
    };
    (
        json!({"base":valor(&base),"rate":num(taxa),"offset":num(abatimento),"gross":valor(&bruto),"reduction":valor(&reducao),"due":valor(&devido)}),
        devido,
        nota,
    )
}

fn avaliar(p: &Json, w: &Json) -> Resultado {
    let campo = |k: &str| p[k].as_str().unwrap_or("");
    let val = |k: &str, n: &str| combinar(&p[k], &p[format!("{k}Pct")], w, n);
    let taxa = |k: &str, n: &str| -> Valor {
        let v = numero_g(&p[k], n)?;
        if v > inteiro(100) {
            return Err(format!("{n} deve ficar entre 0 e 100%."));
        }
        Ok(v)
    };
    let meses = |k: &str, n: &str, max: i64| -> Valor {
        let v = numero_g(&p[k], n)?;
        if !v.is_integer() || v < inteiro(1) || v > inteiro(max) {
            return Err(format!("{n} exige entre 1 e {max} meses inteiros."));
        }
        Ok(v)
    };
    let receita = val("revenue", "receita")?;
    let custos = val("costs", "custos")?;
    let compromissos = val("commitments", "compromissos adicionais")?;
    let antes = receita - &custos - &compromissos;
    let mut linhas: Vec<(&str, Q)> = vec![];
    let mut notas: Vec<String> = vec![];
    let (regime, social) = (campo("regime"), campo("social"));
    if !matches!(
        regime,
        "none" | "manual" | "pf" | "mei" | "cargo" | "sn" | "real" | "presumed"
    ) {
        return Err("Escolha como tratar os tributos.".into());
    }
    if !matches!(social, "none" | "normal" | "simple" | "custom") {
        return Err("Escolha como tratar o INSS.".into());
    }
    let mei = matches!(regime, "mei" | "cargo");
    if (!matches!(regime, "none" | "manual") || matches!(social, "simple" | "normal"))
        && !(campo("month").starts_with("2026-") && crate::arquivo::competencia(campo("month")))
    {
        return Err("Regras padronizadas apenas para competências de 2026. Informe o mês ou use valores personalizados.".into());
    }
    if mei && social != "none" {
        return Err("O DAS já inclui INSS. Retire a segunda contribuição ou revise as atividades separadamente.".into());
    }
    let mut impostos = inteiro(0);
    let mut ir = inteiro(0);
    match regime {
        "pf" => {
            if !matches!(campo("deduction"), "simple" | "legal") {
                return Err("Escolha a dedução do IRPF.".into());
            }
            let renda = val("income", "rendimentos tributáveis")?;
            let deducao = if campo("deduction") == "simple" {
                cents(60720)
            } else {
                val("deduct", "deduções legais")?
            };
            let (_, devido, nota) = irpf(&renda, &deducao);
            ir = devido;
            notas.push(nota)
        }
        "mei" | "cargo" => {
            let extra = match campo("incidence") {
                "both" => 6,
                "iss" => 5,
                "icms" => 1,
                "neither" => 0,
                _ => return Err("Informe a incidência de ISS e ICMS.".into()),
            };
            impostos = parte(
                &inteiro(1621),
                &inteiro(if regime == "cargo" { 12 } else { 5 }),
            ) + inteiro(extra);
            notas.push("DAS com INSS incluído. O IR pessoal deve ser avaliado à parte.".into())
        }
        "sn" => {
            impostos = parte(
                &val("base", "receita segregada")?,
                &taxa("effective", "Alíquota efetiva")?,
            )
        }
        "real" | "presumed" => {
            let base = val("base", "base fiscal")?;
            let periodo = meses("span", "Período fiscal", 12)?;
            if regime == "presumed" && periodo != inteiro(3) {
                return Err("Para lucro presumido informe o trimestre completo. Em períodos especiais use o modo manual.".into());
            }
            ir = arredondar(
                (&base * cents(15) + positivo(&base - &periodo * inteiro(20000)) * cents(10))
                    / periodo,
            )
        }
        "manual" => ir = val("manual", "IR mensal apurado")?,
        _ => {}
    }
    if campo("additional") == "yes" {
        impostos += val("other", "demais tributos")?
    }
    if mei || regime == "sn" || campo("additional") == "yes" {
        let pago = val("taxCovered", "tributos já cobertos")?;
        if pago > impostos {
            return Err("Tributos já cobertos superam a estimativa. Confira o período.".into());
        }
        linhas.push(("Tributos adicionais sem IR separado", impostos - pago))
    }
    let mut exposicao = inteiro(0);
    if matches!(regime, "pf" | "manual" | "real" | "presumed") {
        let liquido = positivo(&ir - val("irCovered", "IR retido ou já reservado")?);
        let modo = campo("mode");
        let direto = match modo {
            "full" => liquido.clone(),
            "skip" => inteiro(0),
            "hybrid" => parte(&liquido, &taxa("direct", "Parcela direta")?),
            _ => return Err("Escolha a cobertura do IR.".into()),
        };
        exposicao = &liquido - &direto;
        linhas.push(("IR provisionado diretamente", direto));
        if modo == "hybrid" {
            let reserva = parte(&exposicao, &taxa("buffer", "Reserva do restante")?);
            exposicao -= &reserva;
            linhas.push(("Reserva complementar de IR", reserva))
        }
        notas.push(format!("IR estimado {} antes das coberturas. Necessidade líquida {}. Retenções excedentes não geram crédito nesta simulação.",moeda_br(&ir),moeda_br(&liquido)))
    }
    if social != "none" {
        let adicional = match social {
            "normal" => {
                let base = val("socialBase", "salário de contribuição")?;
                if base < inteiro(1621) || base > cents(847555) {
                    return Err("Base do INSS fora de R$ 1.621,00 a R$ 8.475,55.".into());
                }
                parte(&base, &inteiro(20))
            }
            "custom" => val("socialAmount", "INSS")?,
            _ => parte(&inteiro(1621), &inteiro(11)),
        };
        linhas.push((
            "INSS adicional",
            positivo(adicional - val("socialCovered", "INSS já coberto")?),
        ))
    }
    for (k, n) in [
        ("life", "Seguro de vida"),
        ("accident", "Acidentes pessoais"),
        ("pension", "Aposentadoria"),
        ("risk", "Imprevisto específico"),
    ] {
        if p[format!("{k}On")] != "yes" {
            continue;
        }
        if k == "risk" && aparar(campo("reason")).is_empty() {
            return Err("Descreva o risco que o fundo ou a apólice ainda não cobre.".into());
        }
        linhas.push((n, val(k, n)?))
    }
    let mut alvo = inteiro(0);
    let mut lacuna = inteiro(0);
    let mut ideal = inteiro(0);
    let mut sugestao = inteiro(0);
    if campo("fund") == "yes" {
        let essencial = val("essential", "despesas essenciais")?;
        if essencial > custos + compromissos {
            return Err("A parcela essencial supera custos e compromissos. Confira a base.".into());
        }
        alvo = essencial * meses("duration", "Cobertura", 600)?;
        lacuna = positivo(&alvo - val("saved", "fundo constituído")?);
        ideal = arredondar(&lacuna / meses("deadline", "Prazo", 600)?);
        let capacidade = linhas.iter().fold(antes.clone(), |n, (_, v)| n - v);
        sugestao = ideal.clone().min(positivo(capacidade - &exposicao));
        linhas.push((
            "Fundo de continuidade",
            if campo("override") == "yes" {
                val("deposit", "aporte escolhido")?
            } else {
                sugestao.clone()
            },
        ))
    }
    let total = linhas.iter().fold(inteiro(0), |n, (_, v)| n + v);
    let itens = linhas
        .iter()
        .map(|(nome, v)| json!([nome, valor(v)]))
        .collect::<Vec<_>>();
    Ok(
        json!({"before":valor(&antes),"rows":itens,"notes":notas,"ir":valor(&ir),"exposure":valor(&exposicao),"total":valor(&total),"target":valor(&alvo),"gap":valor(&lacuna),"ideal":valor(&ideal),"suggested":valor(&sugestao),"free":valor(&(antes-total))}),
    )
}
fn argumento(v: Option<&Json>) -> Valor {
    match v {
        None => Err("[DecimalError] Invalid argument: undefined".into()),
        Some(Json::Null) => Err("[DecimalError] Invalid argument: null".into()),
        Some(x) => ler(x),
    }
}
fn limites(a: &Json) -> Resultado {
    dados::propriedade(a.get(2), "gt")?;
    let custo = ler(&a[0])?;
    let meta = ler(&a[1])?;
    let f = ler(&a[2])?;
    if f <= inteiro(0) || f > inteiro(1) {
        return Ok(Json::Null);
    }
    let teto = |x: Q| (x * inteiro(100)).ceil() / inteiro(100);
    let unidade = |base: &Json| -> Result<Option<[Q; 2]>, String> {
        if base.is_null() {
            return Ok(None);
        }
        let d = ler(base)?;
        if d <= inteiro(0) {
            return Ok(None);
        }
        let div = &f * d;
        Ok(Some([teto(&custo / &div), teto((&custo + &meta) / div)]))
    };
    let km = unidade(&a[3])?;
    let hora = unidade(&a[4])?;
    let viagem = unidade(&a[5])?;
    if km.is_some() && hora.is_some() {
        dados::propriedade(a.get(6), "gt")?;
        if ler(&a[6])? > inteiro(0) {
            dados::propriedade(a.get(7), "gt")?
        }
    }
    let ciclo = match (&km, &hora) {
        (Some(x), Some(y)) if !a[6].is_null() && !a[7].is_null() => {
            let comprimento = ler(&a[6])?;
            let tempo = ler(&a[7])?;
            if comprimento > inteiro(0) && tempo > inteiro(0) {
                Some(std::array::from_fn(|i| {
                    teto((&x[i] * &comprimento).max(&y[i] * &tempo / inteiro(60)))
                }))
            } else {
                None
            }
        }
        _ => None,
    };
    let par = |u: Option<[Q; 2]>| u.map(|v| v.map(|x| texto(&x, 280)));
    Ok(json!({"km":par(km),"hour":par(hora),"ride":par(viagem),"cycle":par(ciclo)}))
}

pub(super) fn executar(nome: &str, a: &Json) -> Resultado {
    let rotulo = |v: &Json| v.as_str().unwrap_or("undefined").to_owned();
    match nome {
        "money" => {
            if a.get(0) == Some(&Json::Null) {
                dados::propriedade(a.get(0), "toFixed")?
            }
            Ok(json!(moeda_br(&argumento(a.get(0))?)))
        }
        "numberOf" => Ok(valor(&numero_g(&a[0], &rotulo(&a[1]))?)),
        "combined" => Ok(valor(&combinar(&a[0], &a[1], &a[2], &rotulo(&a[3]))?)),
        "evaluate" => {
            dados::propriedade(a.get(0), "revenue")?;
            avaliar(&a[0], &a[1])
        }
        "irpf" => {
            if a.get(0) == Some(&Json::Null) && a.get(1).is_some() {
                dados::propriedade(a.get(0), "minus")?
            }
            if a.get(1).is_none() {
                argumento(None)?;
            }
            Ok(irpf(&argumento(a.get(0))?, &argumento(a.get(1))?).0)
        }
        "decimalRelatorio" => {
            Ok(json!({"precision":280,"valor":texto(&argumento(a.get(0))?,8192)}))
        }
        "exact" => {
            dados::propriedade(a.get(0), "numerator")?;
            let x = argumento(a[0].get("numerator"))?;
            let y = argumento(a[0].get("denominator"))?;
            if y == inteiro(0) {
                return Ok(json!(if x == inteiro(0) {
                    "NaN"
                } else if x < inteiro(0) {
                    "-Infinity"
                } else {
                    "Infinity"
                }));
            }
            Ok(json!(texto(&(x / y), 280)))
        }
        "read" => {
            dados::propriedade(a.get(0), "trim")?;
            let t = a[0].as_str().ok_or("e.trim is not a function")?;
            Ok(json!(if t.encode_utf16().count() <= 128 {
                decimal(aparar(t), ',')
                    .filter(|x| x > &inteiro(0))
                    .map(|v| texto(&v, 280))
            } else {
                None
            }))
        }
        "thresholds" => limites(a),
        _ => Err("Operação desconhecida.".into()),
    }
}
