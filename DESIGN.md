# Schopy — Documento de Diseno Completo

> E-commerce mobile app (React Native + Expo) orientada al mercado dominicano.
> Marketplace de moda, calzado, accesorios y lifestyle con soporte IA integrado.

---

## 1. Vision del Producto

**Schopy** es una app de compras mobile-first que combina:
- Marketplace multi-vendedor (tiendas locales dominicanas)
- Estetica premium (warm neutrals + coral-orange accent)
- Soporte al cliente con IA (Claude) integrado
- Localizacion dominicana (RD$, ITBIS 18%, provincias)

---

## 2. Arquitectura Tecnica

### Stack
| Capa | Tecnologia |
|------|-----------|
| Framework | React Native + Expo SDK 51 |
| Navegacion | React Navigation 6 (Tab + Stack) |
| Estado global | Zustand (persist con AsyncStorage) |
| Backend/DB | Firebase Firestore |
| Auth | Firebase Auth |
| IA Soporte | Claude API (via `claudeApi.js`) |
| Estilos | StyleSheet nativo (sin Tailwind) |
| Iconos | Ionicons (@expo/vector-icons) |
| Haptics | expo-haptics |

### Estructura de Carpetas

```
src/
  screens/          # 33 pantallas
  components/       # 53 componentes (+ subdirectorios)
    product-detail/ # ProductGallery, ProductReviews, ProductSpecs, ProductBottomBar
    checkout/       # AddressHeader, CheckoutItemCard, DeliveryGuarantee, PaymentMethodSelector, PriceSummary
  config/           # firebaseConfig, constants, claudeConfig, supportKnowledge
  data/             # mockProducts, mockUser
  middleware/       # apiMiddleware, authGuard, security, sessionManager
  navigation/       # AppNavigator (unico archivo)
  repositories/     # ChatRepository, BannerRepository
  store/
    useStore.js     # Store principal
    slices/         # 7 slices: auth, cart, products, user, settings, orders, security
  theme/            # colors, spacing, typography, ThemeProvider, DetailTheme
  utils/            # secureStorage, validators, firebaseErrors, claudeApi, searchAI, geo, usersDb
```

---

## 3. Sistema de Diseno

### 3.1 Paleta de Colores

**Light Mode:**
| Token | Valor | Uso |
|-------|-------|-----|
| `primary` | `#FF6600` | CTAs, badges, iconos activos |
| `primarySoft` | `#FFF3EC` | Fondos de banners suaves |
| `primaryGlow` | `rgba(255,122,61,0.18)` | Glows y acentos sutiles |
| `background` | `#F7F5F2` | Fondo general (warm off-white) |
| `surface` | `#FFFFFF` | Cards, modales |
| `surfaceGlass` | `rgba(255,255,255,0.82)` | Glassmorphism |
| `surfaceElevated` | `#FDFDFC` | Cards elevadas |
| `text` | `#2C2C2C` | Texto principal (deep charcoal) |
| `textSecondary` | `#5A5A5A` | Texto secundario |
| `textMuted` | `#6D6D6D` | Labels, placeholders |
| `textLight` | `#9B9590` | Hints, iconos inactivos |
| `border` | `#EDE9E4` | Bordes de cards |
| `borderStrong` | `#D8D2CC` | Bordes enfatizados |
| `success` | `#2EAE6D` | Estados exitosos |
| `danger` | `#FF6B6B` | Errores, eliminacion |
| `dangerStrong` | `#E84040` | Alertas criticas |
| `warning` | `#F5A623` | Alertas |
| `gold` | `#D4A843` | Premium/loyalty |
| `purple` | `#7B5CFA` | Acentos especiales |
| `overlay` | `rgba(28,24,20,0.55)` | Modales overlay |

**Dark Mode:** Paleta invertida completa (`darkColors`). Primary sube a `#FF7A3D` para mayor visibilidad. Backgrounds: `#121212` base, `#1E1E1E` surface.

### 3.2 Tipografia

| Token | Size | Weight | Uso |
|-------|------|--------|-----|
| `h1` | 22px | 700 | Titulos de pantalla |
| `h2` | 18px | 700 | Titulos de seccion |
| `title` | 16px | 700 | Subtitulos, card titles |
| `body` | 14px | 400 | Texto general |
| `small` | 12px | 400 | Labels, captions |
| `price` | 15px | 700 | Precios |

