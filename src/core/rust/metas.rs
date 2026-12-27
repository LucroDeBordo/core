//! MPL-2.0 · LucroDeBordo/core · FT-084 · _RCF/distribuicao.md
//! Objetivos mensais. Verifica escopo, proveniência e limites antes de expandir potências.
use super::*;
use regex_lite::Regex;
use std::sync::LazyLock;

const RESTRICOES: &str = "Configuração de restrições inválida.";
const ESTADO: &str = "Estado de entrada numérica inválido ou contraditório.";
const REFERENCIA: &str =
    "Referência inválida: ID e unidade não vazios e coleção de parâmetros são obrigatórios.";

/// Para valores positivos, a ordem do expoente e da mantissa normalizada
/// é a ordem numérica. Zero fica antes do menor expoente representável.
#[derive(Eq, PartialEq, Ord, PartialOrd)]
struct Decimal {
    expoente: i64,
    digitos: String,
}
impl Decimal {
    fn ler(s: &str) -> Result<Self, &'static str> {
        static FORMA: LazyLock<Regex> = LazyLock::new(|| {
            Regex::new(r"^[+-]?(?:[0-9]+(?:\.[0-9]*)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$").unwrap()
        });
        if !FORMA.is_match(s) {
            return Err("Formato numérico inválido.");
        }
        let fora = "Valor fora da faixa decimal representável.";
        let (texto, exp) = s
            .trim_start_matches(['+', '-'])
            .split_once(['e', 'E'])
            .unwrap_or((s.trim_start_matches(['+', '-']), "0"));
        let casas = texto.find('.').unwrap_or(texto.len());
        let completo = texto.replace('.', "");
        let n = completo.trim_start_matches('0');
        if n.is_empty() {
            return Ok(Self {
                expoente: i64::MIN,
                digitos: String::new(),
            });
        }
        let deslocamento = casas as i64 - (completo.len() - n.len()) as i64 - 1;
        let expoente = exp
            .parse::<i64>()
            .ok()
            .and_then(|x| x.checked_add(deslocamento))
            .filter(|e| e.unsigned_abs() <= 9_000_000_000_000_000)
            .ok_or(fora)?;
        if s.starts_with('-') {
            return Err("Valor não pode ser negativo.");
        }
        Ok(Self {
            expoente,
            digitos: n.trim_end_matches('0').into(),
        })
    }
    fn exato(self, limite: u64) -> Calculo {
        if self.digitos.is_empty() {
            return Ok(inteiro(0));
        }
        let escala = self.digitos.len() as i64 - self.expoente - 1;
        let tamanho = (self.digitos.len() as i64)
            .max(self.expoente + 1)
            .max(escala + 1) as u64;
        if tamanho > limite {
            return Err(falha("Orçamento de recurso excedido: expansão de dígitos."));
        }
        // Nunca alocar em função de um expoente arbitrário enviado à ABI.
        if tamanho > 4096 {
            return Err(falha(LIMITE));
        }
        let n: BigInt = self.digitos.parse().map_err(|_| falha(LIMITE))?;
        let fator = BigInt::from(10).pow(escala.unsigned_abs() as u32);
        Ok(if escala < 0 {
            Q::from_integer(n * fator)
        } else {
            Q::new(n, fator)
        })
    }
}

pub(crate) fn numerico(p: &Json, comprimento: u64, digitos: u64) -> Calculo {
    let input = &p["input"];
    let bruto = &input["value"];
    match input["status"].as_str() {
        Some("provided") => {}
        Some("confirmed-zero" | "assumed-zero") if bruto == "0" => {}
        Some("absent" | "not-provided" | "not-applicable" | "invalid")
            if input.get("value").is_none() =>
        {
            return Err(falha(
                input["reason"]
                    .as_str()
                    .filter(|s| !aparar(s).is_empty())
                    .unwrap_or(ESTADO),
            ));
        }
        _ => return Err(falha(ESTADO)),
    }
    if bruto
        .as_str()
        .is_some_and(|s| s.encode_utf16().count() as u64 > comprimento)
    {
        return Err(falha(
            "Orçamento de recurso excedido: comprimento da entrada.",
        ));
    }
    let c = &p["constraints"];
    let extremo = |k: &str| -> Result<Option<Decimal>, Json> {
        match c.get(k) {
            Some(Json::Null) => Ok(None),
            Some(Json::String(s)) => Decimal::ler(s).map(Some).map_err(|_| falha(RESTRICOES)),
            _ => Err(falha(RESTRICOES)),
        }
    };
    let (min, max) = (extremo("minimum")?, extremo("maximum")?);
    let inclusivo = |k: &str| c[k].as_bool().ok_or_else(|| falha(RESTRICOES));
    let (inf, sup) = (
        inclusivo("minimumInclusive")?,
        inclusivo("maximumInclusive")?,
    );
    if let (Some(a), Some(b)) = (&min, &max) {
        if a > b || a == b && !(inf && sup) {
            return Err(falha(RESTRICOES));
        }
    }
    if bruto.is_null() || bruto.as_str().is_some_and(|s| aparar(s).is_empty()) {
        return Err(falha("Valor obrigatório."));
    }
    let v = Decimal::ler(
        bruto
            .as_str()
            .ok_or_else(|| falha("Valor deve ser texto."))?,
    )
    .map_err(falha)?;
    if min.is_some_and(|n| v < n || v == n && !inf) {
        return Err(falha("Valor abaixo do mínimo permitido."));
    }
    if max.is_some_and(|n| v > n || v == n && !sup) {
        return Err(falha("Valor acima do máximo permitido."));
    }
    v.exato(digitos)
}

