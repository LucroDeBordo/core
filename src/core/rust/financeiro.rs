//! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com> · github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Projeção em frações exatas. Diagnósticos financeiros integram a resposta de domínio.
use super::{BigInt, Json, Q, Resultado, inteiro, json, numero};

const LIMITE: &str = "Fora do orçamento nativo.";
type Calculo = Result<Q, Json>;
#[path = "dados.rs"]
mod dados;
#[path = "fluxos.rs"]
pub(crate) mod fluxos;
#[path = "gestao.rs"]
mod gestao;
#[path = "modulos.rs"]
mod modulos;
#[path = "projecao.rs"]
pub(super) mod projecao;
#[path = "simulacao.rs"]
mod simulacao;
#[path = "taxas.rs"]
mod taxas;
#[path = "veiculo.rs"]
pub(super) mod veiculo;

/// Conserva a distinção entre indisponibilidade e valor explicitamente zero.
fn falha(m: &str) -> Json {
    json!({"status":"unavailable","reason":m})
}
/// Lê apenas uma fração de tamanho controlado, sem permitir denominador zero.
fn racional(v: &Json) -> Calculo {
    let ler = |k: &str| {
        v[k].as_str()
            .filter(|s| s.len() <= 256)
            .and_then(|s| s.parse::<BigInt>().ok())
    };
    match (ler("numerator"), ler("denominator")) {
        (Some(a), Some(b)) if b > 0.into() => Ok(Q::new(a, b)),
        _ => Err(falha(LIMITE)),
    }
}
/// Representação JSON normalizada e sem conversão binária intermediária.
fn fr(q: &Q) -> Json {
    json!({"numerator":q.numer().to_string(),"denominator":q.denom().to_string()})
}
/// Extrai o valor ou propaga a falha original do primeiro operando ausente.
fn metrica(v: &Json) -> Calculo {
    if v["status"] == "ready" {
        racional(&v["value"])
    } else {
        Err(v.clone())
    }
}
/// Reconstrói o estado da API pública.
fn estado(q: Calculo) -> Json {
    match q {
        Ok(n) => json!({"status":"ready","value":fr(&n)}),
        Err(e) => e,
    }
}
/// Lê decimal textual limitado a 128 bytes, em moeda local ou em parâmetro canônico.
fn decimal(s: &str, sep: char) -> Option<Q> {
    if s.len() > 128 {
        return None;
    }
    let (a, b) = match s.split_once(sep) {
        Some((_, "")) => return None,
        Some(x) => x,
        None => (s, ""),
    };
    if a.is_empty() || !a.bytes().chain(b.bytes()).all(|c| c.is_ascii_digit()) {
        return None;
    }
    Some(Q::new(
        format!("{a}{b}").parse().ok()?,
        BigInt::from(10).pow(b.len() as u32),
    ))
}
/// Reproduz parseSimulationInput e o diagnóstico do campo correspondente.
fn valor(v: &Json, label: &str) -> Calculo {
    let s = v.as_str().unwrap_or_default();
    let erro = |motivo: &str| falha(&format!("{label} — {motivo}"));
    if aparar(s).is_empty() {
        return Err(erro("Valor ainda não informado."));
    }
    let x = (s.encode_utf16().count() <= 128)
        .then(|| decimal(aparar(s), ','))
        .flatten()
        .ok_or_else(|| erro("Use um número com vírgula decimal, sem separador de milhar."))?;
    if label == "Distância mensal total (km)" && x == inteiro(0) {
        return Err(erro("Valor abaixo do mínimo permitido."));
    }
    if label == "Alíquota simulada" && x > inteiro(100) {
        return Err(erro("Valor acima do máximo permitido."));
    }
    Ok(x)
}
/// Arredonda só a apresentação em centavos e agrupa a parte inteira em pt-BR.
fn moeda(q: &Q) -> String {
    formatar(q, 2)
}
fn formatar(q: &Q, casas: usize) -> String {
    let negativo = q < &inteiro(0);
    let abs = if negativo { -q } else { q.clone() };
    let centavos = (abs * Q::from_integer(BigInt::from(10).pow(casas as u32))
        + Q::new(1.into(), 2.into()))
    .to_integer();
    let s = format!("{centavos:0width$}", width = casas + 1);
    let (a, b) = s.split_at(s.len() - casas);
    let mut texto = if negativo {
        "-".to_string()
    } else {
        String::new()
    };
    for (i, c) in a.chars().enumerate() {
        if i > 0 && (a.len() - i) % 3 == 0 {
            texto.push('.')
        }
        texto.push(c)
    }
    format!("{texto},{b}")
}
/// Valida a oferta e separa parcela fixa de parcela proporcional sem dupla incidência.
pub(super) fn pacto(v: &Json) -> Option<(Q, Q)> {
    if v.as_object()?.len() != 2 {
        return None;
    }
    let s = v["value"].as_str()?;
    if s.contains('.') || s.split_once(',').is_some_and(|(_, b)| b.len() > 2) {
        return None;
    }
    let x = numero(&v["value"], 12)?;
    if x <= inteiro(0) {
        return None;
    }
    match v["mode"].as_str()? {
        "amount" => Some((x, inteiro(0))),
        "percent" if x <= inteiro(100) => Some((inteiro(0), x / inteiro(100))),
        _ => None,
    }
}
/// O valor fixo independe de existir uma base percentual.
fn previa(a: &Json) -> Option<String> {
    let (fixa, taxa) = pacto(&a[1])?;
    if taxa == inteiro(0) {
        return Some(moeda(&fixa));
    }
    Some(moeda(&(decimal(a[0].as_str()?, ',')? * taxa)))
}
const EXTRAS: [(&str, &str); 3] = [
    ("initial-preparation", "Preparação ou regularização inicial"),
    ("specific-repairs", "Reparos específicos"),
    ("occurrences", "Outras ocorrências não recorrentes"),
];

