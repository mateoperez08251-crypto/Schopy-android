#![forbid(unsafe_code)]

#[repr(i32)]
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TaxIdStatus {
    Invalid = 0,
    ValidRnc = 1,
    ValidCedula = 2,
    FormatOnlyRnc = 3,
    FormatOnlyCedula = 4,
}

/// Validates Dominican Republic RNC (9 digits, DGII Mod 11) and Cedula (11 digits, Luhn Mod 10).
pub fn validate_dominican_tax_id(raw: &str) -> TaxIdStatus {
    let digits: Vec<u8> = raw
        .bytes()
        .filter(|b| b.is_ascii_digit())
        .map(|b| b - b'0')
        .collect();

    if digits.is_empty() || digits.iter().all(|&d| d == 0) {
        return TaxIdStatus::Invalid;
    }

    match digits.len() {
        9 => {
            const WEIGHTS: [u32; 8] = [7, 9, 8, 6, 5, 4, 3, 2];
            let sum: u32 = digits[..8]
                .iter()
                .zip(WEIGHTS.iter())
                .map(|(&d, &w)| u32::from(d) * w)
                .sum();
            let expected = match sum % 11 {
                0 => 2,
                1 => 1,
                r => 11 - r,
            };
            if u32::from(digits[8]) == expected {
                TaxIdStatus::ValidRnc
            } else {
                TaxIdStatus::FormatOnlyRnc
            }
        }
        11 => {
            const WEIGHTS: [u32; 10] = [1, 2, 1, 2, 1, 2, 1, 2, 1, 2];
            let sum: u32 = digits[..10]
                .iter()
                .zip(WEIGHTS.iter())
                .map(|(&d, &w)| {
                    let p = u32::from(d) * w;
                    if p >= 10 {
                        (p / 10) + (p % 10)
                    } else {
                        p
                    }
                })
                .sum();
            let expected = (10 - (sum % 10)) % 10;
            if u32::from(digits[10]) == expected {
                TaxIdStatus::ValidCedula
            } else {
                TaxIdStatus::FormatOnlyCedula
            }
        }
        _ => TaxIdStatus::Invalid,
    }
}

/// Breaks down ITBIS (18% included) from taxable paid cents so subtotal + itbis == taxable exactly.
pub fn compute_ncf_breakdown_cents(total_paid_cents: i64, shipping_cents: i64) -> (i64, i64) {
    let taxable = (total_paid_cents - shipping_cents).max(0);
    let subtotal_gravado = ((taxable as f64) / 1.18).round() as i64;
    let itbis_18 = taxable - subtotal_gravado;
    (subtotal_gravado, itbis_18)
}

/// Derives a deterministic DGII NCF code (B02 consumo or B01 credito fiscal) from an order ID.
pub fn derive_ncf_code(order_id: &str, is_b01: bool) -> String {
    let digits: String = order_id.chars().filter(|c| c.is_ascii_digit()).collect();
    let tail = if !digits.is_empty() {
        let len = digits.len();
        let slice = if len > 8 { &digits[len - 8..] } else { &digits };
        format!("{slice:0>8}")
    } else {
        let mut hash: u64 = 0xcbf29ce484222325;
        for &b in order_id.as_bytes() {
            hash ^= u64::from(b);
            hash = hash.wrapping_mul(0x100000001b3);
        }
        let num = (hash % 100_000_000).max(1);
        format!("{num:08}")
    };

    let prefix = if is_b01 { "B01" } else { "B02" };
    format!("{prefix}{tail}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_rnc_and_cedula_checksums() {
        assert_eq!(validate_dominican_tax_id("1-01-01992-1"), TaxIdStatus::ValidRnc);
        assert_eq!(validate_dominican_tax_id("132489105"), TaxIdStatus::FormatOnlyRnc);
        assert_eq!(validate_dominican_tax_id("001-0000001-7"), TaxIdStatus::ValidCedula);
        assert_eq!(validate_dominican_tax_id("00100000019"), TaxIdStatus::FormatOnlyCedula);
        assert_eq!(validate_dominican_tax_id("000000000"), TaxIdStatus::Invalid);
        assert_eq!(validate_dominican_tax_id("12345"), TaxIdStatus::Invalid);
    }

    #[test]
    fn ncf_breakdown_conserves_centavos() {
        let (sub, itbis) = compute_ncf_breakdown_cents(280_000, 0);
        assert_eq!(sub + itbis, 280_000);
        assert_eq!(sub, 237_288);
        assert_eq!(itbis, 42_712);
    }

    #[test]
    fn derives_deterministic_ncf_codes() {
        assert_eq!(derive_ncf_code("SCH-49281", false), "B0200049281");
        assert_eq!(derive_ncf_code("SCH-49281", true), "B0100049281");
        let alpha_b02 = derive_ncf_code("ORD-ABC", false);
        assert!(alpha_b02.starts_with("B02"));
        assert_eq!(alpha_b02.len(), 11);
        assert_eq!(alpha_b02, derive_ncf_code("ORD-ABC", false));
    }
}

