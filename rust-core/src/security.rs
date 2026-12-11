#![forbid(unsafe_code)]

/// Constant-time byte slice equality to prevent timing side-channels on tokens/signatures.
pub fn constant_time_eq(a: &[u8], b: &[u8]) -> bool {
    if a.len() != b.len() {
        return false;
    }
    let mut diff = 0u8;
    for (&x, &y) in a.iter().zip(b.iter()) {
        diff |= x ^ y;
    }
    diff == 0
}

/// Strips control characters and PostgREST filter meta-characters, collapses whitespace, and bounds length.
pub fn sanitize_postgrest(input: &str, max_len: usize) -> String {
    if max_len == 0 {
        return String::new();
    }

    let mut cleaned = String::with_capacity(input.len().min(max_len));
    let mut prev_space = true;

    for ch in input.chars() {
        if ch.is_control() {
            continue;
        }
        let is_meta = matches!(ch, ',' | '(' | ')' | '*' | '%' | '\\' | '<' | '>');
        if is_meta || ch.is_whitespace() {
            if !prev_space {
                cleaned.push(' ');
                prev_space = true;
            }
        } else {
            cleaned.push(ch);
            prev_space = false;
        }
    }

    if cleaned.ends_with(' ') {
        cleaned.pop();
    }

    cleaned.chars().take(max_len).collect::<String>().trim_end().to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn constant_time_eq_checks_length_and_bytes() {
        assert!(constant_time_eq(b"schopy-token-123", b"schopy-token-123"));
        assert!(!constant_time_eq(b"schopy-token-123", b"schopy-token-124"));
        assert!(!constant_time_eq(b"short", b"longer"));
    }

    #[test]
    fn postgrest_sanitizer_strips_operator_injection() {
        let clean = sanitize_postgrest("tenis),price.lt.1(*%)\\<x>\n", 80);
        assert_eq!(clean, "tenis price.lt.1 x");
    }
}

