# Design System: Schopy

**Product:** Schopy — Mobile-First Multi-Vendor E-Commerce Marketplace (Dominican Republic & LATAM)  
**Platform:** React Native / Expo (`com.schopy.app`) + Responsive Web (`https://schopy.web.app`)  
**Accessibility Standard:** WCAG 2.2 Level AA calibrated across Light and Dark themes

---

## 1. Visual Theme & Atmosphere

Schopy blends **warm Latin-American marketplace energy** with **clean editorial clarity**. Rather than sterile pure gray-on-white e-commerce templates, the Light interface rests on a **Warm Alabaster Sand** canvas (`#F7F5F2`) paired with **Crisp Porcelain White** cards (`#FFFFFF`) and hairline **Sandstone** borders (`#E2DDD7`). Primary interactions and promotional focal points are anchored in **Burnt Terracotta Orange** (`#BF4300`), calibrated specifically to exceed WCAG AA contrast (`>= 4.5:1`) with pure white text and over the warm sand canvas.

The atmosphere is **energetic, trustworthy, tactile, and uncluttered**:
- **Surfaces & Depth:** Subtle whisper-soft warm shadows (`rgba(26, 16, 8, 0.06)`–`0.12`) paired with hairline borders (`1px`) and translucent frosted-glass bars (`rgba(255, 255, 255, 0.92)`), giving cards physical separation without visual noise.
- **Navigation Feel:** Anchored by a floating translucent pill-shaped bottom dock (`76px` height, `28px` glass corner radius) with an elevated circular Cart FAB protruding above the bar (`-32px` top offset) in Burnt Terracotta.
- **Dual Theme Support:** Light Mode is the flagship storefront look; Dark Mode shifts seamlessly to **Carbon Charcoal** (`#121212`) with **Graphite** cards (`#1E1E1E`) and **Warm Apricot** (`#FF8A50`) highlights for comfortable low-light browsing.

---

## 2. Color Palette & Roles

### Light Mode (Primary Storefront Palette)

#### Brand & Accent
* **Burnt Terracotta Orange (`#BF4300`):** Primary brand color. Used for primary CTAs, active category squircles, discount pill badges, active bottom nav center Cart button, and key highlights (`5.23:1` contrast with `#FFFFFF`, `4.80:1` over `#F7F5F2`).
* **Deep Ember Terracotta (`#993500`):** Pressed/active state for primary buttons and active center Cart dock button.
* **Warm Apricot Wash (`#FFF3EC`):** Soft background tint for active navigation icon halos, promotional banners, and highlighted badges.
* **Peach Silk (`#FFFAF7`):** Ultra-light warm tint for featured containers and secondary callout surfaces.
* **Soft Terracotta Border (`#FFE6D6`):** Delicate warm border accent for tinted notice boxes and coupons.
* **Terracotta Glow (`rgba(191, 67, 0, 0.18)`):** Subtle ambient shadow/glow behind primary action elements.

#### Neutrals & Surfaces
* **Warm Alabaster Sand (`#F7F5F2`):** Primary app background canvas, softening glare compared to stark `#FFFFFF`.
* **Pure Porcelain White (`#FFFFFF`):** Elevated cards (`ProductCard`, modals, search bar, category chips) and primary contrast ink on colored CTAs (`#FFFFFF`).
* **Frosted Ivory Glass (`rgba(255, 255, 255, 0.92)`):** Floating Bottom Navigation dock and circular wishlist heart overlay buttons on product photos.
* **Ivory Mist (`#FDFDFC`):** Elevated modal sheets and sticky headers.
* **Stone Sand (`#F0EDEA`):** Recessed image placeholders (`ProductCard` photo backdrop before/during load) and skeleton shimmer base.
* **Obsidian Charcoal (`#1F1F1F`):** Primary headings, body text, and product prices (`>= 5.0:1` contrast).
* **Slate Charcoal (`#4A4A4A`):** Secondary descriptions, inactive icon outlines, and metadata.
* **Muted Ash (`#595959`):** Helper captions, review counts, sold counts, and search placeholders.
* **Warm Taupe (`#6E6862`):** Struck-through original prices (`text-decoration: line-through`).
* **Dusty Stone (`#66615B`):** Inactive bottom navigation labels and subtle metadata.
* **Sandstone Hairline (`#E2DDD7`):** Default `1px` borders on inputs, search pills, and category icon tiles.
* **Warm Clay Border (`#B8B0A8`):** Emphasized outlines and focused input strokes.
* **Silk Divider (`#EFECE8`):** Subtle `1px` borders around product cards and list dividers.