pub(super) fn resolver(a: &Json) -> Result<Json, Json> {
    let obj = &a[0];
    let contexto = |p: &Json| escopo(&json!([p["provenance"]["scope"], a[2]]));
    let valido = |id: &Json| id.as_str().is_some_and(|s| !aparar(s).is_empty());
    if !valido(&obj["id"]) || contexto(obj)["status"] != "scope-matched" {
        return Err(falha(
            "Confira a identificação e o escopo do objetivo financeiro.",
        ));
    }
    let def = &obj["definition"];
    let limites = &a[3];
    let operando = |campo: &str, unidade: &str, positivo: bool| -> Result<(Q, Json), Json> {
        let (comprimento, digitos) = orcamento(limites).map_err(|e| falha(&e))?;
        let id = &def[campo];
        if !valido(id) {
            return Err(falha(REFERENCIA));
        }
        let mut lista = a[1]
            .as_array()
            .ok_or_else(|| falha(REFERENCIA))?
            .iter()
            .filter(|v| v["id"] == *id);
        let p = lista
            .next()
            .ok_or_else(|| falha("Parâmetro referenciado não encontrado."))?;
        if lista.next().is_some() {
            return Err(falha(
                "Mais de um parâmetro possui o ID solicitado; resolva a identidade ou precedência explicitamente.",
            ));
        }
        if p["unit"] != unidade {
            return Err(falha(&format!(
                "A unidade do parâmetro não corresponde ao contrato esperado: {unidade}."
            )));
        }
        let v = numerico(p, comprimento, digitos)?;
        let esc = contexto(p);
        if esc["status"] != "scope-matched" {
            return Err(falha(esc["reason"].as_str().unwrap_or(
                "O escopo do parâmetro não corresponde ao contexto declarado.",
            )));
        }
        if positivo && v == inteiro(0) {
            return Err(falha("O salário de referência deve ser positivo."));
        }
        let competencia = p["provenance"]
            .get("competence")
            .filter(|c| c.is_null() || c.is_string())
            .ok_or_else(|| falha("Confira a competência do parâmetro."))?;
        let registro = json!({"status":"ready","parameterId":id,"value":fr(&v),"inputStatus":p["input"]["status"],"competence":competencia});
        Ok((v, registro))
    };
    let (valor, entradas) = match def["kind"].as_str() {
        Some("absolute-net-profit") => {
            let (n, p) = operando("amountParameterId", "BRL/month", false)?;
            (n, vec![p])
        }
        Some("salary-fraction") => {
            let (s, p) = operando("salaryParameterId", "BRL/month", true)?;
            let (f, r) = operando("fractionParameterId", "ratio", false)?;
            let (comprimento, digitos) = orcamento(limites).map_err(|e| falha(&e))?;
            if [s.numer(), s.denom(), f.numer(), f.denom()]
                .iter()
                .any(|v| v.to_string().len() as u64 > comprimento)
            {
                return Err(falha(
                    "Orçamento de recurso excedido: comprimento da representação do racional.",
                ));
            }
            let n = s.numer() * f.numer();
            let d = s.denom() * f.denom();
            if n.to_string().len().max(d.to_string().len()) as u64 > digitos {
                return Err(falha(
                    "Orçamento de recurso excedido: materialização intermediária ultrapassa limite.",
                ));
            }
            (Q::new(n, d), vec![p, r])
        }
        _ => return Err(falha("Definição de objetivo não reconhecida.")),
    };
    Ok(
        json!({"status":"nominal","objectiveId":obj["id"],"unit":"BRL/month","value":fr(&valor),"inputs":entradas}),
    )
}