fn aparar(s: &str) -> &str {
    s.trim_matches(|c: char| c == '\u{feff}' || c.is_whitespace() && c != '\u{85}')
}
/// Os componentes brutos conservam seu estado, inclusive quando a cobertura é inválida.
fn detalhar(item: &Json, nome: &str) -> (Calculo, Calculo, Calculo) {
    let bruto = valor(&item["amount"], &format!("{nome} — valor previsto"));
    let coberto = valor(&item["covered"], &format!("{nome} — valor já coberto"));
    let liquido = if aparar(item["basis"].as_str().unwrap_or("")).is_empty() {
        Err(falha(&format!(
            "{nome} — descreva o orçamento, comprovante ou hipótese do valor."
        )))
    } else {
        match (&bruto, &coberto) {
            (Err(e), _) | (_, Err(e)) => Err(e.clone()),
            (Ok(b), Ok(c)) if c > b => Err(falha(&format!(
                "{nome} — a parte já coberta supera o valor previsto."
            ))),
            (Ok(b), Ok(c)) => Ok(b - c),
        }
    };
    (bruto, coberto, liquido)
}
fn extraordinarias(outro: &Json, itens: &Json) -> Calculo {
    let mut total = valor(outro, "Despesas extraordinárias")?;
    for (chave, nome) in EXTRAS {
        let item = &itens[chave];
        if item["enabled"] == true {
            total += detalhar(item, nome).2?;
        }
    }
    Ok(total)
}
fn extra(d: &Json, mes: &str) -> Calculo {
    if d["excludedGroups"]["extraordinary"] == true {
        return Ok(inteiro(0));
    }
    extraordinarias(&d["extraordinary"], &d["extraordinaryByMonth"][mes])
}
/// Os encargos excluídos não dependem do conteúdo do rascunho.
fn encargos(d: &Json) -> Calculo {
    if d["excludedGroups"]["fixedTaxes"] == true {
        Ok(inteiro(0))
    } else {
        valor(&d["fixedTaxes"], "Encargos fixos adicionais")
    }
}
/// A projeção requer a hipótese explícita de receita.
fn receita(d: &Json) -> Calculo {
    if d["assumption"]
        .as_str()
        .unwrap_or_default()
        .trim()
        .is_empty()
    {
        Err(falha("Descreva como estimou o repasse mensal."))
    } else {
        valor(&d["revenue"], "Repasse mensal")
    }
}
/// Calcula as deduções sobre o repasse bruto e depois o resultado líquido.
fn financeiro(
    id: &Json,
    periodo: &Json,
    b: &Q,
    custo: &Q,
    q: &Q,
    t: &Q,
    fixa: &Q,
    taxa: &Q,
) -> Json {
    let dizimo = b * q;
    let imposto = b * t;
    let oferta = fixa + b * taxa;
    let total = custo + &dizimo + &imposto + &oferta;
    let lucro = b - &total;
    let margem = if b == &inteiro(0) {
        json!({"status":"unavailable","code":"zero-revenue","reason":"Margem indefinida para receita zero.","calculation":null})
    } else {
        estado(Ok(&lucro / b))
    };
    json!({"status":"ready","kind":"projection","contextId":id,"period":periodo,"financialAssessment":"not-evaluated",
        "value":{"operatingCost":fr(custo),"tithe":fr(&dizimo),"receiptTax":fr(&imposto),"plannedTotalCost":fr(&total),
        "netProfit":fr(&lucro),"remainingRevenueFactor":fr(&(inteiro(1)-q-t-taxa)),"margin":margem}})
}
fn orcamento(v: &Json) -> Result<(u64, u64), String> {
    if !(v.is_object() || v.is_array()) {
        return Err("Orçamento inválido: limits ausente ou não objeto.".into());
    }
    let ler = |k: &str| {
        v[k].as_u64()
            .filter(|&n| n > 0 && n <= 9_007_199_254_740_991)
            .ok_or_else(|| format!("Orçamento inválido: {k} não é inteiro positivo seguro."))
    };
    Ok((ler("maxInputLength")?, ler("maxDigits")?))
}
/// Opera sobre entradas normalizadas do contrato, rejeitando orçamentos incompatíveis.
fn direto(a: &Json, projecao: bool) -> Result<Json, Json> {
    let v = &a[0];
    let erro = |code: &str, reason: &str, key: Option<&str>| {
        let mut e = json!({"status":"unavailable","code":code,"reason":reason,"calculation":null});
        e[if projecao { "field" } else { "component" }] = json!(key);
        e
    };
    if let Err(m) = orcamento(&a[1]) {
        return Err(erro("invalid-budget", &m, None));
    }
    if !v.is_object() && !v.is_array() {
        return Err(if projecao {
            erro(
                "invalid-input",
                "Entrada deve ser um objeto de projeção.",
                None,
            )
        } else {
            erro(
                "invalid-cost",
                "Componentes de custo são obrigatórios.",
                None,
            )
        });
    }
    if projecao {
        if v["kind"] != "projection" {
            return Err(erro(
                "unsupported-kind",
                "Somente projeções são aceitas; resultado real exige apuração própria.",
                None,
            ));
        }
        if v["contextId"]
            .as_str()
            .unwrap_or_default()
            .trim()
            .is_empty()
            || !matches!(
                v["period"].as_str(),
                Some("day" | "week" | "month" | "year")
            )
        {
            return Err(erro(
                "invalid-input",
                "Contexto e período explícitos são obrigatórios.",
                None,
            ));
        }
    }
    let diagnostico = |e: Json, key: Option<&str>| {
        let mut r = erro(
            "calculation-unavailable",
            e["reason"].as_str().unwrap_or(LIMITE),
            key,
        );
        r["calculation"] = e;
        r
    };
    let (tamanho, digitos) = orcamento(&a[1]).map_err(|m| erro("invalid-budget", &m, None))?;
    let custos = [
        "fixedCosts",
        "usageCosts",
        "extraordinaryCosts",
        "fixedTaxes",
    ];
    let mut dados = json!({});
    let campos = if projecao {
        vec![
            "creditedRevenue",
            "fixedCosts",
            "usageCosts",
            "extraordinaryCosts",
            "fixedTaxes",
            "titheRate",
            "revenueTaxRate",
        ]
    } else {
        custos.to_vec()
    };
    for k in campos {
        let q = taxas::ler_racional(&v[k], projecao, tamanho, digitos)
            .map_err(|e| diagnostico(e, Some(k)))?;
        if q < inteiro(0) {
            return Err(if projecao {
                erro(
                    "invalid-input",
                    "Entradas financeiras devem ser não negativas.",
                    Some(k),
                )
            } else {
                erro(
                    "invalid-cost",
                    "Componente de custo deve ser não negativo.",
                    Some(k),
                )
            });
        }
        dados[k] = estado(Ok(q));
    }
    let op = |k: &str, x: &Json, y: &Json, campo: Option<&str>| {
        taxas::operar(&a[1], k, x, y).map_err(|e| diagnostico(e, campo))
    };
    let mut custo = estado(Ok(inteiro(0)));
    for k in custos {
        custo = op("add", &custo, &dados[k], Some(k))?
    }
    if !projecao {
        custo["costAdmission"] = json!("not-evaluated");
        return Ok(custo);
    }
    let rev = &dados["creditedRevenue"];
    let tit = &dados["titheRate"];
    let taxa = &dados["revenueTaxRate"];
    let dizimo = op("multiply", rev, tit, Some("titheRate"))?;
    let imposto = op("multiply", rev, taxa, Some("revenueTaxRate"))?;
    let restante = op("subtract", &estado(Ok(inteiro(1))), tit, Some("titheRate"))?;
    let fator = op("subtract", &restante, taxa, Some("revenueTaxRate"))?;
    let parcial = op("add", &custo, &dizimo, None)?;
    let total = op("add", &parcial, &imposto, None)?;
    let lucro = op("subtract", rev, &total, None)?;
    let margem = if rev["value"]["numerator"] == "0" {
        json!({"status":"unavailable","code":"zero-revenue","reason":"Margem indefinida para receita zero.","calculation":null})
    } else {
        op("divide", &lucro, rev, None).unwrap_or_else(|mut e| {
            e.as_object_mut().map(|o| o.remove("field"));
            e
        })
    };
    Ok(
        json!({"status":"ready","kind":"projection","contextId":v["contextId"],"period":v["period"],"financialAssessment":"not-evaluated",
    "value":{"operatingCost":custo["value"],"tithe":dizimo["value"],"receiptTax":imposto["value"],"plannedTotalCost":total["value"],"netProfit":lucro["value"],"remainingRevenueFactor":fator["value"],"margin":margem}}),
    )
}
/// Resolve a meta usando somente os parâmetros da grade correspondente à chamada.
fn meta(r: &Json, id: &Json, mes: &str) -> Calculo {
    if r["id"] != *id || r["fracao"].is_null() {
        return Err(falha("Confira o cenário e a meta do contexto."));
    }
    let salario = r["salario"]
        .as_str()
        .and_then(|x| decimal(x, '.'))
        .ok_or_else(|| falha(LIMITE))?;
    if salario == inteiro(0) {
        return Err(falha("O salário de referência deve ser positivo."));
    }
    let periodo = r["competencia"].as_str().unwrap_or_default();
    if periodo != mes && Some(periodo) != mes.get(..4) {
        return Err(falha(
            "Verifique a referência salarial para o mês selecionado.",
        ));
    }
    Ok(salario
        * r["fracao"]
            .as_str()
            .and_then(|x| decimal(x, '.'))
            .ok_or_else(|| falha(LIMITE))?)
}
/// Projeta uma competência. Cada validação segue a ordem do contrato TypeScript.
fn mes(a: &Json, r: &Json) -> Result<Json, Json> {
    let id = &a[0];
    let mes = a[1].as_str().unwrap_or_default();
    if id.as_str().unwrap_or_default().is_empty() || mes.is_empty() {
        return Err(falha("Selecione o contexto e informe o mês de referência."));
    }
    let d = &a[2];
    let b = receita(d)?;
    let fixo = metrica(&a[3])?;
    let uso = metrica(&a[4])? + metrica(&a[5])?;
    let extras = extra(d, mes)?;
    let adicionais = encargos(d)?;
    let imposto = match d["taxMode"].as_str() {
        Some("on") => valor(&d["taxPercent"], "Alíquota simulada")? / inteiro(100),
        Some("off") => inteiro(0),
        _ => return Err(falha("Escolha se deseja simular imposto sobre o repasse.")),
    };
    let dizimo = if d["titheEnabled"] == true {
        r["dizimo"]
            .as_str()
            .and_then(|x| decimal(x, '.'))
            .ok_or_else(|| falha("Referência do dízimo indisponível."))?
    } else {
        inteiro(0)
    };
    if fixo < inteiro(0) || uso < inteiro(0) || id.as_str().unwrap_or_default().trim().is_empty() {
        return Err(falha(LIMITE));
    }
    let (fixa, taxa) = if d["pledge"].is_null() {
        (inteiro(0), inteiro(0))
    } else {
        pacto(&d["pledge"])
            .ok_or_else(|| falha("Informe uma oferta positiva em reais ou até 100% do repasse."))?
    };
    let custo = fixo + uso + &extras + &adicionais;
    let mut p = financeiro(
        id,
        &json!("month"),
        &b,
        &custo,
        &dizimo,
        &imposto,
        &fixa,
        &taxa,
    );
    let goal = meta(r, id, mes);
    let lucro = racional(&p["value"]["netProfit"])?;
    p["goal"] = estado(goal.clone());
    p["gap"] = estado(goal.map(|m| lucro - m));
    p["taxRate"] = fr(&imposto);
    p["titheRate"] = fr(&dizimo);
    for (k, q) in [
        ("pledge", &fixa + &b * &taxa),
        ("pledgeFixed", fixa),
        ("pledgeRate", taxa),
        ("revenue", b),
        ("extraordinary", extras),
        ("fixedTaxes", adicionais),
    ] {
        p["value"][k] = fr(&q)
    }
    // A parcela fixa conserva no documento as casas digitadas, inclusive zeros finais.
    if d["pledge"]["mode"] == "amount" {
        let texto = d["pledge"]["value"].as_str().ok_or_else(|| falha(LIMITE))?;
        let casas = texto.split_once(',').map_or(0, |(_, b)| b.len());
        let numerador = texto
            .replace(',', "")
            .parse::<BigInt>()
            .map_err(|_| falha(LIMITE))?;
        let original = json!({"numerator":numerador.to_string(),"denominator":10u32.pow(casas as u32).to_string()});
        p["value"]["pledgeFixed"] = original.clone();
        p["value"]["pledge"] = original;
    }
    Ok(p)
}
/// Conserva serviços calculáveis por km mesmo quando o repasse ainda está indisponível.
fn quilometro(a: &Json) -> Result<Json, Json> {
    let mes = a[0].as_str().unwrap_or_default();
    if mes.is_empty() {
        return Err(falha("Informe o mês de referência do cálculo."));
    }
    let d = &a[1];
    let k = valor(&d["totalDistanceKm"], "Distância mensal total (km)")?;
    let variavel = metrica(&a[3]).and_then(|x| Ok(x + metrica(&a[4])?));
    let p = &a[5];
    let pronto = p["status"] == "ready";
    let op = if pronto {
        racional(&p["value"]["operatingCost"])
    } else {
        metrica(&a[2]).and_then(|f| Ok(f + variavel.clone()? + extra(d, mes)? + encargos(d)?))
    };
    let dividir = |n: Calculo| estado(n.map(|x| x / &k));
    let custo = |chave: &str| {
        if pronto {
            dividir(racional(&p["value"][chave]))
        } else {
            p.clone()
        }
    };
    Ok(
        json!({"status":"ready","distance":fr(&k),"variable":dividir(variavel),"operating":dividir(op),
        "revenue":if pronto{custo("revenue")}else{dividir(receita(d))},"net":custo("netProfit"),"planned":custo("plannedTotalCost")}),
    )
}
/// Eleva o piso ao próximo centavo apenas depois de calcular a fração exata.
fn piso(n: &Q) -> Q {
    (n * inteiro(100)).ceil() / inteiro(100)
}
/// Traduz um resultado opcional para uma célula da tabela de viabilidade.
fn mostrar(n: Option<Q>) -> Json {
    json!(n.as_ref().map(moeda))
}
/// Diferencia distância rodada da oferecida e impede inversão com fator não positivo.
fn precos(a: &Json) -> Result<Json, Json> {
    let km = &a[0];
    let p = &a[2];
    let v = &p["value"];
    let base = racional(&v["operatingCost"])? + racional(&v["pledgeFixed"])?;
    let fator = racional(&v["remainingRevenueFactor"])?;
    let lucro = racional(&v["netProfit"])?;
    let inviavel = fator <= inteiro(0);
    let meta = metrica(&p["goal"]).ok();
    let alvo = meta.as_ref().map(|x| x + &base);
    let minimo = |n: Option<&Q>, d: &Q| {
        if inviavel || d <= &inteiro(0) {
            None
        } else {
            n.map(|x| piso(&(x / &fator / d)))
        }
    };
    let adicional = meta
        .as_ref()
        .filter(|x| !inviavel && *x > &lucro)
        .map(|x| piso(&((x - &lucro) / &fator)));
    let hora=metrica(&a[3]).ok().filter(|h|h>&inteiro(0)).map(|h|json!({"receber":mostrar(minimo(alvo.as_ref(),&h)),
        "equilibrio":mostrar(minimo(Some(&base),&h)),"lucro":mostrar(meta.as_ref().map(|x|piso(&(x/&h)))),"projetado":moeda(&(&lucro/&h))}));
    let mut r =
        json!({"hora":hora,"adicional":mostrar(adicional),"inviavel":inviavel,"precos":null});
    if km["status"] != "ready" {
        return Ok(r);
    }
    let k = racional(&km["distance"])?;
    if k <= inteiro(0) {
        return Err(falha(LIMITE));
    }
    let fora = a.get(4);
    let percentual = match fora {
        None => Some(inteiro(0)),
        Some(n)
            if n.as_str()
                .is_some_and(|s| s.len() <= 128 && !s.contains('.')) =>
        {
            numero(n, 128).filter(|n| n < &inteiro(100))
        }
        _ => None,
    };
    let sinal=percentual.and_then(|taxa|{
        let op=metrica(&km["operating"]).ok()?;
        let oferta=&k*(inteiro(1)-taxa/inteiro(100));
        let amarelo=minimo(Some(&base),&oferta);
        let verde=minimo(alvo.as_ref(),&oferta);
        let iguais=amarelo.as_ref().zip(verde.as_ref()).is_some_and(|(x,y)|x>=y);
        let mut s=json!({"custo":moeda(&op),"iguais":iguais,"amarelo":mostrar(amarelo.filter(|_|!iguais)),"verde":mostrar(verde.filter(|_|!iguais))});
        if let Some(f)=fora{s["fora"]=f.clone()}
        Some(s)
    });
    let texto = |q: Option<&Q>| {
        if inviavel {
            json!("Inviável")
        } else {
            mostrar(minimo(q, &k))
        }
    };
    r["precos"] = json!({"semaforo":sinal,"km":moeda(&k).trim_end_matches(",00"),"prejuizo":lucro<inteiro(0),
        "fixos":mostrar(metrica(&a[1]).ok().map(|x|x/&k)),"custo":mostrar(metrica(&km["planned"]).ok()),
        "repasse":mostrar(metrica(&km["revenue"]).ok()),"equilibrio":texto(Some(&base)),"meta":texto(alvo.as_ref())});
    Ok(r)
}
/// Restringe esta rota ao domínio de precisão testado. A entrada que exceder o limite deve retornar erro explícito.
fn compativel(v: &Json) -> bool {
    match v {
        Json::Object(o) => o.iter().all(|(k, n)| {
            if k == "numerator" || k == "denominator" {
                n.as_str().is_some_and(|s| s.len() <= 128)
            } else {
                compativel(n)
            }
        }),
        Json::Array(a) => a.iter().all(compativel),
        Json::String(s) => {
            s.len() <= 128
                || !s
                    .bytes()
                    .all(|c| c.is_ascii_digit() || matches!(c, b'.' | b',' | b' '))
        }
        _ => true,
    }
}
/// Recebe argumentos posicionais na ordem pública e referências explícitas, sem estado de sessão.
pub fn executar(nome: &str, a: &Json, r: &Json) -> Resultado {
    // A configuração recebe também texto livre, com seus próprios limites UTF-16.
    if matches!(
        nome,
        "offerPolicyFor"
            | "regrasCarro"
            | "planningArithmetic"
            | "fileDateFields"
            | "aplicarPacto"
            | "subtotal"
            | "read"
            | "exact"
            | "decimalRelatorio"
            | "thresholds"
            | "combined"
            | "money"
            | "evaluate"
            | "irpf"
            | "numberOf"
    ) {
        return dados::chamar(nome, a);
    }
    if nome == "calculateBudgetFinancialRates" {
        return Ok(taxas::calcular(a));
    }
    if nome == "configurarCarro" {
        return Ok(veiculo::configurar(&a[0], &a[1]).unwrap_or(Json::Null));
    }
    if matches!(
        nome,
        "carroValido"
            | "parseSimulationInput"
            | "decodeMaintenanceDraft"
            | "normalizarCusto"
            | "erroIndividual"
            | "correspondeAoModelo"
            | "erroOpcionais"
            | "inspectMaintenanceDraft"
            | "encodeMaintenanceDraft"
            | "createMaintenanceDraftRecord"
            | "previewEthanol"
            | "resolveOperationalEthanol"
            | "previewBlend"
            | "compareFuelDrafts"
            | "maintenancePreview"
            | "editBlendDraft"
            | "previewOfferReturn"
            | "catalogosEstaticos"
            | "matchParameterScope"
            | "resolveMonthlyProfitGoal"
            | "extraordinaryBreakdown"
            | "extraordinaryItemCost"
            | "monthlyExtraordinaryCost"
    ) {
        return modulos::resolver(nome, a);
    }
    if matches!(
        nome,
        "calculateFinancialProjection" | "calculateOperatingCost"
    ) {
        return Ok(direto(a, nome == "calculateFinancialProjection").unwrap_or_else(|e| e));
    }
    if !compativel(a) || !compativel(r) {
        return Err(LIMITE.into());
    }
    let saida = match nome {
        "projectMonth" => mes(a, r),
        "projectedKilometerCosts" => quilometro(a),
        "precificar" => precos(a),
        "exibir" => Ok(mostrar(metrica(a).ok())),
        "previaPacto" => Ok(json!(previa(a))),
        "budgetGroupAmount" => Ok(
            if a[0]["excludedGroups"][a[1].as_str().unwrap_or_default()] == true {
                estado(Ok(inteiro(0)))
            } else {
                a[2].clone()
            },
        ),
        "porDistancia" => {
            let mut row = a[0].clone();
            if row["byDistance"] == true && row["unit"] == "km" {
                if !row["valuesByUnit"].is_object()
                    || !(row["valuesByUnit"]["km"].is_null()
                        || row["valuesByUnit"]["km"].is_object())
                {
                    return Err("Linha de uso inválida.".into());
                }
                row["valuesByUnit"]["km"]["quantity"] = a[1].clone()
            }
            Ok(row)
        }
        _ => return modulos::resolver(nome, a),
    }
    .unwrap_or_else(|e| e);
    if saida["reason"] == LIMITE {
        return Err(LIMITE.into());
    }
    Ok(saida)
}
