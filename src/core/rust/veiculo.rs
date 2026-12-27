//! MPL-2.0 · https://mozilla.org/MPL/2.0/ · JeanCarloEM <jeancarlo@jeancarloem.com>
//! github.com/LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Converte o rascunho nos campos aplicáveis ao veículo, preservando os arquivos antigos.
use super::*;
use regex_lite::Regex;
use std::sync::LazyLock;
use unicode_normalization::UnicodeNormalization;

fn espaco(c: char) -> bool {
    c == '\u{feff}' || c.is_whitespace() && c != '\u{85}'
}
fn texto(v: &Json) -> Option<&str> {
    v.as_str()
        .filter(|s| !s.trim_matches(espaco).is_empty() && s.encode_utf16().count() <= 32768)
}
pub(super) fn decimal_local(v: &Json) -> Option<Q> {
    let s = v.as_str()?;
    if s.split_once(',').is_some_and(|(_, b)| b.len() > 6) {
        return None;
    }
    decimal(s, ',')
}
pub(super) fn positivo(v: &Json) -> Option<Q> {
    decimal_local(v).filter(|n| n > &inteiro(0))
}

/// Um serviço só pode ser persistido se o nome identificar uma única despesa.
pub(super) fn erro_servico(nome: &str, tipo: Option<&str>) -> Option<&'static str> {
    let eletrico = tipo == Some("eletrico");
    let identificado = tipo.is_some_and(|t| !t.is_empty());
    static GENERICO: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(r"^(?:(?:demais|outras?|reserva(?: de| para)?) )?(?:manutencoes|manutencao|despesas?|custos?|servicos?|reparos?)(?: em geral| geral| do veiculo| preventiva| corretiva)?$|^(?:outros?|diversos?|reserva)$").unwrap()
    });
    static PROPRIO: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(r"^(?:troca (?:de |do )?)?(?:oleo(?: do motor)? (?:e |\+ )?filtro(?: de oleo)?|filtro (?:de |do )?oleo|oleo(?: (?:do |de )?motor| lubrificante)?)$|^(?:seguro(?: do (?:carro|veiculo))?|ipva|licenciamento|combustivel|gasolina|etanol|diesel|depreciacao)$").unwrap()
    });
    static DESPESA: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(r"\b(?:oleo|filtros?|pneus?|alinhamento|balanceamento|pastilhas?|discos?|bateria|velas?|fluidos?|correias?|freios?|lavagem|estacionamento|pedagio|telefone|financiamento|seguro|ipva|licenciamento|gasolina|combustivel)\b").unwrap()
    });
    static PNEU: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\bpneus?\b").unwrap());
    static FILTRO: LazyLock<Regex> =
        LazyLock::new(|| Regex::new(r"filtro (?:de |do )?(?:oleo|ar do motor)").unwrap());
    let n = normalizar(nome);
    if n.is_empty() || GENERICO.is_match(&n) {
        return Some(
            "Identifique um único serviço, como alinhamento. Cadastre cada despesa separadamente.",
        );
    }
    if PROPRIO.is_match(&n) && !identificado {
        return (n.contains("oleo")
            && !n
                .split_once("oleo")
                .is_some_and(|(_, resto)| resto.contains("filtro")))
        .then_some("Lance a troca como Óleo do motor e filtro de óleo.");
    }
    if PROPRIO.is_match(&n) {
        return Some(if n.contains("oleo") {
            if eletrico {
                "Óleo do motor e filtro não se aplicam a este veículo."
            } else {
                "Use o campo Óleo do motor e filtro de óleo para a troca conjunta."
            }
        } else {
            "Confira esta despesa nos campos próprios do veículo."
        });
    }
    if n.split(" e ")
        .flat_map(|s| s.split(['+', ',', ';', '&', '/']))
        .filter(|s| DESPESA.is_match(s))
        .take(2)
        .count()
        > 1
    {
        return Some("Separe as despesas. Informe um item e adicione os demais individualmente.");
    }
    if identificado
        && PNEU.is_match(&n)
        && !["rodizio", "reparo", "conserto", "montagem", "calibragem"]
            .iter()
            .any(|s| n.contains(s))
    {
        return Some("Use o campo Pneus para esta despesa.");
    }
    if eletrico && FILTRO.is_match(&n) {
        return Some("Confira a aplicação deste filtro ao veículo elétrico.");
    }
    None
}
pub(super) fn normalizar(nome: &str) -> String {
    let s = nome
        .nfd()
        .filter(|c| !('\u{300}'..='\u{36f}').contains(c))
        .collect::<String>()
        .to_lowercase();
    s.split(espaco)
        .filter(|s| !s.is_empty())
        .collect::<Vec<_>>()
        .join(" ")
}
/// A categoria explícita prevalece sobre os nomes atuais e históricos da despesa.
pub(super) fn corresponde(row: &Json, id: &Json) -> Result<bool, String> {
    if let Some(categoria) = row["category"].as_str().filter(|s| !s.is_empty()) {
        return Ok(categoria == id);
    }
    let nome = row["name"].as_str().unwrap_or("");
    let n = normalizar(nome.strip_suffix(" · Recorrente").unwrap_or(nome));
    if n.is_empty() {
        return Ok(false);
    }
    static MODELOS: LazyLock<Resultado> = LazyLock::new(|| {
        let mut refs = crate::grade::estaticos()?;
        Ok(refs["core_modelo"]["comuns"].take())
    });
    let itens = MODELOS
        .as_ref()
        .map_err(Clone::clone)?
        .as_array()
        .ok_or("Catálogo inválido.")?;
    Ok(itens.iter().find(|s| s["id"] == *id).is_some_and(|s| {
        ["name", "alias", "original"]
            .iter()
            .any(|k| s[*k].as_str().is_some_and(|v| normalizar(v) == n))
    }))
}

