#![forbid(unsafe_code)]

fn fold_char(ch: char) -> Option<char> {
    match ch {
        'a'..='z' | '0'..='9' => Some(ch),
        'A'..='Z' => Some(ch.to_ascii_lowercase()),
        'á' | 'à' | 'ä' | 'â' | 'Á' | 'À' | 'Ä' | 'Â' => Some('a'),
        'é' | 'è' | 'ë' | 'ê' | 'É' | 'È' | 'Ë' | 'Ê' => Some('e'),
        'í' | 'ì' | 'ï' | 'î' | 'Í' | 'Ì' | 'Ï' | 'Î' => Some('i'),
        'ó' | 'ò' | 'ö' | 'ô' | 'Ó' | 'Ò' | 'Ö' | 'Ô' => Some('o'),
        'ú' | 'ù' | 'ü' | 'û' | 'Ú' | 'Ù' | 'Ü' | 'Û' => Some('u'),
        'ñ' | 'Ñ' => Some('n'),
        _ => None,
    }
}

/// Folds Spanish accents, lowercases ASCII, and normalizes delimiters to single spaces.
pub fn fold_spanish(input: &str) -> String {
    let mut out = String::with_capacity(input.len());
    let mut prev_space = true;

    for ch in input.chars() {
        if let Some(mapped) = fold_char(ch) {
            out.push(mapped);
            prev_space = false;
        } else if !prev_space {
            out.push(' ');
            prev_space = true;
        }
    }

    if out.ends_with(' ') {
        out.pop();
    }
    out
}

fn bigrams(s: &str) -> Vec<[u8; 2]> {
    let bytes = s.as_bytes();
    if bytes.len() < 2 {
        return Vec::new();
    }
    let mut out = Vec::with_capacity(bytes.len() - 1);
    for w in bytes.windows(2) {
        out.push([w[0], w[1]]);
    }
    out.sort_unstable();
    out.dedup();
    out
}

fn bigram_dice_score(q: &str, target: &str) -> u32 {
    if q.len() < 3 || target.len() < 3 {
        return 0;
    }
    let qb = bigrams(q);
    let tb = bigrams(target);
    if qb.is_empty() || tb.is_empty() {
        return 0;
    }

    let mut i = 0;
    let mut j = 0;
    let mut matches: u32 = 0;
    while i < qb.len() && j < tb.len() {
        match qb[i].cmp(&tb[j]) {
            core::cmp::Ordering::Equal => {
                matches += 1;
                i += 1;
                j += 1;
            }
            core::cmp::Ordering::Less => i += 1,
            core::cmp::Ordering::Greater => j += 1,
        }
    }

    let denom = (qb.len() + tb.len()) as u32;
    (matches * 2 * 700) / denom
}

/// Scores product relevance for Dominican Spanish catalog queries with typo tolerance.
pub fn score_product_relevance(
    query: &str,
    title: &str,
    category: &str,
    brand: &str,
    sold: u32,
    discount_pct: u32,
) -> u32 {
    let q = fold_spanish(query);
    if q.is_empty() {
        return 100 + sold.min(500) + discount_pct.min(90) * 2;
    }

    let t = fold_spanish(title);
    let c = fold_spanish(category);
    let b = fold_spanish(brand);

    let mut score: u32 = 0;
    if t == q {
        score += 3_000;
    } else if t.starts_with(&q) {
        score += 1_800;
    } else if t.contains(&q) {
        score += 1_200;
    }

    let title_words: Vec<&str> = t.split(' ').filter(|w| !w.is_empty()).collect();
    for tok in q.split(' ').filter(|w| !w.is_empty()) {
        if title_words.contains(&tok) {
            score += 500;
        } else if title_words.iter().any(|w| w.starts_with(tok)) {
            score += 300;
        } else if t.contains(tok) {
            score += 180;
        } else if c.contains(tok) || b.contains(tok) {
            score += 350;
        }
    }

    let dice_title = bigram_dice_score(&q, &t);
    let dice_cat = bigram_dice_score(&q, &c) / 2;
    score += dice_title.max(dice_cat);

    if score < 140 {
        return 0;
    }

    score + (sold.min(1_000) / 4) + (discount_pct.min(80) * 2)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn folds_spanish_diacritics_cleanly() {
        assert_eq!(fold_spanish("Sérum Vitamina C — Niños!"), "serum vitamina c ninos");
    }

    #[test]
    fn ranks_exact_accented_and_typo_queries_above_unrelated() {
        let exact = score_product_relevance("serum", "Sérum Vitamina C", "Belleza", "Glow", 30, 20);
        let typo = score_product_relevance("teniz", "Tenis Blancos", "Moda", "Urban", 20, 10);
        let unrelated = score_product_relevance("serum", "Martillo de Acero", "Hogar", "Tool", 500, 50);

        assert!(exact > 1_000);
        assert!(typo >= 140);
        assert_eq!(unrelated, 0);
    }
}

