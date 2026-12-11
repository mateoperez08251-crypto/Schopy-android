use core::slice;
use std::alloc::{alloc, dealloc, Layout};
use std::cell::RefCell;

use crate::{dgii, pricing, search, security};

thread_local! {
    static LAST_BUF: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
    static LAST_TOTALS: RefCell<[i64; 5]> = const { RefCell::new([0; 5]) };
    static LAST_NCF_PAIR: RefCell<[i64; 2]> = const { RefCell::new([0; 2]) };
}

fn store_last_bytes(bytes: &[u8]) -> usize {
    LAST_BUF.with(|buf| {
        let mut b = buf.borrow_mut();
        b.clear();
        b.extend_from_slice(bytes);
        b.len()
    })
}

/// # Safety
/// Caller must guarantee `ptr` points to `len` readable bytes allocated in WASM linear memory.
unsafe fn slice_from_raw<'a>(ptr: *const u8, len: usize) -> &'a [u8] {
    if ptr.is_null() || len == 0 {
        &[]
    } else {
        slice::from_raw_parts(ptr, len)
    }
}

/// # Safety
/// `len` bytes must be deallocated later with `wasm_dealloc(ptr, len)`.
#[no_mangle]
pub unsafe extern "C" fn wasm_alloc(len: usize) -> *mut u8 {
    let size = len.max(1);
    match Layout::from_size_align(size, 1) {
        Ok(layout) => alloc(layout),
        Err(_) => core::ptr::null_mut(),
    }
}

/// # Safety
/// `ptr` must have been allocated by `wasm_alloc(len)` and not already freed.
#[no_mangle]
pub unsafe extern "C" fn wasm_dealloc(ptr: *mut u8, len: usize) {
    if ptr.is_null() {
        return;
    }
    let size = len.max(1);
    if let Ok(layout) = Layout::from_size_align(size, 1) {
        dealloc(ptr, layout);
    }
}

#[no_mangle]
pub extern "C" fn wasm_last_buf_ptr() -> *const u8 {
    LAST_BUF.with(|buf| buf.borrow().as_ptr())
}

#[no_mangle]
pub extern "C" fn wasm_last_buf_len() -> usize {
    LAST_BUF.with(|buf| buf.borrow().len())
}

#[no_mangle]
pub extern "C" fn wasm_totals_field(idx: usize) -> i64 {
    LAST_TOTALS.with(|t| t.borrow().get(idx).copied().unwrap_or(0))
}

#[no_mangle]
pub extern "C" fn wasm_ncf_field(idx: usize) -> i64 {
    LAST_NCF_PAIR.with(|p| p.borrow().get(idx).copied().unwrap_or(0))
}

#[no_mangle]
pub extern "C" fn wasm_compute_coupon_discount(
    subtotal_cents: i64,
    percent_bps: i64,
    fixed_cents: i64,
) -> i64 {
    pricing::compute_coupon_discount_cents(subtotal_cents, percent_bps, fixed_cents)
}

#[no_mangle]
pub extern "C" fn wasm_compute_order_totals_dynamic(
    subtotal_cents: i64,
    discount_cents: i64,
    shipping_cents: i64,
    tax_bps: i64,
    client_total_cents: i64,
    has_client_total: i32,
) -> i64 {
    let totals = pricing::compute_order_totals_dynamic_cents(
        subtotal_cents,
        discount_cents,
        shipping_cents,
        tax_bps,
        client_total_cents,
        has_client_total != 0,
    );
    LAST_TOTALS.with(|t| {
        let mut arr = t.borrow_mut();
        arr[0] = totals.shipping_cents;
        arr[1] = totals.taxes_cents;
        arr[2] = totals.discount_cents;
        arr[3] = totals.total_cents;
        arr[4] = if totals.total_tampered { 1 } else { 0 };
    });
    totals.total_cents
}