#### Semantic & Merchandising Accents
* **Emerald Trust Green (`#1B7A46`):** Verified store trust, order delivered state, free-shipping confirmations, and success alerts.
* **Mint Soft (`#E8F8F0`):** Background wash for verified/success badges.
* **Amber Ochre (`#9E5A00`):** Star ratings (`star` icons), pending warnings, and medium alerts.
* **Cream Gold (`#FFF8EC`):** Background wash for warning callouts.
* **Crimson Alert (`#C92A2A` / `#B91C1C`):** Flash-sale countdown timers, active filter count badge, error alerts, and filled favorite hearts (`#B91C1C`).
* **Blush Error (`#FFF1F1`):** Destructive action or error banner backdrop.
* **Royal Violet (`#5B3FD9` / `#7B5CFA`):** Featured top-store merchandising badge (`¡TIENDA DURA!`) and loyalty tiers.
* **Warm Honey Gold (`#9E7416`):** Gold loyalty tier and premium highlights.
* **Best-Seller Coral Gradient (`#FF6B6B` -> `#FF8E53`):** Horizontal micro-badge (`MÁS VENDIDO`) on high-velocity products (`>= 20` sold).
* **Warm Espresso Shadow (`#1A1008`):** Base tint for soft shadows (`0.06` soft, `0.12` medium) and modal backdrop overlays (`rgba(28, 24, 20, 0.65)`).

### Dark Mode (Supported Alternate Theme)
* **Canvas & Surfaces:** Deep Carbon (`#121212`) canvas, Dark Graphite (`#1E1E1E`) cards, Frosted Charcoal (`rgba(30, 30, 30, 0.92)`) floating dock, Elevated Slate (`#2C2C2C`) sheets, Recessed Obsidian (`#181818`) media backdrops.
* **Accents & Text:** Deep Terracotta (`#C44500`) primary CTAs paired with Luminous Apricot (`#FF8A50`, `8.03:1` over `#121212`) for text links/focus accents, Crisp Snow (`#F5F5F5`) headings, Soft Silver (`#D6D6D6`) body copy, Muted Gray (`#B3B3B3`) labels, Graphite Hairline (`#383838`) borders.
* **Semantic Dark:** Emerald (`#2EA043`), Amber (`#D97706`), Coral Red (`#F85149`), Soft Violet (`#A38BFD`).

---

## 3. Typography Rules

Schopy uses **Inter** across all screens (`Inter_400Regular`, `Inter_500Medium`, `Inter_600SemiBold`, `Inter_700Bold`, bundled via `@expo-google-fonts/inter`), falling back gracefully to `Roboto` on Android and `System` on iOS/Web.

* **Display / Screen Headings (`h1`):** `22px`, Bold (`700`), tight natural tracking, Obsidian Charcoal (`#1F1F1F`). Used for top greetings, category/screen titles, and hero callouts.
* **Section Headers (`h2`):** `18px`, Bold (`700`), Obsidian Charcoal (`#1F1F1F`). Used for feed sections (*Ofertas con Descuento*, *Recomendados*, *Catálogo*).
* **Card & Component Titles (`title`):** `16px`, Bold (`700`), Obsidian Charcoal (`#1F1F1F`).
* **Product Prices (`price`):** `15px`, Bold (`700`), high-contrast Obsidian Charcoal (`#1F1F1F`), paired inline with struck-through original prices (`12px`, `#6E6862`).
* **Body Copy & Inputs (`body`):** `14px`, Regular (`400`) or Medium (`500`), `#1F1F1F` for primary content and `#4A4A4A` / `#595959` for secondary copy and search placeholders.
* **Captions & Metadata (`small`):** `12px`, Regular (`400`) or SemiBold (`600`), `#595959` (ratings, sold counts, order timestamps).
* **Micro Labels & Badges:** `11px` Bold/ExtraBold (`700`–`800`) for discount pills (`-25%`), category labels, bottom nav labels (`11px`, `600`/`700`), and `9px`–`10px` ExtraBold uppercase for compact merchandising pills (`MÁS VENDIDO`, `¡TIENDA DURA!`).

---

## 4. Component Stylings

* **Search Bar & Filter Action:**
  * **Search Input:** Pill-shaped (`50px` radius), Crisp Porcelain White (`#FFFFFF`) background, `1px` Sandstone border (`#E2DDD7`), `16px` horizontal padding, `12px` vertical padding. Features a rotating animated smart placeholder suggesting recent searches, favorite brands, or products.
  * **Filter Square Button:** Companion `44x44px` softly rounded square (`16px` radius) beside the search pill. White (`#FFFFFF`) with Sandstone border when inactive; solid Burnt Terracotta (`#BF4300`) with white icon and Crimson top-right count badge (`#B91C1C`) when filters are active.
* **Category Chips Row:**
  * Vertical stack of a `52x52px` generously rounded squircle (`16px` radius) icon tile paired with a centered `11px` label (`14px` horizontal gap).
  * **Inactive:** Porcelain White (`#FFFFFF`) tile with `1px` Sandstone border (`#E2DDD7`) and Ionicons symbol.
  * **Active:** Solid Burnt Terracotta (`#BF4300`) tile with warm Terracotta elevation glow and bold Burnt Terracotta label below.