Familia: System (iOS) / Roboto (Android).

### 3.3 Espaciado y Radios

**Spacing:**
| Token | Valor |
|-------|-------|
| `xs` | 4px |
| `sm` | 8px |
| `md` | 16px |
| `lg` | 24px |
| `xl` | 32px |
| `xxl` | 48px |

**Radius:**
| Token | Valor | Uso |
|-------|-------|-----|
| `sm` | 10px | Botones pequenos, chips |
| `md` | 16px | Inputs, badges |
| `card` | 24px | Cards principales |
| `pill` | 50px | Pills, CTAs grandes |
| `glass` | 28px | Elementos glassmorphism |

**Layout:**
- `bottomNavHeight`: 76px
- `screenPadding`: 20px

### 3.4 Elevacion y Sombras

| Token | Valor |
|-------|-------|
| `shadowSoft` | `rgba(26,16,8,0.06)` |
| `shadowMedium` | `rgba(26,16,8,0.12)` |
| `surfaceGlass` | `rgba(255,255,255,0.82)` |
| `glassBorder` | `rgba(255,255,255,0.45)` |

Estetica glass/acrilica en BottomNav y modales.

---

## 4. Navegacion

### 4.1 Flujo de Auth

```
[No logueado]
  Login ──> Register
         ──> ForgotPassword

[Logueado]
  Tabs ──> (todas las pantallas stack)
```

Session middleware: token refresh cada 55 min, logout automatico por expiracion.

### 4.2 Bottom Navigation (5 tabs)

| Tab | Icono | Label | Pantalla |
|-----|-------|-------|----------|
| Inicio | `home` / `home-outline` | Inicio | HomeScreen |
| Explorar | `compass` / `compass-outline` | Explorar | ShoppingScreen |
| Carrito | `bag-handle` / `bag-handle-outline` | Carrito | CartScreen (badge count) |
| Pedidos | `cube` / `cube-outline` | Pedidos | OrdersScreen |
| Perfil | `person` / `person-outline` | Perfil | AccountScreen |

BottomNav custom con glassmorphism, badge naranja en carrito, gap dinamico con `insets.bottom`.

### 4.3 Mapa de Pantallas Completo (33 pantallas)

```
AUTH (no logueado):
  LoginScreen
  RegisterScreen
  ForgotPasswordScreen

TABS (logueado):
  HomeScreen
  ShoppingScreen
  CartScreen
  OrdersScreen
  AccountScreen

PRODUCTO:
  DetailScreen              # Detalle de producto
  SearchScreen              # Busqueda full-screen (animation: fade)
  SearchResultsScreen       # Resultados (animation: slide_from_bottom)

CHECKOUT:
  CheckoutScreen            # Proceso de pago
  OrderConfirmationScreen   # Confirmacion post-compra (gestureEnabled: false)

PERFIL / CONFIG:
  ConfigScreen              # Configuracion general
  ProfileSettingsScreen     # Editar perfil
  AddressesScreen           # Direcciones guardadas
  NotificationsScreen       # Centro de notificaciones
  NotificationsSettingsScreen # Config notificaciones
  SecuritySettingsScreen    # Seguridad (password, 2FA)
  LanguageCurrencyScreen    # Idioma y moneda
  MySizesScreen             # Guia de tallas personal
  CouponsScreen             # Cupones disponibles
  WishlistScreen            # Lista de deseos

SOPORTE:
  SupportScreen             # Hub de soporte
  SupportChatScreen         # Chat IA (Claude)
  TicketsScreen             # Historial de tickets
  VendorChatScreen          # Chat con vendedor

MARKETPLACE:
  StoreProfileScreen        # Perfil de tienda/vendedor

LEGAL:
  TermsScreen               # Terminos y condiciones
  PoliciesScreen            # Politicas
  GuaranteePolicyScreen     # Garantias (animation: slide_from_bottom)

ADMIN:
  AdminAIChatScreen         # Chat IA admin
```

Animaciones: `slide_from_right` por defecto, excepciones anotadas arriba.

---

## 5. Pantallas — Diseno Detallado

### 5.1 HomeScreen (Inicio)

**Layout:** ScrollView vertical con pull-to-refresh.