#[no_mangle]
pub extern "C" fn wasm_compute_order_totals(
    subtotal_cents: i64,
    discount_cents: i64,
    client_total_cents: i64,
    has_client_total: i32,
) -> i64 {
    wasm_compute_order_totals_dynamic(
        subtotal_cents,
        discount_cents,
        0,
        pricing::DEFAULT_TAX_BPS,
        client_total_cents,
        has_client_total,
    )
}

#[no_mangle]
pub extern "C" fn wasm_is_price_tampered(client_cents: i64, server_cents: i64) -> i32 {
    i32::from(pricing::is_price_tampered(client_cents, server_cents))
}

/// # Safety
/// `ptr` must point to `len` valid UTF-8 bytes.
#[no_mangle]
pub unsafe extern "C" fn wasm_validate_tax_id(ptr: *const u8, len: usize) -> i32 {
    let raw = core::str::from_utf8(slice_from_raw(ptr, len)).unwrap_or("");
    dgii::validate_dominican_tax_id(raw) as i32
}

#[no_mangle]
pub extern "C" fn wasm_compute_ncf_breakdown(total_paid_cents: i64, shipping_cents: i64) -> i64 {
    let (subtotal_gravado, itbis_18) =
        dgii::compute_ncf_breakdown_cents(total_paid_cents, shipping_cents);
    LAST_NCF_PAIR.with(|p| {
        let mut pair = p.borrow_mut();
        pair[0] = subtotal_gravado;
        pair[1] = itbis_18;
    });
    subtotal_gravado
}

/// # Safety
/// `ptr` must point to `len` valid UTF-8 bytes.
#[no_mangle]
pub unsafe extern "C" fn wasm_derive_ncf_code(
    ptr: *const u8,
    len: usize,
    is_b01: i32,
) -> usize {
    let order_id = core::str::from_utf8(slice_from_raw(ptr, len)).unwrap_or("");
    let code = dgii::derive_ncf_code(order_id, is_b01 != 0);
    store_last_bytes(code.as_bytes())
}

/// # Safety
/// All `(ptr, len)` pairs must reference valid UTF-8 slices in linear memory.
#[no_mangle]
#[allow(clippy::too_many_arguments)]
pub unsafe extern "C" fn wasm_score_product(
    q_ptr: *const u8,
    q_len: usize,
    t_ptr: *const u8,
    t_len: usize,
    c_ptr: *const u8,
    c_len: usize,
    b_ptr: *const u8,
    b_len: usize,
    sold: u32,
    discount_pct: u32,
) -> u32 {
    let q = core::str::from_utf8(slice_from_raw(q_ptr, q_len)).unwrap_or("");
    let t = core::str::from_utf8(slice_from_raw(t_ptr, t_len)).unwrap_or("");
    let c = core::str::from_utf8(slice_from_raw(c_ptr, c_len)).unwrap_or("");
    let b = core::str::from_utf8(slice_from_raw(b_ptr, b_len)).unwrap_or("");
    search::score_product_relevance(q, t, c, b, sold, discount_pct)
}

/// # Safety
/// `ptr` must point to `len` valid UTF-8 bytes.
#[no_mangle]
pub unsafe extern "C" fn wasm_sanitize_postgrest(
    ptr: *const u8,
    len: usize,
    max_len: usize,
) -> usize {
    let raw = core::str::from_utf8(slice_from_raw(ptr, len)).unwrap_or("");
    let cleaned = search_sanitize_helper(raw, max_len);
    store_last_bytes(cleaned.as_bytes())
}

fn search_sanitize_helper(raw: &str, max_len: usize) -> String {
    security::sanitize_postgrest(raw, max_len)
}

/// # Safety
/// `(a_ptr, a_len)` and `(b_ptr, b_len)` must reference valid byte slices.
#[no_mangle]
pub unsafe extern "C" fn wasm_constant_time_eq(
    a_ptr: *const u8,
    a_len: usize,
    b_ptr: *const u8,
    b_len: usize,
) -> i32 {
    let a = slice_from_raw(a_ptr, a_len);
    let b = slice_from_raw(b_ptr, b_len);
    i32::from(security::constant_time_eq(a, b))
}

