//! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
//! github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Projeção de uma jornada a partir dos dados brutos e da grade ativa da ABI.
use super::*;
use crate::grade;

fn custo_historico(m: &Json, itens: &Json) -> Calculo {
    if m["adopted"] != true {
        return Err(falha(
            "A adoção da hipótese histórica exige fundamento explícito.",
        ));
    }
    if m["reason"].as_str().unwrap_or("").trim().is_empty() {
        return Err(falha(
            "Adoção inválida: informe declaração explícita e fundamento não vazio.",
        ));
    }
    let coluna = match m["profile"].as_str() {
        Some("optimistic") => 0,
        Some("balanced") => 1,
        Some("pessimistic") => 2,
        _ => return Err(falha("profileId inválido: perfil inicial desconhecido.")),
    };
    // Milésimos por km, na ordem dos perfis do catálogo de manutenção.
    const TAXAS: [(&str, [i64; 3]); 7] = [
        ("oil-service", [75, 95, 120]),
        ("tires-alignment", [35, 48, 65]),
        ("brakes-fluids", [14, 25, 40]),
        ("suspension-steering", [20, 40, 70]),
        ("cvt-preventive", [12, 20, 30]),
        ("battery-consumables", [14, 22, 35]),
        ("routine-repairs", [25, 45, 80]),
    ];
    if let Some(opcoes) = itens.as_object() {
        for (id, item) in opcoes {
            if !TAXAS.iter().any(|(k, _)| k == id) {
                return Err(falha(&format!("Rubrica de manutenção desconhecida: {id}")));
            }
            if !item["enabled"].is_boolean() {
                return Err(falha("Informe se a rubrica de manutenção está incluída."));
            }
        }
    }
    let mut total = inteiro(0);
    for (id, taxas) in TAXAS {
        let op = &itens[id];
        if op["enabled"] == false {
            continue;
        }
        total += match op.get("rate") {
            Some(v) => valor(v, "Taxa").map_err(|_| {
                falha("Parâmetro numérico não resolvido; consulte o diagnóstico original.")
            })?,
            None => inteiro(taxas[coluna]) / inteiro(1000),
        }
    }
    Ok(total)
}

/// Prévia de manutenção usa as mesmas rubricas e taxas históricas da projeção.
pub(super) fn previa_manutencao(a: &Json) -> Json {
    if a[1] != true {
        return json!({"status":"inactive"});
    }
    let pendente = |k: &str, m: &str| json!({"status":"pending","field":k,"message":m});
    if aparar(a[2].as_str().unwrap_or("")).is_empty() {
        return pendente("reason", "Informe o fundamento da hipótese.");
    }
    let Some(km) = decimal(aparar(a[3].as_str().unwrap_or("")), ',') else {
        return pendente(
            "kilometers",
            "Informe os quilômetros totais. Use vírgula para decimais e omita os separadores de milhar.",
        );
    };
    let m = json!({"profile":a[0],"adopted":true,"reason":a[2]});
    match custo_historico(&m, &Json::Null) {
        Ok(taxa) => {
            json!({"status":"projected","rate":format!("R$ {}/km",formatar(&taxa,3)),"total":format!("R$ {}",moeda(&(km*taxa)))})
        }
        Err(e) => pendente("projection", e["reason"].as_str().unwrap_or(LIMITE)),
    }
}

pub(super) fn fonte(d: &Json, inputs: &Json, origem: &str) -> Calculo {
    let item = &d["sources"][origem];
    if item["enabled"] != true {
        return Ok(inteiro(0));
    }
    let km = valor(&d["totalDistanceKm"], "Distância total no mês")?;
    let etanol = origem == "ethanol";
    let nome = if etanol {
        "Etanol operacional"
    } else {
        "Provisão de manutenção"
    };
    let bruto = if km == inteiro(0) {
        km
    } else if etanol {
        let e = &inputs["fuel"]["ethanol"];
        let ler = |k: &str| {
            valor(&e[k], "Etanol")
                .ok()
                .filter(|q| q > &inteiro(0))
                .ok_or_else(|| falha("Confira o preço e a eficiência no painel de etanol."))
        };
        km * ler("price")? / ler("efficiency")?
    } else {
        km * custo_historico(&inputs["maintenance"], &item["items"])?
    };
    let adicional = bruto - valor(&item["counted"], &format!("{nome} já contabilizado no mês"))?;
    if adicional < inteiro(0) {
        return Err(falha(&format!(
            "{nome} já contabilizado supera a estimativa mensal. Confira os lançamentos."
        )));
    }
    Ok(adicional)
}