**Secciones (orden top-to-bottom):**
1. **Header** — Saludo dinamico (`greetingByHour()`: Buenos dias/tardes/noches), avatar usuario (inicial como fallback), nombre, icono notificaciones
2. **HudLocation** — Ubicacion de entrega actual
3. **ActiveOrderBanner** — Banner de pedido activo con stepper (si existe)
4. **SearchBar** — Barra de busqueda con icono filtro + badge de filtros activos
5. **CategoryChipsRow** — Pills horizontales de categorias (default: "Todo")
6. **SubcategoryPills** — Sub-filtros contextuales por categoria
7. **HeroCarousel** — Carousel principal de banners hero (auto-play)
8. **OfertasLocasHero** — Banner animado "Ofertas Locas"
9. **FlashSalesRow** — Row horizontal con countdown timer (`formatTime()`)
10. **PromoBannerPair** — Par de banners promocionales side-by-side
11. **HeroPromoCarousel** — Segundo carousel promocional
12. **CategoryBanner** — Banner de categoria destacada
13. **DynamicBanner** — Banners dinamicos desde Firestore
14. **SectionHeader + ProductCard grid** — Grid de productos 2 columnas
15. **RecentlyViewedRow** — Vistos recientemente (horizontal scroll)
16. **GuaranteeBanner** — Banner de garantias de compra

**Interacciones:**
- Pull-to-refresh → skeleton loading (SkeletonProductGrid, SkeletonBanner)
- Filtros avanzados via FilterModal
- Tap en producto → DetailScreen + `pushRecentlyViewed()`
- Tap en search → SearchScreen + `trackSearch()`
- Haptic feedback en interacciones

### 5.2 ShoppingScreen (Explorar)

**Layout:** FlatList con header complejo.

**Secciones:**
1. **SearchBar** con badge de filtros activos
2. **CategorySidebar** — Sidebar vertical de categorias (siempre visible, izquierda)
3. **OrangeBanner** — Banner promocional naranja
4. **ProductCard grid** — Grid 2 columnas con triple filtrado: categoria + busqueda + filtros avanzados
5. **FilterModal** — Modal con filtros: precio min/max, talla, rating, envio gratis, descuento

**Estado:** Pull-to-refresh, skeleton loading, parametro de busqueda via route params.

### 5.3 DetailScreen (Detalle de Producto)

**Layout:** ScrollView con bottom bar fija.

**Secciones:**
1. **ProductGallery** — Carousel de imagenes con zoom/pan (PanResponder), indicador de pagina
2. **Info basica** — Nombre, precio actual, precio original tachado, % descuento, rating stars, reviews count
3. **Selector de variantes** — Talla, color, material, rodada, etc. (DIM_LABELS dinamicos, via VariantModal)
4. **Guia de tallas** — Tabla XS-XXL con conversion Dominicano/US/EU
5. **ProductSpecs** — Especificaciones tecnicas del producto
6. **ProductReviews** — Reviews con avatars, rating stars, imagenes adjuntas, likes, fechas
7. **Productos relacionados** — Row horizontal de productos similares
8. **ProductBottomBar** — Barra fija inferior: boton wishlist + agregar al carrito + comprar ahora

**Modales:**
- VariantModal — Seleccion de variante con dimensiones dinamicas
- ShippingInfoModal — Info de envio y tiempos
- ReviewsModal — Vista expandida de todas las reviews
- PolicyModal — Politicas del producto/tienda

**Data:** Producto cargado desde Firestore via `getDoc(doc(db, ...))`.

### 5.4 CartScreen (Carrito)

**Componentes:**
- Lista de **CartItem** — Imagen, nombre, variante seleccionada, controles qty (+/-), precio, boton eliminar
- **CartModal** — Vista rapida mini-cart accessible desde cualquier pantalla
- Resumen de precios (subtotal, envio, impuesto)
- CTA "Ir al Checkout"

### 5.5 CheckoutScreen

**Secciones (scroll):**
1. **RotatingBanner** — 3 mensajes rotativos (3.5s): seguridad, sin cargos importacion, devoluciones gratis
2. **AddressHeader** — Direccion de envio (detecta provincia auto via `detectarProvincia()`)
3. **CheckoutItemCard** — Lista compacta de items del carrito
4. **PaymentMethodSelector** — Metodos de pago con logos de procesadores
5. **Campo de cupon** — Input para codigo de descuento
6. **DeliveryGuarantee** — Iconos + texto de garantias de entrega
7. **PriceSummary** — Subtotal, envio ($5.98 USD o gratis si >= RD$1,500), ITBIS 18%, total final
8. **CTA Confirmar** — Boton principal de confirmacion con ActivityIndicator