pub(super) fn erro_opcionais<'a>(
    c: &Json,
    linhas: impl Iterator<Item = &'a Json>,
) -> Option<&'static str> {
    static SUFIXO: LazyLock<Regex> = LazyLock::new(|| {
        Regex::new(r" · (Quinzenal|Bimestral|Trimestral|Semestral) R\$ \d+(?:,\d+)?$").unwrap()
    });
    let servico = normalizar(c["manutencaoNome"].as_str().filter(|s| !s.is_empty())?);
    for linha in linhas {
        let nome = linha["name"].as_str().unwrap_or("");
        if linha["enabled"] != true || nome.trim_matches(espaco).is_empty() {
            continue;
        }
        let nome = nome.strip_suffix(" · Recorrente").unwrap_or(nome);
        let nome = SUFIXO.replace(nome, "");
        if let Some(m) = erro_servico(&nome, c["tipo"].as_str()) {
            return Some(m);
        }
        if normalizar(&nome) == servico {
            return Some("Serviço repetido nos opcionais. Revise o lançamento do veículo.");
        }
    }
    None
}

pub(super) fn historico(atual: &Q, anterior: Q) -> String {
    let perda = (&anterior - atual).max(inteiro(0));
    let n = (perda * inteiro(100_000_000) / anterior + Q::new(1.into(), 2.into())).to_integer();
    let mut s = format!("{n:07}");
    s.insert(s.len() - 6, ',');
    s.trim_end_matches('0').trim_end_matches(',').to_owned()
}

pub(super) fn referencia(id: &str, perfil: &Json) -> Option<&'static str> {
    let coluna = match perfil.as_str()? {
        "optimistic" => 0,
        "balanced" => 1,
        "pessimistic" => 2,
        _ => return None,
    };
    match id {
        "pneus" => Some(["0,035", "0,048", "0,065"][coluna]),
        "oleo" => Some(["0,075", "0,095", "0,120"][coluna]),
        _ => None,
    }
}
fn padrao(s: &str, pos: usize, tamanho: usize) -> bool {
    s.len() == tamanho
        && s.bytes().enumerate().all(|(i, c)| {
            if i == pos {
                c == b'-'
            } else {
                c.is_ascii_digit()
            }
        })
}