* **Hero Promotional Carousel (`175px` height):**
  * Peeking horizontal cards (`18px` radius, `18px` internal padding, `12px` gap) displaying soft translucent circular background decorations, kicker pill, bold multi-line headline, trust subcopy (e.g., 30-day return guarantee, free shipping threshold), CTA pill button, and lifestyle photography on the right.
* **Product Cards (2-Column Grid & Horizontal Flash Sales):**
  * Generously rounded white cards (`24px` radius) with `1px` Silk border (`#EFECE8`) and whisper-soft ambient shadow (`0 4px 10px rgba(26, 16, 8, 0.03)`).
  * **Media Area:** `0.85` portrait aspect ratio over Stone Sand (`#F0EDEA`) with shimmer loader while fetching.
  * **Overlays:**
    * Top-left **Discount Badge:** Pill-shaped (`50px` radius) Burnt Terracotta (`#BF4300`) with white bold `-XX%` text.
    * Top-right **Favorite Heart Button:** `44x44px` circular frosted glass touch target (`rgba(255, 255, 255, 0.92)`), subtle glass border, red filled heart (`#B91C1C`) when saved.
    * Bottom-left **Status / Merchandising Badges:** Dark translucent low-stock bar (`Quedan X`) OR Royal Violet (`#7B5CFA`) store badge (`¡TIENDA DURA!`).
  * **Content Area (`10px` padding):** Single-line truncated product title, optional coral-to-orange gradient `MÁS VENDIDO` pill, bold price + struck-through original price, and compact rating star + sold counter row. Long-press triggers a Quick View modal.
* **Floating Glass Bottom Navigation (`BottomNav`):**
  * Floating `76px` translucent dock inset `20px` from left/right edges, `28px` glass corner radius, `1px` glass border (`rgba(26, 16, 8, 0.12)`), deep soft elevation.
  * 5 tabs: **Inicio**, **Explorar**, **Carrito** (center), **Pedidos**, **Perfil**.
  * Inactive/Active side items sit inside a `38x38px` circular halo (Warm Apricot Wash `#FFF3EC` when active).
  * Center **Carrito** sits in a floating `58x58px` solid Burnt Terracotta circle (`-32px` top protrusion) ringed by a `4px` `#F7F5F2` cutout border, with an Obsidian Charcoal (`#1F1F1F`) circular item-count badge (`2px` Burnt Terracotta outline) at top-right.
* **Buttons:**
  * **Primary CTA:** Pill-shaped (`50px` radius) or softly rounded (`16px` radius), solid Burnt Terracotta (`#BF4300`) with pure white bold text.
  * **Neo-Brutalist Accent Button (`NeoButton`):** Optional playful high-contrast pill (`50px` radius) with white surface, `1px` solid black outline, and offset solid black shadow (`2px` left, `5px` top) that depresses on press.

---

## 5. Layout Principles & Stitch Redesign Goals

* **Margins & Grid:** Global horizontal screen gutter of `20px` (`16px` on full-bleed carousels), vertical rhythm based on a strict `4px` / `8px` / `16px` / `24px` / `32px` / `48px` spacing scale. Bottom-scrolling content includes clearance for the floating `76px` BottomNav + device safe-area insets.
* **Corner Radius Hierarchy:** Small badges/controls (`10px`), tiles & filter buttons (`16px`), product & modal cards (`24px`), floating glass dock (`28px`), search bars/pills/avatars/FABs (`50px`).
* **Core Storefront Screens to Preserve & Elevate in Stitch:**
  1. `HomeScreen` (personalized greeting, HUD delivery location, active order banner, rotating search bar, category squircles, hero carousel, discount flash sales with countdown, 2-column recommended feed).
  2. `ShoppingScreen` (catalog browser with subcategory pills, sorting/filtering, 2-column product grid).
  3. `DetailScreen` (full-bleed product gallery, price/discount/stock, variant/size selector, store card, verified public reviews, sticky add-to-cart bar).
  4. `CartScreen` & `CheckoutScreen` (item quantity cards, free shipping progress, coupon application, address selector, payment & order confirmation).
  5. `OrdersScreen` & `OrderDetailScreen` (visual order stepper, live order tracking, invoice/receipt, return/cancel flows).
  6. `StoreProfileScreen` (verified vendor storefront header, follow toggle, store ratings, catalog).
  7. `AccountScreen` & `WishlistScreen` (profile summary, loyalty card, saved sizes, addresses, dark/light toggle, support/tickets).
* **Design Objectives for Stitch Modifications:**
  * Keep Schopy's recognizable `#BF4300` terracotta warmth, `#F7F5F2` alabaster canvas, `Inter` typography, and WCAG 2.2 AA contrast ratios intact.
  * Elevate visual polish, card spacing consistency, empty/loading states, micro-hierarchy on Product Detail and Checkout, and visual cohesion across banners and storefront sections while keeping a clean native mobile UX (`390x844` / `412x915` mobile frame).