### 5.6 OrdersScreen (Pedidos)

**Secciones:**
1. **Status chips horizontales** — Todos, Procesando, Enviado, Entregado, Devolucion
2. **Lista de ordenes** — Card por orden: thumbnail, titulo, qty, total, fecha, nombre tienda, status badge con color
3. **EmptyState** — Icono + "No tienes pedidos" + CTA explorar
4. **GuaranteeBanner** — Garantias de compra

Tap en orden → **OrderDetailScreen** con **OrderStepper** (stepper visual con Pulse animation, STATUS_TO_INDEX mapping).

### 5.7 AccountScreen (Perfil)

**Secciones:**
1. **Header usuario** — Avatar circular (foto o inicial como fallback), nombre, email
2. **Order status chips** — Grid de chips rapidos: Procesando, Enviando, Entregado, Devoluciones, Cancelados (cada uno con icono)
3. **ActivityCards** — Tarjetas de actividad reciente (Pill component)
4. **WalletCards** — Saldo disponible, puntos acumulados, cupones activos
5. **Marcas favoritas** — Row horizontal con imagenes de marcas
6. **Tallas guardadas** — Pills con tallas del usuario
7. **QuickSupport** — Card de acceso rapido a soporte
8. **Menu de navegacion** — Lista de opciones hacia Config, Direcciones, Seguridad, etc.

### 5.8 SupportChatScreen (Chat IA)

**Interfaz tipo mensajeria:**
- Burbujas de chat (bot izquierda, usuario derecha)
- **Quick replies** — Botones de respuestas rapidas sugeridas (desde `supportKnowledge.js`)
- **Input** con boton de envio de imagenes (expo-image-picker) + texto
- **Indicador "escribiendo"** con ActivityIndicator
- **Escalacion automatica** a humano despues de 5 respuestas bot (`MAX_BOT_RESPONSES`)
- **Rating modal** post-conversacion
- **Persistencia** completa en Firestore via `ChatRepository`
- **System prompt** configurable via `claudeConfig.js`

Soporta retomar tickets existentes (param `ticket`) y mensajes pre-cargados (param `preMessage`).

### 5.9 SearchScreen / SearchResultsScreen

- **SearchScreen** — Full-screen (fade animation): historial de busquedas guardado, sugerencias contextuales
- **SearchResultsScreen** — Grid de resultados (slide_from_bottom): BottomSheet con filtros, ordenamiento

### 5.10 Pantallas de Configuracion

| Pantalla | Contenido |
|----------|-----------|
| ConfigScreen | Lista opciones + ChangelogModal + DeleteAccountSheet + LogoutSheet |
| ProfileSettingsScreen | Editar nombre, email, foto (con validacion `MAX_TEXT_FIELD`) |
| AddressesScreen | CRUD de direcciones de envio |
| SecuritySettingsScreen | Cambiar password, opciones de seguridad |
| NotificationsSettingsScreen | Toggles por tipo de notificacion |
| LanguageCurrencyScreen | Selector idioma (LANGUAGES[]) + moneda (CURRENCIES[]) |
| MySizesScreen | Tabla conversiones (SIZE_CATEGORIES[] + CONVERSIONS[]) |
| CouponsScreen | Lista de cupones disponibles y usados |

---

## 6. Componentes Reutilizables (53+)

### 6.1 Navegacion y Layout
| Componente | Descripcion |
|-----------|-------------|
| `BottomNav` | Tab bar custom glassmorphism con badge naranja |
| `SearchBar` | Input busqueda + icono filtro + badge filtros activos |
| `SectionHeader` | Titulo seccion con enlace "Ver todo" |
| `EmptyState` | Estado vacio generico (icono + texto + CTA) |
| `ErrorBoundary` | React error boundary para catch de crashes |
| `SafeImage` | Image con fallback en error de carga |