fn horas(grade: &Json, id: &str, semana: &Json, perdas: &Json) -> Result<Option<Q>, String> {
    let Some([_, hora, meta]) = serde_json::from_str::<[String; 3]>(id).ok() else {
        return Ok(None);
    };
    if !grade["goals"]
        .as_array()
        .is_some_and(|goals| goals.iter().any(|m| m["id"] == meta))
    {
        return Ok(None);
    }
    let Some(turno) = grade["hours"]
        .as_array()
        .and_then(|itens| itens.iter().find(|h| h["id"] == hora))
    else {
        return Ok(None);
    };
    let Some(duracao) = decimal(&turno["value"].to_string(), '.') else {
        return Ok(None);
    };
    let dias = if !semana.is_null() {
        inteiro(
            crate::contar_semana(semana)?["efetivos"]
                .as_i64()
                .unwrap_or(0),
        )
    } else {
        let Ok(perda) = valor(perdas, "Dias perdidos") else {
            return Ok(None);
        };
        inteiro(150) / inteiro(7) - perda
    };
    Ok(Some(dias * duracao))
}
fn somar(a: Calculo, b: Calculo) -> Calculo {
    Ok(a? + b?)
}

#[derive(Default)]
struct Orcamento {
    fixo: Json,
    uso: Json,
    combustivel: Json,
    parcelas: Vec<Json>,
}
impl Orcamento {
    fn incluir(&mut self, grupo: &str, id: &str, nome: &str, base: &str, valor: Json) {
        let soma = if grupo == "fixo" {
            &mut self.fixo
        } else {
            &mut self.uso
        };
        *soma = estado(somar(metrica(soma), metrica(&valor)));
        self.parcelas
            .push(json!({"grupo":grupo,"id":id,"name":nome,"basis":base,"monthly":valor}));
    }
    fn veiculo(
        &mut self,
        c: &Json,
        mes: &Json,
        d: &Json,
        calendario: &Json,
        fixos: &[Json],
        uso: &[Json],
    ) -> Result<(), String> {
        if c.is_null() {
            return Ok(());
        }
        if veiculo::configurar(c, mes).as_ref() != Some(c)
            || d["sources"]["ethanol"]["enabled"] == true
        {
            let e = falha("Confira o veículo, a competência e as fontes de energia.");
            self.fixo = e.clone();
            self.uso = e.clone();
            self.combustivel = e;
            return Ok(());
        }
        let grupos = &d["excludedGroups"];
        let opcionais = fixos
            .iter()
            .filter(|_| grupos["fixed"] != true)
            .chain(uso.iter().filter(|_| grupos["usage"] != true));
        if let Some(motivo) = veiculo::erro_opcionais(c, opcionais) {
            self.fixo = falha(motivo);
            self.uso = self.fixo.clone();
            return Ok(());
        }
        let prestacao = fixos.iter().any(|l| {
            l["enabled"] == true
                && l["archived"] != true
                && (l["category"] == "financing"
                    || l["name"]
                        .as_str()
                        .unwrap_or("")
                        .trim()
                        .eq_ignore_ascii_case("financiamento"))
        });
        if c["reserva"] == "sim" && (grupos["fixed"] == true || !prestacao) {
            self.incluir(
                "fixo",
                "depreciacao",
                "Depreciação",
                &format!(
                    "{}% da FIPE ao ano",
                    c["depreciacao"].as_str().unwrap_or("")
                ),
                simulacao::avaliar("reservaMensal", c)?,
            )
        }
        let km = &d["totalDistanceKm"];
        let custo =
            |id: &str| simulacao::avaliar("custoEssencial", &json!([c, id, km, calendario]));
        for (id, nome) in [
            ("seguro", "Seguro"),
            ("ipva", "IPVA"),
            ("licenca", "Licenciamento"),
        ] {
            let p = &c[format!("{id}Periodo")];
            if p == "na" {
                continue;
            }
            let periodo = if p == "year" { "Anual" } else { "Mensal" };
            let referencia = match id {
                "ipva" if c["ipvaSP"] == "venal" => " · Base venal",
                "ipva" if c["ipvaSP"] == "fipe" => " · Estimativa FIPE",
                "licenca" if c["licencaSP"] == "sim" => " · SP",
                _ => "",
            };
            self.incluir(
                "fixo",
                id,
                nome,
                &format!("{periodo}{referencia}"),
                custo(id)?,
            )
        }
        for (id, nome) in [
            ("pneus", "Pneus"),
            ("oleo", "Óleo do motor e filtro de óleo"),
            ("manutencao", "Serviço de manutenção"),
        ] {
            if id == "oleo" && c["tipo"] == "eletrico"
                || id == "manutencao" && c.get("coberturaServico").is_some()
            {
                continue;
            }
            let base = if c[format!("{id}Base")] == "ciclo" {
                format!("A cada {} km", c[format!("{id}Km")].as_str().unwrap_or(""))
            } else {
                "Por km rodado".to_owned()
            };
            let rotulo = if id == "manutencao" {
                c["manutencaoNome"]
                    .as_str()
                    .unwrap_or("Reserva de manutenção · detalhar")
                    .to_owned()
            } else if c.get(format!("{id}Perfil")).is_some() {
                format!("{nome} · revisar referência agrupada")
            } else {
                nome.to_owned()
            };
            self.incluir("uso", id, &rotulo, &base, custo(id)?)
        }
        self.combustivel = estado(
            valor(km, "Valor")
                .and_then(|n| Ok(n * simulacao::tarifa(c).ok_or_else(|| falha(LIMITE))?)),
        );
        Ok(())
    }
}