pub(crate) fn configurar(c: &Json, mes: &Json) -> Option<Json> {
    let mes = mes.as_str()?;
    if !padrao(mes, 4, 7) || !(1..=12).contains(&mes[5..].parse::<u8>().ok()?) {
        return None;
    }
    let tipo = texto(&c["tipo"])?;
    if !matches!(tipo, "eletrico" | "combustao" | "hibrido" | "plugin") {
        return None;
    }
    let fipe = positivo(&c["fipe"])?;
    let mut v = json!({"mes":mes,"tipo":tipo,"modelo":texto(&c["modelo"])?,"fipe":c["fipe"]});
    if let Some(reserva) = c.get("reserva") {
        if reserva != "sim" && reserva != "nao" {
            return None;
        }
        v["reserva"] = reserva.clone();
        if c.get("origemDep").is_some() || reserva == "sim" {
            let origem = c["origemDep"].as_str()?;
            if !matches!(origem, "manual" | "padrao" | "historico")
                || decimal_local(&c["depreciacao"])? > inteiro(100)
            {
                return None;
            }
            let anterior = c["fipeAnterior"].as_str().filter(|s| !s.is_empty());
            if anterior.is_some() {
                let valor = positivo(&c["fipeAnterior"])?;
                if origem == "padrao"
                    || origem == "historico" && c["depreciacao"] != historico(&fipe, valor)
                {
                    return None;
                }
                v["fipeAnterior"] = c["fipeAnterior"].clone();
            } else if origem == "historico" || origem == "padrao" && c["depreciacao"] != "5" {
                return None;
            }
            v["origemDep"] = json!(origem);
            v["depreciacao"] = c["depreciacao"].clone()
        }
    }
    if c["consulta"].as_str().is_some_and(|s| !s.is_empty()) {
        let codigo = texto(&c["codigo"])?;
        if !padrao(codigo, 6, 8)
            || !texto(&c["consulta"])?.starts_with(&format!("Parallelum · {codigo} · "))
        {
            return None;
        }
        v["codigo"] = json!(codigo);
        v["consulta"] = c["consulta"].clone();
    }
    if c["exemplo"] == "sim" {
        v["exemplo"] = json!("sim")
    }
    let eletrico = tipo == "eletrico";
    if !eletrico {
        if !matches!(
            texto(&c["fonte"])?,
            "etanol" | "gasolina" | "diesel" | "mistura" | "gnv"
        ) {
            return None;
        }
        v["fonte"] = c["fonte"].clone();
        for k in ["preco", "rendimento"] {
            positivo(&c[k])?;
            v[k] = c[k].clone()
        }
        if texto(&c["medicao"]).is_some() {
            v["medicao"] = c["medicao"].clone()
        }
    }
    if eletrico || tipo == "plugin" {
        for k in ["tarifaKwh", "autonomia"] {
            positivo(&c[k])?;
            v[k] = c[k].clone()
        }
        if tipo == "plugin" {
            if positivo(&c["parcela"])? >= inteiro(100) {
                return None;
            }
            v["parcela"] = c["parcela"].clone();
        }
    }
    let incluso = matches!(c["coberturaServico"].as_str(), Some("incluso" | "nenhum"));
    if incluso {
        v["coberturaServico"] = c["coberturaServico"].clone()
    } else if let Some(nome) = c.get("manutencaoNome") {
        let nome = texto(nome)?.trim_matches(espaco);
        if erro_servico(nome, Some(tipo)).is_some() {
            return None;
        }
        v["manutencaoNome"] = json!(nome);
    }
    for id in ["pneus", "oleo", "manutencao"] {
        if id == "oleo" && eletrico || id == "manutencao" && incluso {
            continue;
        }
        let base = format!("{id}Base");
        let modo = c[&base].as_str()?;
        if !matches!(modo, "km" | "ciclo") {
            return None;
        }
        positivo(&c[id])?;
        v[&base] = json!(modo);
        v[id] = c[id].clone();
        if modo == "ciclo" {
            let km = format!("{id}Km");
            positivo(&c[&km])?;
            v[&km] = c[&km].clone();
        } else {
            let perfil = format!("{id}Perfil");
            if referencia(id, &c[&perfil]).is_some_and(|s| c[id] == s) {
                v[&perfil] = c[&perfil].clone()
            }
        }
    }
    for id in ["seguro", "ipva", "licenca"] {
        let periodo = format!("{id}Periodo");
        let chave = match c[&periodo].as_str()? {
            "month" | "year" => {
                positivo(&c[id])?;
                id.to_owned()
            }
            "na" => {
                let k = format!("{id}Motivo");
                texto(&c[&k])?;
                k
            }
            _ => return None,
        };
        v[&periodo] = c[&periodo].clone();
        v[&chave] = c[&chave].clone();
    }
    if let Some(origem) = c["ipvaSP"].as_str().filter(|s| !s.is_empty()) {
        if !mes.starts_with("2026-") || v["ipvaPeriodo"] != "year" {
            return None;
        }
        let base = match origem {
            "venal" => {
                v["venal"] = c["venal"].clone();
                positivo(&v["venal"])?
            }
            "fipe" => fipe,
            _ => return None,
        };
        if v["ipva"] != moeda(&(base * inteiro(4) / inteiro(100))).replace('.', "") {
            return None;
        }
        v["ipvaSP"] = json!(origem);
    }
    if c["licencaSP"] == "sim"
        && mes.starts_with("2026-")
        && v["licencaPeriodo"] == "year"
        && v["licenca"] == "174,08"
    {
        v["licencaSP"] = json!("sim")
    }
    Some(v)
}