### 6.2 Productos
| Componente | Descripcion |
|-----------|-------------|
| `ProductCard` | Card producto (imagen, nombre, precio, rating, wishlist heart) |
| `ProductGallery` | Carousel imagenes con zoom/pan gesture |
| `ProductSpecs` | Tabla especificaciones tecnicas |
| `ProductReviews` | Seccion reviews con avatars y rating |
| `ProductBottomBar` | Barra fija: wishlist + add to cart + buy now |
| `CartItem` | Item carrito con qty +/- controls |
| `CartModal` | Mini-cart modal accesible globalmente |
| `VariantModal` | Selector variantes multi-dimension |
| `QuickViewModal` | Vista rapida producto sin navegar |
| `FilterModal` | Filtros avanzados (precio, talla, rating, envio, descuento) |

### 6.3 Banners y Promociones (15 componentes)
| Componente | Descripcion |
|-----------|-------------|
| `HeroCarousel` | Carousel principal (SLIDES[], auto-play, SCREEN_W) |
| `HeroPromoCarousel` | Carousel secundario promocional |
| `OfertasLocasHero` | Banner animado "Ofertas Locas" |
| `FlashSalesRow` | Row horizontal con countdown timer |
| `PromoBannerPair` | Par de banners side-by-side |
| `CategoryBanner` | Banner grande de categoria |
| `DynamicBanner` | Banner cargado dinamicamente desde Firestore |
| `OrangeBanner` | Banner promocional naranja |
| `MarketingBanner` | Banner de marketing generico |
| `MicroBanner` | Mini banner informativo |
| `TrustMicroBanner` | Micro banner de confianza |
| `TrustPromoBanner` | Banner confianza + promocion |
| `GuaranteeBanner` | Banner garantias de compra |
| `ServicesBanner` | Banner de servicios |
| `FreeShippingCoupon` | Coupon visual envio gratis |

### 6.4 Categorias
| Componente | Descripcion |
|-----------|-------------|
| `CategoryChipsRow` | Row horizontal de chips categoria |
| `CategoryChip` | Chip individual categoria |
| `CategorySidebar` | Sidebar vertical de categorias |
| `SubcategoryCircles` | Circulos de subcategoria |
| `SubcategoryPills` | Pills de subcategoria |

### 6.5 Orden y Checkout
| Componente | Descripcion |
|-----------|-------------|
| `OrderStepper` | Stepper visual progreso (Pulse animation, STEPS[], STATUS_TO_INDEX) |
| `ActiveOrderBanner` | Banner pedido activo con stepper mini |
| `CheckoutItemCard` | Card item en checkout |
| `AddressHeader` | Direccion envio con deteccion provincia |
| `PaymentMethodSelector` | Selector metodo pago (METHODS[], PAYMENT_LOGOS) |
| `PriceSummary` | Resumen precios desglosado |
| `DeliveryGuarantee` | Garantias entrega (GUARANTEES[]) |

### 6.6 Cuenta y Social
| Componente | Descripcion |
|-----------|-------------|
| `ActivityCards` | Cards actividad reciente (con Pill) |
| `WalletCards` | Cards wallet/saldo/puntos |
| `LoyaltyCard` | Tarjeta programa lealtad |
| `QuickSupport` | Card acceso rapido soporte |
| `StoryCircles` | Historias circulares tipo Instagram |
| `InterestsRow` | Row intereses del usuario |
| `RecentlyViewedRow` | Row productos vistos recientemente |
| `HudLocation` | Indicador ubicacion entrega |
| `RotatingInfoText` | Texto informativo rotativo |

### 6.7 Modales y Feedback
| Componente | Descripcion |
|-----------|-------------|
| `ConfirmModal` | Modal confirmacion generico (titulo + mensaje + CTA) |
| `InvoiceModal` | Modal factura (fmt(), pad(), nowStr()) |
| `ReceiptModal` | Modal recibo de compra |
| `ReviewsModal` | Modal todas las reviews |
| `ShippingInfoModal` | Modal info envio y tiempos |
| `PolicyModal` | Modal politicas producto/tienda |
| `LogoutSheet` | Bottom sheet confirmacion logout |
| `Toast` | Sistema notificaciones toast (useToast() hook) |
| `Skeleton` / `SkeletonCard` | Loading skeletons animados |

---

## 7. Estado Global (Zustand)

### Store principal: `useStore`

Persistido en AsyncStorage con `partialize`. 7 slices composables:

