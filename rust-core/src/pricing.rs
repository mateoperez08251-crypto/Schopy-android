#![forbid(unsafe_code)]

pub const DEFAULT_TAX_BPS: i64 = 0; // ADR-0001: sin ITBIS por ahora
pub const MAX_DISCOUNT_BPS: i64 = 5_000; // 50% max
pub const MAX_DISCOUNT_AMOUNT_CENTS: i64 = 500_000; // RD$ 5,000.00
pub const TAMPER_TOLERANCE_CENTS: i64 = 5; // 0.05

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct OrderTotals {
    pub shipping_cents: i64,
    pub taxes_cents: i64,
    pub discount_cents: i64,
    pub total_cents: i64,
    pub total_tampered: bool,
}

/// Computes coupon discount in integer cents matching Schopy's whole-unit rounding rules.
pub fn compute_coupon_discount_cents(
    subtotal_cents: i64,
    percent_bps: i64,
    fixed_amount_cents: i64,
) -> i64 {
    let safe_subtotal = subtotal_cents.max(0);
    if safe_subtotal == 0 {
        return 0;
    }

    let raw_cents = if percent_bps > 0 {
        let capped_bps = percent_bps.min(MAX_DISCOUNT_BPS);
        let whole_units =
            ((safe_subtotal as f64 / 100.0) * (capped_bps as f64 / 10_000.0)).round() as i64;
        whole_units * 100
    } else if fixed_amount_cents > 0 {
        let whole_units = (fixed_amount_cents as f64 / 100.0).round() as i64;
        whole_units * 100
    } else {
        0
    };

    raw_cents.clamp(0, MAX_DISCOUNT_AMOUNT_CENTS.min(safe_subtotal))
}

/// Computes authoritative dynamic shipping, configurable tax bps (0 by default),
/// clamped discount, and grand total in cents.
pub fn compute_order_totals_dynamic_cents(
    subtotal_cents: i64,
    discount_cents: i64,
    shipping_cents: i64,
    tax_bps: i64,
    client_total_cents: i64,
    has_client_total: bool,
) -> OrderTotals {
    let safe_subtotal = subtotal_cents.max(0);
    let safe_shipping = shipping_cents.max(0);
    let safe_tax_bps = tax_bps.max(0);
    let taxes_cents = if safe_tax_bps > 0 {
        ((safe_subtotal as f64) * (safe_tax_bps as f64 / 10_000.0)).round() as i64
    } else {
        0
    };
    let clamped_discount = discount_cents.clamp(0, MAX_DISCOUNT_AMOUNT_CENTS.min(safe_subtotal));
    let total_cents = (safe_subtotal - clamped_discount + safe_shipping + taxes_cents).max(0);
    let total_tampered =
        has_client_total && (client_total_cents - total_cents).abs() > TAMPER_TOLERANCE_CENTS;

    OrderTotals {
        shipping_cents: safe_shipping,
        taxes_cents,
        discount_cents: clamped_discount,
        total_cents,
        total_tampered,
    }
}

/// Default order totals helper using ADR-0001 default tax rate (0 bps).
pub fn compute_order_totals_cents(
    subtotal_cents: i64,
    discount_cents: i64,
    shipping_cents: i64,
    client_total_cents: i64,
    has_client_total: bool,
) -> OrderTotals {
    compute_order_totals_dynamic_cents(
        subtotal_cents,
        discount_cents,
        shipping_cents,
        DEFAULT_TAX_BPS,
        client_total_cents,
        has_client_total,
    )
}

/// Returns true if client-submitted unit price differs from authoritative catalog price beyond tolerance.
pub fn is_price_tampered(client_price_cents: i64, server_price_cents: i64) -> bool {
    (client_price_cents - server_price_cents).abs() > TAMPER_TOLERANCE_CENTS
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn order_totals_apply_dynamic_shipping_and_zero_tax_by_default() {
        let res = compute_order_totals_cents(10_000, 0, 19_500, 1, true);
        assert_eq!(res.shipping_cents, 19_500);
        assert_eq!(res.taxes_cents, 0);
        assert_eq!(res.total_cents, 29_500);
        assert!(res.total_tampered);
    }

    #[test]
    fn free_shipping_and_discount_preserve_centavos() {
        let res = compute_order_totals_dynamic_cents(160_000, 80_000, 0, 0, 80_000, true);
        assert_eq!(res.shipping_cents, 0);
        assert_eq!(res.taxes_cents, 0);
        assert_eq!(res.discount_cents, 80_000);
        assert_eq!(res.total_cents, 80_000);
        assert!(!res.total_tampered);
    }

    #[test]
    fn coupon_percent_is_capped_at_50_percent_and_5000_dop() {
        assert_eq!(compute_coupon_discount_cents(10_000, 1_000, 0), 1_000);
        assert_eq!(compute_coupon_discount_cents(10_000, 9_000, 0), 5_000);
        assert_eq!(compute_coupon_discount_cents(2_000_000, 5_000, 0), 500_000);
    }

    #[test]
    fn unit_price_tamper_tolerance() {
        assert!(!is_price_tampered(10_003, 10_000));
        assert!(is_price_tampered(1, 10_000));
    }
}