/// Apura os subtotais recebidos e as mesmas rubricas usadas na projeção completa.
pub(crate) fn incluir_veiculo(a: &Json) -> Resultado {
    let mut o = Orcamento {
        fixo: a[4].clone(),
        uso: a[5].clone(),
        combustivel: a[6].clone(),
        parcelas: vec![],
    };
    let linhas = |i: usize| a[i].as_array().map(Vec::as_slice).unwrap_or_default();
    o.veiculo(&a[0], &a[1], &a[2], &a[3], linhas(7), linhas(8))?;
    Ok(
        json!({"fixo":o.fixo,"variavel":o.uso,"combustivel":o.combustivel,"parcelasVeiculo":o.parcelas}),
    )
}

pub fn projetar(a: &Json, g: Option<&Json>) -> Resultado {
    let doc = &a[0];
    let perfil = a[1].as_u64().unwrap_or(3);
    let contexto = &a[2];
    let id = contexto.as_str().unwrap_or("");
    let dados = &doc["inputs"];
    let periodo = &doc["competence"];
    let d = &dados["projectionsByContext"][id];
    if !d["week"].is_null() && d["week"]["month"] != *periodo {
        return Ok(falha("Revise a semana de trabalho para o mês selecionado."));
    }
    if d.is_null() || perfil > 2 {
        return Ok(falha("Informe os dados desta jornada e objetivo."));
    }
    let c = [
        "scenario-optimistic",
        "scenario-balanced",
        "scenario-pessimistic",
    ][perfil as usize];
    let linhas = |grupo: &str| {
        dados[grupo][c]
            .as_array()
            .into_iter()
            .flatten()
            .filter(|l| l["archived"] != true)
            .cloned()
            .collect::<Vec<_>>()
    };
    let fixos = linhas("fixedExpensesByScenario");
    let uso = linhas("usageExpensesByScenario");
    let limitar = |k: &str, v: Json| {
        if d["excludedGroups"][k] == true {
            estado(Ok(inteiro(0)))
        } else {
            v
        }
    };
    let variaveis = uso
        .iter()
        .map(|l| {
            executar(
                "porDistancia",
                &json!([l, d["totalDistanceKm"]]),
                &Json::Null,
            )
        })
        .collect::<Result<Vec<_>, _>>()?;
    let mut o = Orcamento {
        fixo: limitar(
            "fixed",
            simulacao::avaliar(
                "monthlyFixedExpenseSubtotal",
                &json!([fixos, "calendar-budget"]),
            )?,
        ),
        uso: limitar(
            "usage",
            simulacao::avaliar(
                "monthlyUsageExpenseSubtotal",
                &json!([variaveis, c, periodo]),
            )?,
        ),
        combustivel: estado(fonte(d, dados, "ethanol")),
        parcelas: Vec::new(),
    };
    o.veiculo(
        &dados["veiculo"],
        periodo,
        d,
        &json!("calendar-budget"),
        &fixos,
        &uso,
    )?;
    let reserva = fonte(d, dados, "maintenance");
    let retorno = &dados["offer"]["returnsByContext"][id];
    let volta = limitar(
        "returns",
        if retorno.is_null() {
            falha("Configure o retorno ou exclua o grupo.")
        } else {
            simulacao::avaliar("monthlyDraftReturnExpense", &json!([retorno]))?
        },
    );
    let operacional = estado(somar(
        metrica(&o.uso),
        somar(metrica(&o.combustivel), reserva.clone()),
    ));
    let refs = grade::referencias(contexto, g)?;
    let resultado = match mes(&json!([id, periodo, d, o.fixo, operacional, volta]), &refs) {
        Ok(x) => x,
        Err(erro) => return Ok(erro),
    };
    let v = &resultado["value"];
    let km = quilometro(&json!([periodo, d, o.fixo, operacional, volta, resultado]))
        .unwrap_or_else(|e| e);
    let padrao = grade::padrao();
    let duracao = horas(
        g.unwrap_or(&padrao),
        id,
        &d["week"],
        &dados["offer"]["flowByContext"][id]["monthlyLostDays"],
    )?;
    let mut args = json!([km, o.fixo, resultado, duracao.map(|q| estado(Ok(q)))]);
    if let Some(fora) = dados["grid"].get("kmFora") {
        args.as_array_mut().unwrap().push(fora.clone())
    }
    let mut saida = precos(&args).map_err(|_| LIMITE.to_owned())?;
    let dinheiro = |k: &str| mostrar(racional(&v[k]).ok());
    let exibir = |m: &Json| mostrar(metrica(m).ok());
    let avulsa = if d["excludedGroups"]["extraordinary"] == true {
        Json::Null
    } else {
        mostrar(valor(&d["extraordinary"], "Valor").ok())
    };
    let sinal = metrica(&resultado["gap"])
        .ok()
        .map(|n| n.cmp(&inteiro(0)) as i8);
    let margem = metrica(&v["margin"])
        .ok()
        .map(|m| formatar(&(m * inteiro(100)), 1));
    let resumo = json!({"status":"ready","projection":resultado,"lucro":dinheiro("netProfit"),"receita":dinheiro("revenue"),
 "parcelasVeiculo":o.parcelas,"fixo":o.fixo,"extraAvulsa":avulsa,"total":dinheiro("plannedTotalCost"),
 "meta":exibir(&resultado["goal"]),"saldo":exibir(&resultado["gap"]),"sinal":sinal,"margem":margem,
 "parcelas":[exibir(&o.combustivel),exibir(&o.fixo),exibir(&o.uso),dinheiro("tithe"),dinheiro("extraordinary"),dinheiro("fixedTaxes"),dinheiro("receiptTax"),mostrar(reserva.ok()),exibir(&volta),dinheiro("pledge")]});
    saida
        .as_object_mut()
        .unwrap()
        .extend(resumo.as_object().unwrap().clone());
    Ok(saida)
}