| Slice | Responsabilidad | Datos persistidos |
|-------|----------------|-------------------|
| `createAuthSlice` | Login/logout, session mgmt, rate limiting (5 intentos/15 min, lockout 30 min) | `isLoggedIn`, `loginTimestamp`, `user` |
| `createCartSlice` | Carrito CRUD, cantidades, totals, descuentos | `cart`, `discountCode`, `discountAmount` |
| `createProductsSlice` | Productos Firestore, busqueda, recomendaciones, recently viewed | `recentlyViewed`, `searchHistory`, `userInterests` |
| `createUserSlice` | Perfil, direcciones, wishlist | `wishlistIds`, `addresses`, `address`, `userProfile` |
| `createSettingsSlice` | Idioma, moneda, notificaciones, dark mode | `language`, `currency`, `notifications`, `darkMode` |
| `createOrdersSlice` | Ordenes, historial, tracking | — (no persistido) |
| `createSecuritySlice` | Password policies, config seguridad | `security` |

**Selectores notables:** `getCartCount()`, `getRecommendations()`, `pushRecentlyViewed()`, `trackSearch()`.

---

## 8. Integraciones

### 8.1 Firebase
- **Firestore Collections** (definidas en `COLLECTIONS`):
  - `products`, `categories`, `orders`, `carts`, `users`
  - `banners`, `dynamic_banners`
  - `chats`, `ratings`
- **Auth**: Email/password con session middleware
- **Repositories**: `ChatRepository` (chats), `BannerRepository` (banners dinamicos)

### 8.2 Claude IA (Soporte)
- API call via `utils/claudeApi.js` con `askClaude()`
- System prompt configurable (`config/claudeConfig.js` → `buildSystemPrompt()`)
- Knowledge base (`config/supportKnowledge.js`): `QUICK_REPLIES[]`, `FAQS[]`
- Auto-escalacion a humano: `MAX_BOT_RESPONSES = 5`
- Chat persistido en Firestore via `ChatRepository`
- Fetch con retry y timeout (`apiMiddleware.js` → `fetchWithTimeout()`, `RETRYABLE_STATUS`)

### 8.3 Middleware Layer
| Middleware | Funcion |
|-----------|---------|
| `sessionManager` | `useSessionManager()` hook: token refresh (55 min), idle timeout (30 dias) |
| `authGuard` | Proteccion de rutas, verificacion sesion |
| `security` | Validaciones de seguridad, sanitizacion |
| `apiMiddleware` | `apiFetch()`, `groqFetch()`, retry logic, `delay()`, `fetchWithTimeout()` |

---

## 9. Logica de Negocio

### Pricing (Dominican Republic)
| Concepto | Valor |
|----------|-------|
| Envio gratis threshold | >= RD$1,500 |
| Costo envio (standard) | $5.98 USD |
| ITBIS (impuesto) | 18% |

### Auth & Security
| Concepto | Valor |
|----------|-------|
| Max intentos login | 5 |
| Ventana de conteo | 15 minutos |
| Duracion lockout | 30 minutos |
| Session max age | 30 dias |
| Token refresh | 55 minutos |
| Idle timeout | 30 dias |

### Localizacion
- Deteccion automatica provincia dominicana (`detectarProvincia()`, `provinciaNombre()`)
- Moneda default: RD$ (configurable via LanguageCurrencyScreen)
- Idioma default: Espanol
- UI completamente en espanol

---

## 10. Patrones de Diseno UI

### Patron de Estilos (Theme-aware)
```js
// Cada pantalla/componente:
const Component = () => {
  const { colors } = useTheme();
  const styles = getStyles(colors);
  // ...
};

const getStyles = (colors) => StyleSheet.create({ /* ... */ });
```
Permite dark mode sin re-render forzado. Colores nunca hardcodeados.

### Animaciones
- `Animated` nativo de React Native (no Reanimated)
- Skeleton loaders animados durante carga
- Pulse animation en OrderStepper
- Carousel auto-play con intervalo
- Slide/fade transitions entre pantallas
- Haptic feedback (expo-haptics) en: taps de navegacion, add-to-cart, seleccion

### Tematizacion
- `ThemeProvider` con React Context API
- `useTheme()` hook (god node: 189 edges en el grafo)
- Light/dark mode completo con paletas separadas
- `DetailTheme.js` para overrides especificos de DetailScreen

### Responsividad
- `useWindowDimensions()` para layout adaptativo (ej: HeroCarousel `SCREEN_W`)
- `useSafeAreaInsets()` en todas las pantallas
- BottomNav con gap dinamico: `Math.max(insets.bottom, 14) + 8`

---

## 11. Flujos de Usuario Principales

### Flujo de Compra
```
Home/Shopping
  └─> ProductCard tap
      └─> DetailScreen (galeria, variantes, specs, reviews)
          └─> Seleccionar variante (VariantModal)
          └─> "Agregar al carrito" (ProductBottomBar)
              └─> CartScreen (revisar items, qty)
                  └─> CheckoutScreen
                      └─> Direccion (AddressHeader)
                      └─> Metodo pago (PaymentMethodSelector)
                      └─> Cupon (opcional)
                      └─> Confirmar pago
                          └─> OrderConfirmationScreen (gesture disabled)
                              └─> OrdersScreen (tracking con OrderStepper)
```

### Flujo de Soporte IA
```
Account → QuickSupport
  └─> SupportScreen (hub)
      └─> SupportChatScreen
          └─> Quick replies o texto libre
          └─> [max 5 respuestas bot]
              └─> Escalacion automatica a humano
          └─> Rating post-conversacion
      └─> TicketsScreen (historial tickets)
```

### Flujo de Auth
```
App carga
  └─> isLoggedIn?
      ├─ SI → Tabs (Home)
      └─ NO → LoginScreen
               ├─> Credenciales → Tabs
               ├─> RegisterScreen → Login
               └─> ForgotPasswordScreen → Login

Session expira / idle timeout
  └─> handleSessionExpired() → logout() → LoginScreen
```

### Flujo de Busqueda
```
SearchBar tap (Home o Shopping)
  └─> SearchScreen (fade)
      └─> Historial guardado (searchHistory)
      └─> Escribir query
          └─> SearchResultsScreen (slide_from_bottom)
              └─> BottomSheet filtros
              └─> Grid resultados
              └─> Tap producto → DetailScreen
```

### Flujo de Cuenta
```
AccountScreen
  ├─> ConfigScreen
  │     ├─> ProfileSettingsScreen (editar perfil)
  │     ├─> AddressesScreen (CRUD direcciones)
  │     ├─> SecuritySettingsScreen (password)
  │     ├─> NotificationsSettingsScreen (toggles)
  │     ├─> LanguageCurrencyScreen (idioma/moneda)
  │     ├─> MySizesScreen (tallas)
  │     ├─> ChangelogModal (cambios recientes)
  │     ├─> DeleteAccountSheet (eliminar cuenta)
  │     └─> LogoutSheet (cerrar sesion)
  ├─> WishlistScreen (lista de deseos)
  ├─> CouponsScreen (cupones)
  ├─> OrdersScreen → OrderDetailScreen
  └─> SupportScreen → SupportChatScreen
```

---

## 12. Assets y Recursos

### Iconos
Ionicons exclusivamente. Convencion: `{nombre}-outline` (inactivo) / `{nombre}` (activo).

Iconos principales usados:
- Nav: `home`, `compass`, `bag-handle`, `cube`, `person`
- Acciones: `heart`, `cart`, `share`, `search`, `filter`, `close`
- Status: `checkmark-done`, `time`, `rocket`, `refresh`, `close-circle`
- Info: `shield-checkmark`, `car`, `refresh-circle`, `star`

### Imagenes
- **Productos**: URLs remotas (Firestore) + Unsplash (mocks)
- **Avatares**: pravatar.cc (mock) / Firebase Storage (produccion)
- **Banners**: Firestore `banners` + `dynamic_banners` collections
- **SafeImage**: Component con fallback automatico en error

### Datos Mock (desarrollo)
- `mockProducts.js` — Catalogo completo de prueba
- `mockUser.js` — Usuario mock con greeting y avatar

---

## 13. Repositorios de Datos

| Repositorio | Coleccion Firestore | Responsabilidad |
|------------|---------------------|-----------------|
| `ChatRepository` | `chats` | CRUD conversaciones soporte, persistencia mensajes |
| `BannerRepository` | `banners`, `dynamic_banners` | Fetch banners hero, ofertas, dinamicos por grupo |

---

*Documento generado el 2026-05-13. Refleja estado actual del codebase Schopy.*
