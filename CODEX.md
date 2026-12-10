# CODEX.md

Bitácora de cambios realizados por Codex para mantener continuidad técnica en este proyecto.

## Convención

- Registrar cambios funcionales hechos por Codex.
- Anotar decisiones que afectan validaciones, dependencias o base de datos.
- Mantener entradas breves y orientadas a seguimiento.

## Sesión 2026-03-17

### Dependencias

- `react-day-picker` actualizado a `^9.14.0` para compatibilidad con React 19.
- Wrapper de calendario adaptado al API de `react-day-picker@9`.
- `react-to-print` eliminado de `package.json` porque no estaba en uso y bloqueaba `npm install` con React 19.

### Formularios de repartidor

- `site/deliveryman/apply`:
  - Validación de WhatsApp reforzada.
  - Campo requerido en creación de cuenta.
  - Se aceptan formatos con o sin `+52`.
  - El valor se normaliza a `+52XXXXXXXXXX`.
- `site/deliveryman/apply/vehicle-info`:
  - `brandOther` sólo es obligatorio cuando `brand === "Otra"`.
  - Si se elige una marca normal, `brandOther` se limpia y no bloquea el envío.
  - El input de `brandOther` se muestra en una fila independiente para no romper el layout.
  - El bloque de uploads de licencia y circulación se reordenó para que empiece desde la columna izquierda y conserve mejor la secuencia visual.
  - Se eliminó un placeholder vacío que dejaba un hueco visual antes de `Licencia de Conducir (Frente)`.

### API y base de datos

- API de alta de repartidores:
  - Manejo explícito de error `409` cuando el correo ya existe.
  - Manejo explícito de error `409` cuando `phone_e164` ya existe.
- SQL:
  - Se añadió constraint única para `riders.phone_e164` en scripts de recreación.
  - Se agregó migración `src/sql/add_riders_phone_e164_unique.sql` para bases existentes.

### Dashboard

- `dashboard-stats` ahora evita depender exclusivamente de RPCs:
  - intenta usar `get_daily_dashboard_stats` o `get_business_dashboard_stats`
  - si fallan, calcula el resumen directamente desde la tabla `orders`
- La carga del dashboard ahora espera a que el usuario/rol estén resueltos antes de disparar la consulta, para no mezclar vista de admin con vista de dueño de negocio durante hidratación.
- El dashboard de admin ahora prioriza KPIs operativos:
  - repartidores registrados
  - repartidores activos
  - negocios registrados
  - negocios activos
  - pedidos del día
  - pedidos del mes
- El dashboard global del admin volvió más interactivo con:
  - grid de estados de pedidos activos
  - gráfica semanal de pedidos
  - gráfica semanal de ingresos
- Se agregó una visualización de capacidad de repartidores:
  - activos vs margen disponible
  - porcentaje de uso sobre la base total registrada
- Se compactó el layout del dashboard de admin:
  - los KPIs pequeños ahora pueden mostrarse en 4 columnas por fila desde `lg`
  - las gráficas se redistribuyeron para aprovechar mejor el ancho disponible
- Se removieron los KPIs redundantes de repartidores registrados/activos y la gráfica de capacidad pasó al primer bloque del dashboard.
- El primer bloque del dashboard de admin ahora abre con la gráfica de capacidad de repartidores y deja los KPIs de negocios/pedidos como resumen secundario.

### Repartidores

- En `/riders` se agregó un resumen superior con widgets compactos para:
  - repartidores registrados
  - repartidores asignados a zona
  - repartidores sin zona
- También se agregó un widget compacto de distribución por zona.
- Luego se compactó aún más ese bloque para reducir altura visual y dejar más espacio a la tabla.
- El widget de `incompletos` se sustituyó por un widget compacto de totales por estado para ver el resumen completo en una sola tarjeta.
- El resumen superior de `/riders` se reorganizó en dos líneas:
  - primera línea con widgets pequeños
  - segunda línea con el widget de estados ocupando todo el ancho
- Luego se corrigió el duplicado del widget de estados y se compactó su altura para que el bloque superior ocupe realmente sólo dos líneas.
- `Total por Estado` y `Resumen por Zona` quedaron en la misma fila, con tipografía y densidad más compactas para compartir espacio.
- Los widgets del resumen superior de `/riders` ahora funcionan como filtros rápidos sobre la tabla inferior por estado y por zona.
- En `/riders` se agregó un buscador dinámico que filtra en tiempo real por nombre, email, teléfono y zona.
- `/riders` ahora usa un toolbar tipo negocios con:
  - buscador
  - botón de reinicio
  - control para mostrar/ocultar columnas

### Contexto Operativo Aprendido

- `cerebro.md` define la lógica deseada de asignación automática de pedidos:
  - el pedido nuevo entra como `pendiente de asignación`
  - sólo participan repartidores `is_active_for_orders = true`
  - deben estar dentro de un radio configurable del pickup
  - cada candidato recibe un score de idoneidad
- Factores del score:
  - distancia al negocio: mayor peso, menor distancia = mejor score
  - carga actual: 0 pedidos favorecido, 1 pedido penalizado, 2+ descalificado
  - tiempo desde la última asignación/completado: factor de justicia
  - tasa de aceptación: factor opcional de fiabilidad
- Estrategias de notificación contempladas:
  - por lotes: top 3 simultáneo, gana quien acepta primero
  - secuencial: uno por uno con ventana de decisión
- El documento recomienda iniciar con notificación por lotes como balance entre velocidad y equidad.

- `prompt.md` describe la app del repartidor del otro proyecto como prototipo Flutter UI-first:
  - fase 1 completamente mockeada, sin backend ni geolocalización real
  - stack esperado: Flutter, Dart, Riverpod, Google Maps con rutas/ubicaciones estáticas
  - flujo principal:
    - login simulado
    - home con toggle activo/inactivo
    - simulación de nueva orden con temporizador
    - flujo de pedido por pasos: ir al negocio, recoger, ir al cliente, evidenciar entrega
    - dashboard de ganancias
    - perfil y cierre de sesión
- Estados de orden relevantes para la experiencia móvil:
  - `pending_acceptance`, `accepted`, `at_store`, `picked_up`, `on_the_way`, `delivered`

### Propuesta de Configuración de Dispatch

- Para soportar ambos algoritmos de notificación/asignación desde configuración global:
  - `dispatch_algorithm`: `batch` o `sequential`
  - `dispatch_candidate_radius_km`: radio de búsqueda de repartidores candidatos
  - `dispatch_batch_size`: tamaño del lote para algoritmo simultáneo
  - `dispatch_decision_window_seconds`: ventana de respuesta por repartidor o lote
- La tabla candidata actual es `grupohubs.system_settings`, que ya está diseñada como single-row config (`id = 1`).
- `/settings` ya expone estos campos de dispatch para administración desde UI:
  - algoritmo
  - radio de búsqueda
  - tamaño de lote
  - ventana de decisión

### Estado Actual de Asignación de Pedidos

- El flujo activo de creación de pedidos desde POS usa `src/app/api/orders/route.ts`.
- Ese endpoint actualmente:
  - crea la orden vía RPC `create_order_with_items`
  - devuelve la orden al cliente
  - no muestra en código una llamada explícita a la lógica de asignación
- Existe una implementación separada en `src/api/orders/route.ts` con lógica `assignOrder(...)`, pero todo indica que no es la ruta activa del App Router.
- La lógica encontrada en `src/api/orders/route.ts` hoy está hardcodeada:
  - radio fijo de 10 km
  - sólo estrategia por lotes (`top 3`)
  - no consulta `system_settings`
- Con la información visible, para confirmar el proceso real actual falta revisar la definición SQL de la RPC `create_order_with_items`, porque podría incluir lógica de asignación dentro de la base de datos.
- Tras revisar la RPC compartida, la versión activa sólo inserta orden + items y no ejecuta asignación.
- Decisión técnica para v1:
  - no es obligatorio cambiar la tabla `orders`
  - sí hace falta reemplazar la RPC de creación para que invoque una función de dispatch
  - el dispatch debe leer `system_settings.dispatch_algorithm` y decidir entre `batch` y `sequential`
- Para resolver timeout y reintentos de asignación:
  - `orders` debe manejar una `ola activa` de riders notificados
  - esa ola necesita expiración de ventana de decisión
  - si nadie acepta, el sistema debe pasar al siguiente rider/lote automáticamente
  - si se agotan candidatos, la orden queda marcada como agotada para futura asignación manual por despachador
- Para trazabilidad real de dispatch se recomienda una tabla de auditoría separada:
  - un registro por rider notificado y por intento
  - con timestamps de notificación, expiración, aceptación o rechazo
  - esto complementa `orders.notified_riders` y `orders.rejected_riders`, que sólo sirven como estado agregado
- La UI de detalle de pedido ya quedó preparada para consumir esa trazabilidad:
  - resume `notified_riders`, `active_notified_riders`, expiración, agotamiento e intentos
  - muestra historial por rider desde `order_assignment_attempts` si la tabla ya existe y las funciones SQL escriben en ella
- Importante:
  - crear la tabla `order_assignment_attempts` no basta por sí solo
  - todavía hay que hacer que `dispatch_order`, `accept_order_assignment`, `reject_order_assignment` y `process_expired_order_dispatches` inserten/actualicen esos registros
- Siguiente paso definido:
  - reemplazar esas funciones en Supabase para que la auditoría quede operativa
  - cada notificación debe crear intento
  - cada aceptación, rechazo o expiración debe actualizar su intento correspondiente
- Validación posterior en base:
  - el proyecto no tenía aún las columnas de ola activa/expiración en `orders`
  - por eso no aparecieron `active_notified_riders`, `notification_expires_at` ni `dispatch_attempt_count`
  - `pg_cron` no está disponible en el proyecto Supabase actual (`schema "cron" does not exist`)
  - mientras no exista `pg_cron`, la expiración debe dispararse desde backend o ejecutarse manualmente

### Nota operativa

- Si la base ya contiene teléfonos duplicados en `grupohubs.riders`, la constraint única de `phone_e164` no podrá aplicarse hasta limpiar esos registros.

## Sesión 2026-03-18

### Integración Rider App vs Dispatch Real

- Se revisó la app Flutter `hid-repartidores` contra `CODEX.md`, `cerebro.md`, `docs/order_assignment_logic.md` y el contrato de datos visible en el admin web.
- Flujo real confirmado en código:
  - el alta de pedidos activa visible sigue entrando por `src/app/api/orders/route.ts`
  - esa ruta llama la RPC `create_order_with_items`
  - en el repo no aparece una llamada activa posterior a `dispatch_order`, así que el dispatch automático depende de SQL/RPC fuera del código versionado o todavía no está cerrado end-to-end en este repo
  - el admin web ya espera columnas y relaciones de dispatch enriquecido en `orders`:
    - `active_notified_riders`
    - `notification_expires_at`
    - `assignment_exhausted_at`
    - `dispatch_attempt_count`
    - `order_assignment_attempts`
- La app Flutter estaba desfasada respecto a ese contrato:
  - listaba pendientes sólo por `notified_riders`
  - aceptaba/rechazaba con `update` directo sobre `orders`
  - no reflejaba la ventana activa ni los intentos de asignación

### Cambios aplicados en `hid-repartidores`

- `lib/services/order_assignment_service.dart` ahora centraliza el contrato de lectura de órdenes con fallback entre esquema enriquecido y esquema legacy.
- La app rider ahora considera un pedido pendiente sólo si:
  - sigue en `pending_acceptance`
  - no tiene `rider_id`
  - el rider no está en `rejected_riders`
  - la ventana sigue abierta si existe `notification_expires_at`
  - el rider está en `active_notified_riders` cuando esa ola activa existe
  - si la base todavía no tiene ola activa, cae a `notified_riders` como compatibilidad
- Aceptar/rechazar ahora intenta primero las RPCs de dispatch:
  - `accept_order_assignment`
  - `reject_order_assignment`
- Si esas RPCs no existen o tienen otra firma en una instalación legacy, la app cae al comportamiento anterior por `update` directo para no romper operación.
- `home_screen.dart` dejó de disparar notificaciones locales sólo por `notified_riders`; ahora valida la elegibilidad real del rider para la ola activa.
- `orders_screen.dart` dejó de filtrar pendientes con JSON containment directo y ahora consume la lógica centralizada del servicio.
- `order_details_sheet.dart` ahora muestra resumen de dispatch para el rider:
  - expiración de ventana
  - tamaño de la ola activa
  - contador de intentos
  - trazabilidad reciente desde `order_assignment_attempts`

## Sesión 2026-03-19

### Shipping directo

- `src/app/(admin)/shipping/components.tsx`:
  - corregido el runtime de `ShippingMapModal` para usar `isMapsLoaded` en vez de `isLoaded`
  - `AddressFormModal` y `LocationMap` ya no recargan Google Maps por separado; ahora reutilizan el loader del page con `id` estable `hi-delivery-shipping-google-maps`
  - corregidas las asignaciones del formulario de dirección para `state`, `zip_code` y `neighborhood`
  - corrección menor posterior: el resumen de shipping volvió a importar el ícono `Map` de `lucide-react` para evitar el runtime `Constructor Map requires 'new'`
  - el cálculo de envío dejó de usar `system_settings` y ahora usa la misma lógica base del POS sobre el plan del negocio:
    - `rider_fee`
    - `fee_per_km`
    - `min_distance`
    - `min_shipping_fee`
  - el resumen ahora muestra negocio y cliente, expone `Ver ruta` y puede disparar la creación del envío
- `src/app/(admin)/shipping/page.tsx`:
  - el flujo de shipping ahora exige seleccionar negocio, igual que POS cuando aplica
  - si el usuario es `role-owner`, el negocio se toma automáticamente desde la sesión
  - el botón `Crear Envío` ya crea una orden real mediante `api.orders.useCreate()` y termina en la misma ruta backend del POS (`/api/orders` -> `create_order_with_items`)
  - el envío express se persiste como pedido sin productos (`items: []`) con:
    - `status = pending_acceptance`
    - `items_description` como descripción del paquete
    - `pickup_address` desde el origen capturado
    - `delivery_address` desde la dirección del cliente
    - `route_path` con el resultado de Google Maps
  - tras crear la orden, la UI navega al detalle del pedido para continuar el flujo operativo/dispatch

### Push notifications

- Se integró una primera capa real de push para riders y notificaciones operativas para web/admin.
- Backend web (`hi-delivery`):
  - se añadieron helpers:
    - `src/lib/supabase/admin.ts`
    - `src/lib/firebase/firebase-admin.ts`
    - `src/lib/push-notifications.ts`
    - `src/lib/push-order-events.ts`
  - se añadió el endpoint `src/app/api/push/order-event/route.ts` para disparar pushes de:
    - `dispatch_wave`
    - `manual_assignment`
  - `src/app/api/orders/route.ts` ahora intenta enviar push a la ola activa de riders tras crear una orden si la base ya dejó `active_notified_riders`
  - `src/app/(admin)/orders/[id]/page.tsx` ahora dispara push explícito cuando admin:
    - reenvía notificación
    - asigna manualmente un rider
- Web/admin:
  - `src/components/push/admin-order-status-notifier.tsx` quedó suscrito a cambios realtime de `orders` para mostrar notificaciones del navegador ante cambios relevantes de estado
  - `src/app/(admin)/layout.tsx` ya monta ese notifier globalmente en el panel
  - esto cubre notificación operativa en navegador mientras la sesión admin está abierta
- Flutter rider (`hid-repartidores`):
  - se agregaron `firebase_core` y `firebase_messaging`
  - Android quedó cableado con el plugin `com.google.gms.google-services`
  - `lib/services/rider_push_service.dart`:
    - inicializa FCM
    - registra `onMessage`, `onMessageOpenedApp` y background handler
    - sincroniza el token del dispositivo en `riders.push_token`
    - limpia el token al cerrar sesión
  - `lib/main.dart` ahora inicializa Firebase antes del servicio push
  - `login_screen.dart`, `home_screen.dart` y `profile_screen.dart` quedaron conectados al ciclo de vida del token
  - `rider_notification_service.dart` ahora puede mostrar una push remota entrante como notificación local rica dentro de la app
- SQL versionado:
  - `src/sql/add_push_notification_fields.sql` agrega:
    - `riders.push_token`
    - `riders.push_platform`
    - `riders.push_token_updated_at`
    - `users.web_push_token`
    - `users.web_push_token_updated_at`
- Limitación actual consciente:
  - el panel web ya notifica por navegador usando realtime cuando está abierto
  - para FCM web de fondo ya se añadió:
    - `public/firebase-messaging-sw.js`
    - bootstrap cliente para registrar el token del navegador en `users.web_push_token`
    - endpoint `src/app/api/push/web-token/route.ts`
    - soporte de envío web desde `src/lib/push-notifications.ts`
  - sigue siendo necesaria la `NEXT_PUBLIC_FIREBASE_VAPID_KEY` para que el navegador pueda obtener el token FCM web; sin esa clave, el panel no rompe pero no registra push token de fondo
  - `src/lib/push-order-events.ts` ahora también intenta notificar al dueño del negocio y a usuarios `role-admin` que tengan `web_push_token`
- `order_card.dart` ahora muestra metadata de ventana/intentona cuando el pedido sigue pendiente.

### Validación

- `flutter analyze` en `hid-repartidores` quedó sin errores nuevos por estos cambios.
- Persisten warnings/info previos del proyecto, especialmente:
  - convenciones de nombres en enums/modelos
  - varios `curly_braces_in_flow_control_structures`
  - dos warnings existentes en `rider_availability_service.dart`

### Dependencia abierta

- Para que la app quede 100% alineada sin fallback legacy, falta confirmar o versionar en SQL las RPCs y funciones reales de dispatch (`dispatch_order`, `accept_order_assignment`, `reject_order_assignment`, `process_expired_order_dispatches`) junto con la escritura de `order_assignment_attempts`.

### Pedidos por Rol

- En `src/app/(admin)/orders/page.tsx` se corrigió el scoping del listado de pedidos según sesión:
  - admin (`role-admin`) carga pedidos globales sin filtro por negocio
  - dueño de negocio (`role-owner`) sólo carga pedidos de su `business_id`
- El módulo ahora espera a que `auth-store` termine de hidratar la sesión antes de disparar consultas:
  - evita que la vista de pedidos cargue con un filtro incorrecto mientras `user` todavía no está resuelto
  - el patrón quedó alineado con el dashboard para usuarios con scope de negocio

### Rider App: Mapa Principal y Navegación

- En `hid-repartidores` el `MapScreen` dejó de mostrar sólo la moto:
  - ahora carga pedidos activos del rider
  - pinta marcadores de negocio/cliente para esos pedidos
  - permite seleccionar un pedido activo desde un panel inferior
  - al seleccionar uno, traza la ruta actual desde la moto hasta su siguiente destino operativo
- El panel inferior del mapa se refinó:
  - el título ahora refleja el negocio/pedido seleccionado
  - se agregó acción `Ver pedido` para abrir una modal completa desde el mapa principal
- Se agregó apertura externa a Google Maps desde Flutter usando `url_launcher`.
- En el detalle del pedido (`order_details_sheet.dart`) ahora existe botón contextual:
  - `Ir al negocio` antes del pickup
  - `Ir al cliente` después del pickup
- Se añadió servicio auxiliar de navegación externa y se extendió `order_assignment_service.dart` para consultar pedidos activos propios.
- Validación:
  - `flutter pub get` ejecutado correctamente

### Rider App: Panel Minimizado y Notificación Viva

- El panel inferior del mapa ahora soporta dos estados intencionales:
  - expandido para operar acciones (`Ver pedido`, `Ver ruta`, `Abrir en Google Maps`)
  - minimizado para dejar visible la ruta con contexto breve del pedido activo
- La versión minimizada ahora muestra:
  - negocio/pedido seleccionado
  - siguiente destino operativo
  - estado traducido
  - ETA estimada en minutos
  - distancia restante cuando la ruta ya fue calculada
- `home_screen.dart` cambió a `IndexedStack` para conservar el estado del `MapScreen` al cambiar de pestaña:
  - evita destruir y recrear el mapa
  - mantiene consistente la ruta visible y la sincronización de estado
- Se agregó `RiderNotificationService` en Flutter para Android:
  - crea una notificación persistente de bajo ruido para el rider
  - muestra `Disponible para recibir pedidos` cuando no hay orden activa
  - cuando existe pedido activo, refleja negocio, siguiente destino, estado, ETA y distancia
- La notificación Android ahora incluye acciones rápidas:
  - `Abrir app`
  - `Abrir Maps` cuando el pedido activo ya tiene destino resoluble
- La notificación viva se sincroniza desde `MapScreen` con el pedido/ruta seleccionados y cae a estado de disponibilidad cuando ya no hay pedidos activos.
- La navegación externa dejó de ser Android-only en la práctica:
  - en iOS intenta abrir la app de Google Maps si está instalada
  - si no existe, cae a Apple Maps usando el mismo destino operativo
- `RiderNotificationService` quedó inicializado también para iOS con solicitud explícita de permisos locales y una versión compatible de la notificación viva, aunque la experiencia más rica sigue siendo Android por las limitaciones nativas de iOS.

### Rider App: Deep Link Interno desde Notificaciones

- Se añadió `RiderAppIntentService` como bus ligero de intenciones internas para no depender de routing complejo.
- `HomeScreen` ahora escucha intenciones internas y fuerza el tab `Mapa` cuando la app se abre desde una notificación relacionada con operación del rider.
- `MapScreen` ahora procesa intenciones internas con contexto de pedido:
  - enfoca el pedido activo correspondiente
  - recalcula la ruta si hace falta
  - puede abrir directamente la modal completa del pedido
- La notificación viva del rider ahora envía `orderId` en payload y soporta:
  - tap general o acción `Abrir app` para abrir la app enfocando el pedido/ruta
  - acción `Ver pedido` para abrir directamente el detalle del pedido activo
  - acción `Abrir Maps` para navegación externa al siguiente destino
- La notificación operativa del pedido activo ahora cambia según fase real del viaje:
  - usa una presentación distinta para preparación, pickup, ruta y llegada
  - expone progreso visual del viaje en Android
  - eleva la urgencia cuando el rider llega al destino
  - mantiene una versión compatible en iOS con `interruptionLevel` ajustado por fase

### Rider App: Refinamiento del Mapa Operativo

- `MapScreen` ahora prioriza automáticamente el pedido más urgente cuando la selección previa ya no existe:
  - llegada al destino
  - ruta al cliente
  - pedido recogido
  - pickup en negocio
  - aceptación/preparación
- El mapa ahora muestra un banner superior compacto de viaje activo:
  - estado actual
  - negocio/pedido seleccionado
  - siguiente destino
  - ETA rápida
- El panel inferior mejoró la lectura operativa sin cambiar el layout base:
  - ETA y distancia ahora se muestran como métricas compactas
  - el color de acento cambia según fase del pedido
  - las tarjetas de pedidos activos heredan ese tono para reforzar jerarquía visual

### Rider App: Acciones Operativas desde Mapa

- El panel del mapa ahora permite avanzar estados sin salir de la navegación:
  - `Llegué al negocio`
  - `Pedido recogido`
  - `Llegué al cliente`
- Estas acciones usan transiciones reales desde `OrderAssignmentService` y registran `order_events` en modo best-effort con ubicación del rider cuando existe.
- La modal del pedido abierta desde mapa dejó de ser sólo lectura:
  - reutiliza `OrderDetailsSheet`
  - acepta/rechaza si aplica
  - permite `Recogido`, `En sitio` y completar con foto
  - al completar con evidencia desde mapa sube la prueba y marca la orden como `completed`
- El mapa principal también quedó alineado visualmente con la modal:
  - negocio usa `assets/images/bussines.png`
  - cliente usa `assets/images/home.png`
  - se eliminaron los íconos Material anteriores para mantener consistencia entre ambos mapas

### Rider App: Build Android

- `flutter_local_notifications` exigió activar `coreLibraryDesugaring` en Android.
- Se actualizó `android/app/build.gradle.kts` en `hid-repartidores` para:
  - habilitar `isCoreLibraryDesugaringEnabled = true`
  - agregar `coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")`
- También quedó configurada la firma release en Android:
  - `android/key.properties` carga alias, passwords y ruta del keystore
  - `build.gradle.kts` ahora crea `signingConfigs.release`
  - si existe `key.properties`, `release` se firma con ese keystore; si no, cae a debug para no romper compilación local
- Ajuste importante:
  - como el keystore real está en la raíz de `hid-repartidores`, la ruta válida quedó `../my-release-key.keystore` desde `android/key.properties`
  - la variante `../../my-release-key.keystore` no coincide con esta estructura actual

### Web Admin: Google Maps Script Dedupe

- En el módulo de negocios se agregó un `id` estable compartido al loader de Google Maps:
  - `src/app/(admin)/businesses/business-form.tsx`
  - `src/app/(admin)/businesses/[id]/page.tsx`
- El `id` fijado (`hi-delivery-businesses-google-maps`) evita que `@react-google-maps/api` trate esas cargas como scripts distintos y reduzca el warning de carga múltiple en `/businesses/new`.

### Web Admin: Gestión Manual de Dispatch en Pedido

- En `src/app/(admin)/orders/[id]/page.tsx` se agregaron acciones operativas para pedidos sin rider asignado:
  - `Reenviar notificación`
  - `Asignar rider`
- `Reenviar notificación`:
  - intenta ejecutar la RPC `dispatch_order`
  - prueba varias firmas comunes (`order_id_in`, `p_order_id`, `order_id`) para convivir con instalaciones SQL distintas
- `Asignar rider`:
  - abre un modal con riders `status = ACTIVE` e `is_active_for_orders = true`
  - calcula carga actual por rider desde pedidos activos y deja fuera a quienes ya tienen 2 o más
  - al confirmar, asigna el `rider_id` directo en la orden y la mueve a `accepted`
  - limpia la ola activa de dispatch y registra `order_events` en modo best-effort con `event_type = driver_assigned`
- Ajuste posterior:
  - las llamadas a Supabase para redispatch y asignación manual ahora validan `error` explícitamente
  - las acciones laterales sólo se muestran cuando la orden sigue en un estado manualmente asignable
  - el modal de asignación manual ahora acepta riders con estado `approved` o `ACTIVE`, porque el proyecto mezcla ambos modelos de estado
  - el modal de asignación manual ya no muestra `zone_id` crudo:
    - resuelve y muestra nombre de zona
    - si el rider tiene ubicación y existe un área activa cuyo geofence lo contiene, también muestra el nombre del área
  - el modal de asignación manual ahora restringe candidatos a la misma `zone_id` del negocio de la orden
  - `Reenviar notificación` ahora cae a un fallback manual si la RPC `dispatch_order` no existe en esa base:
    - consulta `system_settings`
    - toma riders activos para órdenes
    - filtra por carga y rechazos previos
    - prioriza cercanía al pickup cuando hay ubicación
    - reactiva `active_notified_riders`, `notification_expires_at` y `dispatch_attempt_count` directamente en `orders`
  - el mapa del detalle de pedido ahora usa `id` estable en `useLoadScript` (`hi-delivery-orders-google-maps`) para evitar warnings por carga múltiple del script en navegación cliente

### Web Admin: Monitoring

- En `src/app/(admin)/monitoring/live-map.tsx` el loader de Google Maps ahora usa `id` estable (`hi-delivery-monitoring-google-maps`) para evitar el warning de carga múltiple del script.
- `/monitoring` quedó más interactivo sin cambiar su estructura base:
  - la tabla de riders ahora permite seleccionar un repartidor
  - esa selección resalta la fila y enfoca el mapa en el rider
  - al tocar un marcador en el mapa, también queda seleccionado en la vista
  - el marcador seleccionado gana prioridad visual
  - los marcadores del mapa ahora exponen `title` con nombre completo del rider y una etiqueta visual tipo label:
    - fondo blanco
    - texto en negrita
    - barra lateral de 2px
    - verde para rider libre/disponible
    - ámbar para rider con pedido activo
  - el detalle flotante del rider en el mapa ya no usa `InfoWindow` nativa:
    - ahora es una tarjeta compacta propia, anclada sobre el icono
    - se cierra al hacer click en cualquier otro punto del mapa
    - también se cierra al hacer click fuera del mapa
  - si el rider tiene pedido activo, la tarjeta flotante muestra link directo al detalle del pedido
  - el mapa de monitoreo ahora usa clustering de marcadores para agrupar riders cercanos y mejorar lectura cuando hay muchos puntos
  - `/monitoring` ahora consume cambios realtime de `riders` y `orders` vía Supabase Realtime, en vez de depender sólo de polling
  - los marcadores del mapa ahora interpolan posición con animación suave cuando cambia la ubicación del rider, para que el desplazamiento se sienta más tipo app operativa
  - el icono visual del rider ahora rota según `last_course`, para reflejar dirección de movimiento
- Ajuste posterior en la lista:
  - el listado volvió a restringirse a riders disponibles para órdenes (`is_active_for_orders = true`) con compatibilidad de estado `approved`/`ACTIVE`
  - se agregó filtro por zona en la propia pantalla y ese filtro aplica tanto a la tabla como al mapa
  - cada fila muestra avatar del rider usando `avatar1x1_url` cuando existe
  - si no hay foto, cae a iniciales del nombre como fallback
  - el avatar del listado ahora sanea `avatar1x1_url` antes de renderizar, para tolerar URLs guardadas con comillas extra
  - la tabla ahora muestra `last_speed` en KPH por rider
  - se compactó la densidad visual sólo en `/monitoring`:
    - menos padding en KPIs, card de riders, controles y tabla
    - filas y badges más densos para soportar listas largas sin verse apretado
  - los KPIs de monitoreo se movieron al `PageHeader` en una sola línea compacta para liberar altura útil sobre el mapa y la lista

### Web Admin: Edición de Riders y Previews

- Se corrigió un fallo en previews de imagen compartidos que rompía edición de riders cuando la URL venía contaminada desde base, por ejemplo con comillas dobles alrededor de `https://...`.
- En los componentes compartidos de upload de imagen:
  - `src/app/site/apply/_components/form-components.tsx`
  - `src/app/site/deliveryman/apply/_components/form-components.tsx`
  ahora se sanea el string antes de pasarlo a `next/image`.
- El saneamiento acepta sólo:
  - `data:`
  - `blob:`
  - rutas locales que empiezan con `/`
  - URLs absolutas `http://` o `https://`
- Si el valor no cumple eso, el preview se omite en vez de romper la pantalla.

### Web Admin: Alta de Categoría de Negocio

- Se corrigió `business-categories/new`:
  - `grupohubs.business_categories.id` no tiene default en base
  - el formulario estaba intentando crear sin `id`
  - ahora genera `id` en cliente con prefijo `bizcat-` + `crypto.randomUUID()` antes de llamar `useCreate`
- También se ajustó el tipo del mutation para aceptar explícitamente `{ id, name, type, active }` en creación.

### Web Admin: Alta de Plan

- Se corrigió `plans/new`:
  - `grupohubs.plans.id` no tiene default en base
  - el formulario estaba creando sin `id`
  - ahora genera `id` en cliente con prefijo `plan-` + `crypto.randomUUID()` antes de llamar `useCreate`
- También se ajustó el tipo del mutation para aceptar explícitamente el payload completo del plan con `id`.
- Se ampliaron las opciones de `validity` para planes:
  - `trimestral`
  - `semestral`
- El cambio quedó propagado en:
  - tipo `PlanValidity`
  - `planSchema`
  - selector del formulario de planes
  - traducciones de la columna en `/plans`
  - cálculo de vigencia en `src/lib/api.ts`

### Web Admin: Generación Centralizada de IDs en Altas

- Se corrigió el patrón repetido de `id = null` en formularios que crean registros vía `api.*.useCreate()`.
- `src/lib/api.ts` ahora genera `id` automáticamente cuando el DTO de creación no lo trae, viene vacío o viene `null`, usando prefijos por entidad.
- Esto cubre en una sola capa las altas que dependen del create genérico, incluyendo:
  - clientes
  - direcciones de cliente
  - usuarios
  - módulos
  - roles
  - zonas y áreas
  - sucursales
  - productos y categorías
  - planes, pagos y otros registros con `id` string
- Con esto ya no hace falta que cada formulario recuerde construir su `id` manualmente para esas tablas.

### Web Admin: Alta de Clientes

- Se corrigió el desalineamiento entre formularios de cliente y la tabla `grupohubs.customers`.
- El contrato real quedó normalizado a:
  - `first_name`
  - `last_name`
  - `phone`
  - `email`
- Se ajustó en:
  - `src/lib/schemas.ts` (`newCustomerSchema`)
  - `src/app/(admin)/pos/components.tsx`
  - `src/app/(admin)/shipping/components.tsx`
  - `src/app/api/customers/route.ts`
- Con esto, crear clientes desde POS o desde Shipping ya no manda `firstName`/`lastName`, sino columnas compatibles con la tabla real.

### Web Admin: Detalle de Cliente

- En `src/app/(admin)/customers/[id]/page.tsx` se agregó eliminación de direcciones guardadas desde la propia vista del cliente.
- La acción:
  - pide confirmación
  - elimina vía `api.customer_addresses.useDelete()`
  - y si la dirección borrada era la seleccionada en el mapa, cambia la selección a otra disponible o limpia el mapa

### Web Admin: Edición de Zonas y Áreas

- Se revisó el flujo de `zones/[id]/edit`:
  - la zona principal ya soportaba edición correcta de nombre, estado y geocerca principal
  - las áreas sólo permitían crear y eliminar; no existía edición real
- Ahora `src/app/(admin)/zones/zone-form.tsx` soporta edición estructurada de áreas:
  - editar nombre
  - editar color con selector
  - editar polígono directamente en el mapa
- `src/app/(admin)/zones/geofence-map.tsx` ahora acepta un `editableArea` independiente:
  - la sub-zona activa queda editable/draggable
  - las demás áreas siguen visibles como referencia
- La edición quedó separada de la creación:
  - crear nueva área usa su propio panel
  - editar área existente usa panel distinto con guardar/cancelar
  - sólo una experiencia activa a la vez para evitar mezclar estados
- Ajuste posterior:
  - los botones de editar/eliminar área dentro de la tabla ahora usan `type="button"` para no disparar el submit del formulario principal de zona

### Web Admin: Validación de Negocios

- Se alineó la validación de create/edit de negocios con la regla operativa actual:
  - obligatorios:
    - sección principal del negocio
    - información de contacto
    - detalles operativos sin fotos
    - ubicación
  - opcionales:
    - logo, imágenes y archivos del negocio
    - información fiscal/documental
    - notas
- `businessSchema` ahora exige explícitamente:
  - `category_id`
  - `zone_id`
  - `phone_whatsapp`
  - `logo_url`
  - `delivery_time_min`
  - `delivery_time_max`
  - `has_delivery_service`
  - `average_ticket`
  - `weekly_demand`
  - además valida que el máximo de entrega no sea menor que el mínimo
- Se corrigió el flujo admin de creación de negocios:
  - `/api/businesses` ya no crea sólo un perfil mínimo/incompleto
  - ahora procesa el formulario completo del admin, sube archivos, valida el payload y persiste `category_id` y el resto de campos operativos
- También se endureció el update:
  - `/api/businesses/[id]` ahora normaliza y valida el formulario completo antes de actualizar
- Separación correcta entre negocio y usuario:
  - `password` y `passwordConfirmation` no se persisten en `businesses`
  - en create, la contraseña sólo se usa para crear `users`
  - en edit, si viene contraseña nueva, se actualiza en `users`
  - `owner_name` y `email` del formulario se sincronizan con el usuario asociado al negocio
- Ajuste posterior en UI/admin:
  - en edición de negocio ya no se muestra la sección de contraseña
  - el cambio de password debe hacerse desde usuarios
  - el backend de `businesses/[id]` además borra defensivamente `password` y `passwordConfirmation` del payload antes de actualizar `businesses`
- En `business-form.tsx`, si cambia el tipo y la categoría ya no aplica, el reset de `category_id` ahora cae a `""` y revalida, en vez de quedar en `undefined`.
- Ajuste posterior:
  - para edición de negocios no se exige ningún archivo/imágen
  - `logo_url`, fotos del negocio, menú digital, INE y constancia fiscal quedaron opcionales en el schema compartido
- Ajuste adicional de edición:
  - los campos opcionales de texto (`tax_id`, `website`, `instagram`, `notes`) ahora toleran `null` desde base y se normalizan a string vacío en schema y form
  - `has_delivery_service` ahora usa `false` como valor por defecto válido y ya no dispara error por quedar sin activar
  - `flutter analyze` sin errores nuevos; sólo permanecen los warnings/info previos del proyecto

### Push Notifications: Prueba Manual y Cambios de Estado

- En el detalle de pedido del admin (`src/app/(admin)/orders/[id]/page.tsx`) se agregó el botón `Probar push` en el header, junto a:
  - `Reenviar notificación`
  - `Asignar rider`
- Ese botón reutiliza el mismo endpoint interno de push:
  - si la orden no tiene rider, dispara `dispatch_wave`
  - si ya tiene rider asignado, dispara `manual_assignment`
- Se agregó el endpoint `src/app/api/push/order-status/route.ts` para recibir notificaciones internas de cambio de estado y traducirlas a push web para:
  - admins activos
  - dueño del negocio de la orden
- `src/lib/push-order-events.ts` ahora expone `sendOrderStatusWebPush(...)` con títulos por fase:
  - `accepted`
  - `at_store`
  - `picked_up`
  - `on_the_way`
  - `arrived_at_destination`
  - `completed` / `delivered`
  - `cancelled`
- En la app rider (`hid-repartidores`) se agregó un bridge HTTP best-effort para reportar cambios de estado al panel web:
  - `lib/services/order_push_bridge_service.dart`
  - usa `POST /api/push/order-status`
  - no bloquea la operación del rider si falla
- `lib/env.dart` ahora define `adminPanelBaseUrl` por plataforma para entorno local:
  - web/desktop: `http://localhost:9002`
  - Android emulador: `http://10.0.2.2:9002`
- Se conectó el bridge en las transiciones reales del rider:
  - `lib/services/order_assignment_service.dart`
    - al avanzar estados operativos (`accepted`, `at_store`, `picked_up`, `on_the_way`, etc.)
  - `lib/screens/orders_screen.dart`
    - al completar entrega con foto
  - `lib/screens/map_screen.dart`
    - al completar el pedido desde el flujo del mapa
- Validación:
  - `dart format` aplicado a los archivos nuevos/tocados
  - `flutter analyze` sobre los archivos cambiados sin errores nuevos de compilación; sólo quedaron `info` previos de estilo en `orders_screen.dart`
- Herramienta manual de prueba en admin:
  - se agregó un panel `Prueba Manual de Push` dentro de `src/app/(admin)/settings/page.tsx`
  - permite probar:
    - `Rider app` a un rider individual con `push_token`
    - `Web admin` a un admin individual con `web_push_token`
    - `Web admin` a todos los admins activos con token
  - soporta `title`, `body` y `orderId` opcional para abrir detalle de pedido
- Se agregó el endpoint `src/app/api/push/test/route.ts`:
  - para riders usa `sendPushToRiders(...)`
  - para web usa `sendPushToWebUsers(...)`
  - y para broadcast admin resuelve server-side a todos los `role-admin` activos con token web
- Ubicación elegida:
  - `Configuración` en lugar de `Riders`
  - razón: es una herramienta operativa global y no una acción propia del expediente de un rider
- Ajuste posterior en `Configuración`:
  - el panel de prueba manual ahora muestra un historial local de las últimas pruebas enviadas en la sesión
  - se registra:
    - canal
    - destino
    - título/mensaje
    - cuántas notificaciones se intentaron y cuántas salieron como enviadas
    - error si la prueba falla

### Rider App: Política de Tracking en Tiempo Real

- Se endureció `hid-repartidores/lib/services/rider_availability_service.dart` para que el rider activo actualice ubicación con reglas explícitas:
  - si está detenido: heartbeat cada 10 minutos
  - si está en movimiento: actualización al acumular 10 metros
  - si cambia el curso más de 30 grados: actualización anticipada, siempre que ya haya al menos ~3 metros de desplazamiento real
- Implementación técnica:
  - el stream de GPS sigue abierto con alta frecuencia
  - la app filtra localmente antes de escribir en `riders`
  - se guarda y compara:
    - última posición enviada
    - último curso enviado
    - timestamp del último envío
- Se añadió un timer interno de heartbeat estacionario para que el rider no “desaparezca” cuando permanece detenido con la app activa.
- Validación:
  - `dart format` aplicado
  - `flutter analyze lib/services/rider_availability_service.dart` sin issues

### Rider App: Estado y Control de Push en Perfil

- `hid-repartidores/lib/services/rider_push_service.dart` ahora expone estado útil de push por sesión:
  - permiso del sistema
  - token local disponible o no
  - token registrado en servidor o no
  - fecha del último registro remoto
- Se agregaron acciones explícitas:
  - activar recepción de notificaciones
  - desactivar recepción para el dispositivo actual
  - solicitar permiso nuevamente
  - validar / re-registrar token
- `hid-repartidores/lib/screens/profile_screen.dart` ahora muestra una tarjeta de `Notificaciones` en Perfil:
  - switch de activación
  - estado visual de permiso
  - estado del token local
  - estado del token en servidor
  - último momento de registro del token
- Validación:
  - `dart format` aplicado
  - `flutter analyze lib/services/rider_push_service.dart lib/screens/profile_screen.dart` sin issues

### Rider Tracking: Historial de Posiciones

- Se agregó el script SQL `src/sql/add_rider_location_history.sql` para crear `grupohubs.rider_location_history`.
- La tabla guarda cada punto confirmado de tracking con:
  - `rider_id`
  - `latitude`
  - `longitude`
  - `speed`
  - `course`
  - `recorded_at`
  - `source`
- La deduplicación quedó resuelta en base con índice único por:
  - `rider_id`
  - `recorded_at`
  - `latitude`
  - `longitude`
- `hid-repartidores/lib/services/rider_availability_service.dart` ahora, además de actualizar la posición actual del rider, intenta insertar cada punto en `rider_location_history`.
- Ajuste posterior de arquitectura:
  - el historial ya no depende de `dual write` desde la app
  - ahora `src/sql/add_rider_location_history.sql` también crea una función + trigger sobre `grupohubs.riders`
  - cada update de:
    - `last_latitude`
    - `last_longitude`
    - `last_speed`
    - `last_course`
    - `last_location_update`
    dispara inserción automática en `rider_location_history`
  - la inserción usa `on conflict do nothing` contra el índice único, así que evita duplicados por misma hora + coordenadas
- `hid-repartidores/lib/services/rider_availability_service.dart` volvió a quedar responsable sólo de actualizar `riders`; la base se encarga del historial.

### Monitoring: Replay de Recorridos

- `/monitoring` ahora soporta consulta y reproducción de historial de recorrido para el rider seleccionado.
- `src/app/(admin)/monitoring/page.tsx` agrega:
  - filtros rápidos `Hoy` y `Ayer`
  - rango personalizado `desde / hasta`
  - consulta del historial desde `grupohubs.rider_location_history`
  - slider de avance
  - reproducción con velocidad variable (`1x`, `2x`, `4x`, `8x`)
- `src/app/(admin)/monitoring/live-map.tsx` ahora soporta:
  - dibujar la polilínea del recorrido histórico
  - marcador/popup de replay con timestamp y velocidad
  - `fitBounds` sobre la ruta histórica cuando existe
- La vista sigue mostrando monitoreo vivo, pero cuando hay historial cargado para el rider seleccionado, el mapa también entra en modo de replay interactivo.

### Seguridad: Credenciales Firebase / Google Services

- Se reforzó `.gitignore` en ambos proyectos para ignorar credenciales sensibles de Firebase y Google Services:
  - `firebase-*.json`
  - `*firebase*.json`
  - `google-service.json`
  - `google-services.json`
  - `GoogleService-Info.plist`
  - `service-account*.json`
- En `hi-delivery` además se sacaron del índice de Git, sin borrar archivos locales:
  - `firebase-push.json`
  - `dev2026-914cf-firebase-adminsdk-fbsvc-02c14893a9.json`
- En `hid-repartidores`, `android/google-services.json` ya quedó efectivamente cubierto por `.gitignore`.
- Limpieza adicional de secretos web:
  - se eliminó la configuración hardcodeada de Firebase Web del código fuente
  - `src/lib/firebase/firebase-web.ts` ahora sólo lee `NEXT_PUBLIC_FIREBASE_*` desde variables de entorno
  - el service worker dejó de vivir en `public/firebase-messaging-sw.js`
  - ahora se sirve dinámicamente desde `src/app/firebase-messaging-sw.js/route.ts`, usando variables de entorno al responder el JS
  - `src/components/push/admin-web-push-bootstrap.tsx` ya no intenta registrar web push si falta configuración Firebase web
- Se reescribió `main` para sacar del historial remoto el commit que contenía la API key web de Firebase/Google y se hizo `push --force-with-lease`.
- Configuración local posterior:
  - `.env` local del proyecto web ya quedó preparado con:
    - `NEXT_PUBLIC_FIREBASE_API_KEY`
    - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
    - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
    - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
    - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
    - `NEXT_PUBLIC_FIREBASE_APP_ID`
    - `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
    - `FIREBASE_ADMIN_CREDENTIALS_PATH`
  - `NEXT_PUBLIC_FIREBASE_VAPID_KEY` quedó pendiente de llenar desde Firebase Console, porque no viene en los JSON locales.

## 2026-03-20 - Monitoring replay: ocultar otros riders en modo historial

- En `src/app/(admin)/monitoring/live-map.tsx`, cuando el mapa entra en modo historial/replay de un rider seleccionado, ahora sólo se renderiza esa moto en el mapa.
- Se mantienen visibles la polilínea histórica, el marcador/popup de replay y la tarjeta del rider seleccionado, pero se ocultan los demás riders para que el seguimiento histórico quede limpio.
- La tarjeta informativa del rider seleccionado ahora toma hora y velocidad del `playbackPoint` cuando hay reproducción activa, para que el panel corresponda al punto histórico visible y no al estado en vivo.
- En `src/app/(admin)/monitoring/page.tsx`, el panel de historial ahora expone `Volver a vivo` para cerrar explícitamente el modo historial/replay sin depender de seleccionar otra unidad.
- El cierre de historial ahora separa `rider seleccionado` de `historial abierto`: al volver a vivo se limpia el replay, se evita la recarga automática del historial y el panel pasa a una vista compacta con CTA `Abrir historial`.
- Seleccionar un rider en la tabla o en el mapa ya no abre historial automáticamente; el recorrido sólo se consulta al accionar explícitamente `Abrir historial` o `Consultar recorrido` desde el panel lateral.
- La lista de riders en monitoreo ahora usa menú desplegable por unidad con acciones explícitas `Monitorear` y `Ver historial`, pensando en escala alta.
- El panel lateral del rider seleccionado se reorganizó como una vista con modos tipo pestaña: `Monitoreo` e `Historial`, para evitar saturar el layout cuando sólo se quiere seguimiento en vivo.
- Ajuste posterior de UX en monitoreo:
  - se eliminó el menú por unidad;
  - la columna lateral ahora tiene tabs globales `En vivo` e `Historial`;
  - `En vivo` muestra el listado completo de unidades;
  - `Historial` tiene su propio selector de rider y concentra la consulta/reproducción de recorrido sin mezclarlo con la lista operativa.

## 2026-03-23 - Web admin: bloquear acceso de repartidores

- Se bloqueó explícitamente el acceso web para cuentas de repartidor en:
  - `src/app/api/auth/sign-in/route.ts`
  - `src/app/(admin)/layout.tsx`
  - `src/app/(auth)/sign-in/page.tsx`
- El criterio usa `role_id === 'role-rider'` y también detecta roles cuyo nombre contenga `repartidor`, `rider` o `delivery`.
- Si una sesión de repartidor llega al admin web, se cierra la sesión y se redirige a `sign-in` con estado restringido.

## 2026-03-23 - Web admin: fix de modales/alerts que bloqueaban interacción

- Se corrigió `src/hooks/use-confirm.tsx` para que `AlertDialog` sea controlado con `onOpenChange`.
- Esto evita que el estado del overlay quede pegado después de cerrar alertas de confirmación y deja que la página recupere interacción normal sin refrescar.
- Se reforzó `src/hooks/use-confirm.tsx` para desmontar por completo el diálogo al cerrar, y `src/app/(admin)/layout.tsx` limpia estilos residuales de `body` (`pointer-events`, `overflow`, `paddingRight`) al cambiar de ruta como fallback defensivo.
- Se agregó un `BodyLockResetter` global en `src/app/providers.tsx` que observa diálogos/alertas abiertos y limpia `body.pointerEvents`/`overflow`/`paddingRight` cuando ya no existe ningún modal abierto en el DOM, para evitar que la interfaz quede bloqueada tras cerrar modales en cualquier pantalla.

## 2026-03-23 - Rider app: login por teléfono

- `src/screens/login_screen.dart` ahora autentica con `phone_e164` + contraseña en lugar de email.
- El login acepta tanto el teléfono con prefijo `+52` como sin prefijo, normalizando candidatos antes de consultar `riders`.
- La verificación sigue usando `bcrypt` contra `riders.password_hash`.

## 2026-03-23 - Rider app: push tap handling y bootstrap seguro

- `lib/services/rider_notification_service.dart` ahora separa la inicialización de `flutter_local_notifications` entre foreground y background para no pedir permisos desde el handler de background.
- `lib/services/rider_push_service.dart` usa `initialize(requestPermission: false)` en el background handler de FCM.
- `lib/main.dart` consulta `getNotificationAppLaunchDetails()` y procesa el payload de la notificación al arranque frío para abrir la app y llevarla al pedido o mapa correspondiente.
- `lib/screens/home_screen.dart` resolvió `riderId` priorizando el `id` guardado en sesión y sólo cae a `user_id` si hace falta, alineando la sesión actual con el login por teléfono.

## 2026-03-23 - Rider profile: seguridad de cuenta y cambio de contraseña

- La sección `Configuración de la cuenta` en `ProfileScreen` se renombró a `Seguridad de la cuenta` para no prometer edición de datos personales que todavía no está habilitada.
- Se agregó un flujo modal de cambio de contraseña con validación de contraseña actual, longitud mínima, complejidad básica y confirmación.
- El cambio de contraseña actualiza `riders.password_hash` usando bcrypt y no modifica otros datos del perfil.

## 2026-03-23 - Rider app: unificación de resolución de sesión/rider

- Se agregó `lib/services/current_rider_service.dart` para resolver de forma consistente el `rider.id` y `user_id` a partir de la sesión guardada tras el login por teléfono.
- `OrderAssignmentService`, `RiderAvailabilityService`, `RiderPushService`, `HomeScreen`, `OrdersScreen`, `DashboardScreen` y `HistoryScreen` ahora usan ese resolver único en lugar de asumir que `SessionManager.user.id` es siempre `user_id`.
- Se limpia el cache del resolver al iniciar/cerrar sesión para evitar arrastrar ids viejos entre pruebas.
- Con esto se realineó el acceso a perfil, pedidos asignados, dashboard, historial y disponibilidad después del cambio de login de correo a teléfono.

## 2026-03-23 - Orders admin: rechazo no bloquea asignación manual

- En `src/app/(admin)/orders/[id]/page.tsx`, la lista de `Asignar rider manualmente` sigue mostrando riders que hayan rechazado previamente la solicitud, siempre que sigan activos para órdenes, en la misma zona y con carga menor a 2 pedidos activos.
- El rechazo se mantiene como exclusión sólo para el redispatch automático/manual de notificación (`handleRedispatchFallback`), no para la selección manual desde admin.
- La UI del diálogo ahora marca explícitamente con badge `Rechazó esta solicitud` a esos riders para que el operador sepa el contexto antes de asignar.

## 2026-03-23 - Rider app: contraseña real en `users`, no en `riders`

- `lib/screens/login_screen.dart` sigue buscando al repartidor por `phone_e164` en `riders`, pero la comparación bcrypt ahora se hace contra `users.password_hash` usando `riders.user_id`.
- El payload guardado en sesión se compone con datos de `users` y `riders`, para mantener email/rol/estado del usuario sin perder el `rider.id`.
- `lib/screens/profile_screen.dart` también dejó de cambiar `riders.password_hash`; el cambio de contraseña ahora valida y actualiza `users.password_hash`.
- `lib/models/rider.dart` se limpió para dejar de modelar `password_hash` como parte del recurso `riders`, evitando que nuevas pantallas vuelvan a asumir que la contraseña vive en esa tabla.
- Ajuste de esquema real: la columna correcta es `users.password`, no `users.password_hash`, así que login y cambio de contraseña en Flutter ahora leen/escriben `password` manteniendo bcrypt sobre ese campo.

## 2026-05-15 - Shipping POS: modales aptas para mobile

- En `src/app/(admin)/shipping/components.tsx`, las modales de `AddressFormModal` y `ShippingMapModal` ahora tienen `max-height` relativo al viewport y `overflow-y-auto`, para que en móvil se pueda hacer scroll hasta el botón de guardar o el footer.
- `src/app/(admin)/shipping/page.tsx` usa `useLoadScript` con `id` estable para evitar que Google Maps se inserte dos veces al abrir el flujo de envío.

## 2026-08-25 - Persistencia para control operativo de monitoring

- Las migraciones `20260825100000_admin_web_sessions.sql` y `20260825101000_monitoring_operations_control.sql` establecen la persistencia server-only para sesiones administrativas e incidentes/acciones de monitoreo.
- `system_settings` incorpora umbrales opcionales con defaults de 7 minutos para pedidos sin asignar, 10 minutos para GPS desactualizado, 15 minutos para una unidad detenida en tránsito y 50 metros para movimiento significativo.
- `monitoring_incidents` se reconcilia desde backend mediante la RPC server-only `reconcile_monitoring_incidents`: recibe todas las condiciones del snapshot y sus tipos de regla evaluados, y hace deduplicación, upsert, resolución y retorno ordenado en una sola transacción/llamada.
- La RPC serializa snapshots con un advisory lock transaccional estable. Sólo resuelve incidentes activos de tipos incluidos en `p_evaluated_types` y nunca limpia una fila tocada por un snapshot posterior (`last_detected_at > p_now`). No se usa `pg_cron`.
- `monitoring_action_log` es append-only: el backend con `service_role` sólo puede consultar e insertar, y un trigger rechaza cualquier actualización o eliminación.
- La detección de entrega tardía permanece deshabilitada mientras `orders` no tenga un timestamp canónico de entrega esperada.
- Los cambios son aditivos, no agregan FKs rígidas para ids afectados por schema drift y preservan los fallbacks legacy de dispatch y asignación.

## 2026-09-07 - Consolidación web de `/monitoring`

- `/monitoring` dejó de renderizar la implementación monolítica y ahora usa una sola composición basada en `MonitoringOperationsDesk`.
- La vista operativa prioriza un listado compacto de toda la flota aprobada a la izquierda y un mapa dominante a la derecha.
- El snapshot protegido ahora incluye identidad, avatar, zona, disponibilidad, coordenadas, velocidad y curso de riders, además de negocio, cliente, pickup, entrega y ruta de pedidos activos.
- Se agregaron filtros por zona, disponibilidad y calidad de señal, además de búsqueda por rider, teléfono o id.
- Seleccionar un rider desde el listado o el mapa abre una tarjeta flotante sobre el mapa sin redimensionarlo, con pedido activo y acciones para centrar, solicitar ubicación, abrir historial o ver perfil.
- El mapa calcula `fitBounds` al entrar y al cambiar la flota filtrada, limita el zoom automático a 18, conserva clusters y anima los cambios de posición recibidos por Realtime.
- El modo historial oculta las demás motos, dibuja el recorrido y permite reproducir puntos con fecha, velocidad y curso; `Volver a flota en vivo` restaura el estado realtime.
- Realtime acepta inserciones y actualizaciones recientes de ubicación; el snapshot de 15 segundos permanece como respaldo operativo.
- Se retiró `live-map.tsx` como implementación duplicada; `page.tsx` quedó como entrada mínima a la mesa modular.
- Los incidentes siguen disponibles en una bandeja flotante opcional sobre el mapa, sin reservar una tercera columna permanente.
- La reconciliación de `monitoring_incidents` es degradable: si la RPC/migración no está disponible, el snapshot sigue entregando riders y pedidos, marca `incidents` en `dataHealth.disabledRules` y deja temporalmente vacía la bandeja de alertas.
- El modo historial aísla el recorrido consultado: no superpone la ruta, pickup/delivery del pedido activo ni marcadores de incidentes sobre la trayectoria del rider.
- Los puntos históricos se trazan en segmentos separados cuando existe un intervalo sin reportes mayor a 15 minutos, evitando dibujar desplazamientos rectos que no fueron registrados por GPS.
- No se ejecutaron pruebas ni compilación local por indicación operativa; la validación se realizará en el servidor de desarrollo/despliegue.

## 2026-10-05 - Aislamiento de acceso a pedidos de riders

- La app rider ya no consulta `orders` directamente con la clave pública. Las lecturas de pendientes, activos, historial, ganancias y detalle usan `/api/rider-orders` y el backend deriva `rider_id` del token firmado `rider_orders:read_write`.
- Los pendientes devueltos deben estar sin asignar, en `pending_acceptance`, dentro de vigencia, no agotados/rechazados y notificados al rider actual. El detalle por ID devuelve 404 para pedidos de otro rider.
- Aceptar, rechazar y avanzar estado usan `/api/rider-orders/actions`, que revalida el token, la asignación/notificación y el estado actual antes del CAS. Los tokens de ubicación conservan su scope separado.
- Flutter guarda la credencial de pedidos en secure storage y la renueva junto al token de ubicación. Se quitaron las suscripciones Realtime globales de pedidos; la flota del rider se actualiza por consultas scoped y Realtime sólo filtrado a su `rider_id`.
- El panel web de pedidos ahora lee y actualiza vía `/api/orders` con sesión HttpOnly de admin/owner y scope server-side del negocio.
- Migración `supabase/migrations/20261005090000_restrict_order_table_clients.sql`: revoca acceso directo `PUBLIC`/`anon`/`authenticated` a `orders` y tablas de detalle/eventos/asignaciones; los servicios server-side usan `service_role`.
- Aplicar la migración en Supabase después del despliegue de endpoints web y antes de instalar el build rider nuevo. No depender de RLS para el acceso del móvil; siempre usar los endpoints scoped.
- Pendiente confirmar las policies/grants reales de producción y verificar consultas de admin, owner y rider durante despliegue gradual.
- Después se implementó `/api/orders` y `/api/orders/[id]` para lectura/actualización web protegida, y el cliente React Query dejó de leer `orders` directamente con anon.
- `customers` ahora obtiene estadísticas desde la API protegida; la carga de pedidos activos por rider también se resuelve server-side.
- La migración `20261005090000_restrict_order_table_clients.sql` revoca los grants directos de `PUBLIC`, `anon` y `authenticated` sobre pedidos y tablas relacionadas; aplicar sólo tras desplegar endpoints y cliente web que usa sesión HttpOnly.

## 2026-10-06 - API de integraciones para negocios

- Se añadieron endpoints server-side para integraciones externas:
  - `GET /api/v1/orders`: lista pedidos del negocio autenticado con cursor de paginación.
  - `POST /api/v1/orders`: crea un pedido con `Idempotency-Key`.
  - `GET /api/v1/orders/{id}`: detalle scoped; pedidos inexistentes o de otro negocio devuelven `404`.
  - `GET|POST|PATCH|DELETE /api/business-integrations/key`: administración de la llave desde el perfil web autenticado; este endpoint no es parte de la API externa.
- La autenticación externa usa `Authorization: Bearer …`. El valor aleatorio completo se muestra una sola vez al crearlo/rotarlo; la base conserva sólo SHA-256 y el prefijo de identificación. No registrar ni compartir el secreto.
- La llave se administra exclusivamente por el usuario con role ID exacto `owen-business`, vinculado mediante `users.id` a un negocio en estado `ACTIVE`. El negocio se deriva en servidor; no se acepta scope de negocio enviado por el cliente.
- `POST /api/v1/shipping/quote` cotiza con la ubicación y el plan vinculados al API key; recibe las coordenadas del cliente y reutiliza las reglas de tarifa del POS. `POST /api/v1/orders` exige coordenadas y vuelve a calcular el envío en servidor; cualquier `delivery_fee` legado enviado por el consumidor se ignora para el precio persistido.
- El acceso a integraciones requiere además `businesses.api_enabled = true`. Sólo un administrador `role-admin` puede cambiarlo desde **Editar Negocio**; el permiso se guarda en el perfil del negocio y por defecto es `false`. Desactivarlo suspende API y gestión de claves inmediatamente sin revocar ni borrar la llave; al reactivarlo sólo funcionan llaves que sigan habilitadas y no revocadas.
- Límite compartido: 60 solicitudes por llave en cualquier ventana móvil de 60 segundos. Los cursores se firman con `BUSINESS_API_CURSOR_SECRET`, secreto sólo de servidor con al menos 32 caracteres. Configurarlo en todos los entornos de la aplicación antes de habilitar `GET /api/v1/orders`; nunca usar una variable `NEXT_PUBLIC_*`.
- Contrato OpenAPI 3.1 versionado en `src/lib/business-integrations/openapi.ts`; el perfil presenta la referencia Stoplight-style derivada de ese contrato. Rutas públicas descritas: `GET/POST /api/v1/orders` y `GET /api/v1/orders/{id}`.
- Las respuestas de lectura incluyen nombre/teléfono del destinatario y artículos estructurados (descripción, cantidad, precio unitario), consultados por IDs de pedidos previamente filtrados por negocio; no incluyen correo del cliente, `product_id`, IDs de artículo ni datos de asignación/rider. Todos los errores API v1 usan `{ error: { code, message, details? } }` con códigos estables y mensajes sin diagnósticos de base de datos.
- Migraciones aplicadas y verificadas en Supabase: `20261006054426_business_integrations_api.sql`, `20261006054717_fix_business_integration_phone_normalization.sql` y `20261006165155_business_orders_pagination_index.sql`. El índice compuesto de paginación aparece válido/listo en `grupohubs.orders`. Las tablas privadas tienen RLS sin acceso `anon`/`authenticated`; las funciones son invoker y su ejecución está restringida a `service_role`.
- Aplicada y verificada en Supabase: `20261006184151_business_api_entitlement.sql` agrega `businesses.api_enabled` como `boolean NOT NULL DEFAULT false`.
- Secuencia de despliegue para el control de acceso: (1) aplicar y verificar `businesses.api_enabled`; (2) configurar `BUSINESS_API_CURSOR_SECRET` como variable privada; (3) desplegar aplicación y contrato/API; (4) hacer smoke tests sólo contra datos de prueba; (5) habilitar el negocio desde Editar Negocio sólo tras autorización comercial. No exponer `SUPABASE_SERVICE_ROLE_KEY` ni otros secretos al cliente; nunca probar creación de pedidos en producción si dispara dispatch/push.

## Plantillas de correo de notificación (2026-10-31)

- Migración `src/sql/2026-10-31_email_notification_templates.sql`: inserta en `grupohubs.notification_templates` las plantillas con `channel = 'email'` y `status = 'ACTIVE'`, con `ON CONFLICT (template_key, channel) DO NOTHING`: `password.reset_request`, `password.reset_code`, `password.changed` y `account.welcome` (audience `system`).
- No requiere constantes nuevas: `app.name`, `app.site_url`, `app.brand_signature` y las variables de usuario/contraseña ya existen en el seed de `src/db/migrations/007_create_notification_templates.sql` y se envían desde `src/lib/password-reset.ts`.
- Estado: escrita, no aplicada en Supabase. Sin callers: `sendPasswordResetLink`, `sendPasswordResetCode` y `sendPasswordChangedNotice` siguen con `channel: 'whatsapp'`, y `account.welcome` no tiene código que lo envíe.
- Rollback: eliminar las 4 filas con `channel = 'email'` y esos `template_key`, sólo si no se requieren los registros de `notification_logs` vinculados (`template_id` tiene `ON DELETE SET NULL`).

## Correo con diseño de marca y envíos por correo (2026-10-30)

- `src/lib/mail/email-layout.ts`: `renderBrandedEmail` genera HTML con tablas y estilos inline (máx. 600px). Todo el contenido dinámico se escapa; los enlaces sólo se generan para http(s).
- `sendEmail` (`src/lib/mail/mailer.ts`) acepta `html` opcional además de `text`. La rama `email` de `sendNotification` construye el HTML.
- `APP_PUBLIC_URL`: URL pública del panel, usada para el logo `${APP_PUBLIC_URL}/logo-hid.png` en los correos. Si no está definida, se usa la constante `app.site_url`; si tampoco existe, el encabezado muestra sólo el nombre del sistema. Definir en `.env` y en el entorno de despliegue; ejemplo en `.env.example`. No es un secreto.
- Reset de contraseña: `password.reset_request`, `password.reset_code` y `password.changed` también envían correo (`channel: 'email'`) al correo del usuario, además del WhatsApp. El envío es best-effort: si el usuario no tiene correo, se omite sin error.
- Bienvenida: `account.welcome` se envía al correo del alta en `POST /api/riders` y `POST /api/businesses` (`src/lib/notifications/account-welcome.ts`), sin bloquear la respuesta.
- Requiere que la migración `src/sql/2026-10-31_email_notification_templates.sql` esté aplicada en Supabase. No se aplicó desde código.
- Riesgos pendientes: sin límite de tasa ni idempotencia en el envío de bienvenida (alta pública); los reintentos del wizard pueden duplicar el correo. Los envíos de correo se esperan con tiempo límite de 8 s (`src/lib/mail/send-with-timeout.ts`); si fallan o expiran, sólo se registra la plantilla y el error (sin destinatario en consola; ver registro de correos en BD abajo), y el alta o el flujo de reset continúan. La operación subyacente no se cancela al expirar, así que el registro en `notification_logs` puede quedar `pending` o actualizarse después.

## Registro de correos en notification_logs (2026-12-10)

- `sendNotification` (`src/lib/notifications/notification-service.ts`) ahora registra también los correos (`channel = 'email'`, `status` pending -> sent | failed) para poder diagnosticar entregas.
- Se guarda: `template_key`, `template_id`, `audience`, `provider`, `rendered_subject` y `recipient` enmascarado (`j***@gmail.com`, helper `maskEmail` en `src/lib/notifications/redact.ts`). `provider_response` sólo lleva `messageId` y `rejectedCount`. `error_message` pasa por `redactEmailAddresses` (los errores SMTP suelen incluir la dirección).
- Se omite: `variables` (`{}`) y `rendered_body` (texto fijo "(omitido: puede contener enlace o código de acceso)"), porque traen enlaces de reset o códigos. Los asuntos de las plantillas actuales sólo usan `{{user.name}}` y `{{app.name}}`; si se agregan asuntos con enlaces o códigos habría que revisarlo.
- Si el INSERT del log de correo falla, el correo se envía igual (sólo `console.error` sin datos personales). En WhatsApp se conserva el comportamiento (lanza). Con el timeout de 8 s la fila puede quedar `pending`.
- WhatsApp no cambia. Sin cambios de esquema: `notification_logs_channel_check` ya admite `email`. Pruebas: `tests/unit/notifications/redact.test.ts`.

## Seguridad del registro de repartidores (2026-10-30)

- Token de registro: 32 bytes base64url, enviado en el enlace `APP_PUBLIC_URL/site/deliveryman/apply/personal-info?token=…` y devuelto al creador en el 201 de `POST /api/riders`. Sólo se guarda el SHA-256 en `riders.registration_token_hash`; la vigencia está en `riders.registration_token_expires_at` (7 días). Helper: `src/lib/rider-registration-token.ts`.
- Autorización por ruta:
  - `POST /api/riders/[id]` (datos, documentos, envío final): `Authorization: Bearer <token>` válido para ese `riderId`. Sin token válido: 401. Token de otro repartidor: 403.
  - `GET /api/riders/by-token?token=…`: devuelve `riderId`, `status` y sólo las columnas de precarga del wizard. 404 si el token no es válido.
  - `DELETE /api/riders/[id]`: sólo admin, con `requireAdminOperationSession()` (sesión `hid-admin-session`). 401 sin sesión, 403 si no es `role-admin`.
- Lista blanca en `POST /api/riders/[id]` (`src/lib/rider-self-service.ts`): sólo datos personales, vehículo, póliza, extras, foto de perfil y documentos. Campos como `status`, `user_id`, `zone_id`, `password_hash` o `email` se descartan sin error. La selección de zona del paso 2 ya no se guarda desde el wizard; debe asignarla un administrador.
- Estado: el repartidor sólo cambia de `incomplete` a `pending_review` con el envío final (`submit=true`), que además invalida el token (`registration_token_expires_at = now`). Ya no hay transición automática al subir documentos. El resto de cambios de estado es administrativo.
- Subidas: máximo 5 MB; se valida la firma binaria (PDF, JPG, PNG, WEBP), el MIME declarado y la extensión. Las fotos sólo aceptan imágenes. El nombre del archivo en Storage es un UUID generado en servidor (`riders/<riderId>/<uuid>.<ext>`).
- La respuesta de `POST /api/riders/[id]` ya no incluye `password_hash` ni tokens.
- Wizard (`src/app/site/deliveryman/apply/_components/`): los pasos usan `?token=`. `?id=` se trata como enlace inválido. Los datos se cargan por `GET /api/riders/by-token` y no con consultas directas a Supabase.
- Pendiente: el enlace con el token queda registrado en `notification_logs` (`rendered_body` y `variables`). Ver también la sección de correo. Bucket de Storage: no se modificó; si es público, las URLs de documentos son públicas.
- Estado del token (`getRegistrationTokenState`): `active` (repartidor en `incomplete` y vigente), `submitted` (repartidor ya fuera de `incomplete`) e `invalid` (no coincide o venció sin envío). Las escrituras con token exigen `active`.
- Páginas del wizard (`personal-info`, `vehicle-info`, `policy-info`, `extras`, `submit`): son servidor. Validan el token antes de renderizar; si no es `active`, muestran sólo el aviso de `_components/registration-notice.tsx` (enlace no válido o solicitud enviada), sin formulario. El envío final lleva a `/site/deliveryman/apply/submitted`.
- Activación administrativa: `POST /api/riders/[id]/status` (sólo `requireAdminOperationSession()`), con body `{ status: 'approved' | 'rejected' | 'inactive' }`. Transiciones: `pending_review` a `approved` o `rejected`; `inactive` a `approved`; `approved` a `inactive`. Al aprobar envía `rider.account_activated` (best-effort, con timeout). Se usa `approved` y no `active` porque `riders_status_check` no acepta `active` y el resto de la app trata `approved` como repartidor activo.
- `api.riders.useUpdate` (`src/lib/api.ts`): los cambios de `status` de repartidor pasan por la ruta admin. Los demás campos siguen con update directo.
- `POST /api/riders/[id]` acepta dos credenciales. (1) Token de registro del mismo repartidor: lista blanca de repartidor (`riderSelfTextSchema` y archivos). (2) Sesión admin (`requireAdminOperationSession`): lista blanca administrativa (`riderAdminTextSchema`) que cubre lo que edita `rider-form.tsx`: `first_name`, `last_name`, `mother_last_name`, `phone_e164`, `birthDate`, `zone_id`, `address`, vehículo (`ownership`, `brand`, `year`, `model`, `color`, `plate`, `licenseValidUntil`), póliza (`insurer`, `policyNumber`, `policyValidUntil`), extras (`hasHelmet`, `hasUniform`, `hasBox`), `is_active_for_orders`, documentos, fotos y `avatar1x1Url`. Sin credencial válida: 401. Token de otro repartidor sin sesión admin: 403. Ni el token ni la sesión admin escriben `email`, `password_hash`, `user_id` ni `status` desde esta ruta; el estado sólo cambia por `POST /api/riders/[id]/status`.
- El formulario admin llama a `/api/riders/[id]/status` cuando cambia `status`, y después guarda el resto de campos. Si la ruta de estado falla, no se guarda el resto.

## Recuperación de contraseña por correo o teléfono (2026-10-31)

- Formularios y rutas: la página `forgot-password` acepta correo o WhatsApp en un solo campo (`identifier`). `POST /api/auth/password-reset/request` y `verify-code` aceptan `identifier`; `phone` se mantiene como alias para la app.
- Búsqueda de cuenta (`findPasswordResetAccount`): el correo busca en `users.email` (sin distinguir mayúsculas, con comodines escapados) y valida el perfil del canal (negocio ACTIVE para `web`, repartidor para `app`). El teléfono usa la búsqueda existente.
- Envío: el mismo enlace (web) o código (app) se envía por WhatsApp al número registrado y por correo a la dirección registrada, en paralelo y con timeout de 8 s. Si un canal falla o no existe, el otro se envía. La respuesta siempre es genérica.
- Límites: 3 solicitudes por cuenta en 10 minutos (`user_id` y tipo de cuenta) y 10 por IP en 10 minutos (`request_ip`). Ambos son silenciosos: responden la misma respuesta genérica.
- `delivery_channel` sigue en `'whatsapp'` porque la restricción de la tabla sólo admite ese valor. `recipient` guarda el WhatsApp si existe; si no, el correo.
- Confirmación (`password.changed`): va por WhatsApp y correo usando los contactos actuales del usuario según el tipo de cuenta.
- Restablecimiento de repartidor: `confirm` responde `accountType: 'rider'`, y la página muestra que ya puede ingresar desde la app de repartidores. Las cuentas web muestran el mensaje normal.

## Reenvío administrativo del enlace de registro (2026-10-31)

- `POST /api/riders/[id]/resend-registration`: sólo `requireAdminOperationSession()` (401 sin sesión, 403 si no es admin). Sólo para `status = 'incomplete'`; otro estado responde 409.
- Crea un token nuevo y guarda su hash y su expiración de 7 días. El enlace anterior deja de funcionar. El token nunca sale en la respuesta.
- Envía `rider.registration_link` por correo (al email del repartidor) y por WhatsApp (al `phone_e164`), en paralelo y con timeout. Un canal no afecta al otro.
- Límite: máximo 3 reenvíos por repartidor en una ventana fija de 24 horas que empieza en el primer reenvío. Al cuarto, responde 429. Si ningún canal envía, responde 502.
- Auditoría: `registration_last_resent_at` y `registration_last_resent_by` (id del admin) en `riders`.
- Requiere la migración `src/sql/2026-10-31_rider_registration_resend.sql` (columnas `registration_resend_count`, `registration_resend_window_started_at`, `registration_last_resent_at`, `registration_last_resent_by`). Está escrita y **no aplicada**; la aplica db-supabase. Hasta entonces la ruta responde 500 al consultar el repartidor.
- Menú de `src/app/(admin)/riders/columns.tsx`: "Reenviar enlace de registro" sólo para repartidores `incomplete`, con confirmación y toast con el mensaje del servidor.

## App de repartidores: escrituras por servidor y evidencias privadas (2026-10-31)

Contrato. Todas las rutas usan `Authorization: Bearer <token de pedidos>` (`requireRiderOrdersAccess`): 401 sin token válido, 403 si la cuenta no está aprobada.
- `POST /api/rider-app/availability` con `{ active: boolean }`: actualiza `riders.is_active_for_orders`. Responde `{ active }`.
- `POST /api/rider-app/push-token` con `{ token: string | null, platform: 'android' | 'ios' }`: actualiza `push_token`, `push_platform` y `push_token_updated_at`. El token no se devuelve.
- `POST /api/rider-app/password` con `{ currentPassword, newPassword }`: verifica la actual con bcrypt. 400 si no coincide. Aplica `passwordRegex` (la misma regla del resto del sistema) y guarda el hash en `users.password`, que es el que usa el login.
- `POST /api/rider-orders/{id}/proof` (multipart, campo `file`): sólo el repartidor asignado, en estados previos a la entrega. Valida 5 MB, firma binaria y tipo (JPG/PNG/WEBP). Sube a `DELIVERY_PROOF_BUCKET` (por defecto `hidelivery`) con ruta `orders/<orderId>/<riderId>/<uuid>.<ext>`. Responde `{ path }`. No devuelve URL.
- `POST /api/rider-orders/actions` con `advance` y `status: 'completed'`: acepta `deliveryProofPath` (ya no `deliveryProofUrl`). Valida que la ruta pertenezca a ese pedido y repartidor, confirma que el archivo existe y guarda el path en `delivery_proof_url`. No crea archivos, así que no hay huérfano que borrar en esa petición.
- Lectura: `delivery_proof_url` se devuelve firmado con TTL de 10 minutos (`withSignedDeliveryProof`) en `GET /api/rider-orders` y `GET /api/rider-orders/{id}`. Los valores antiguos con URL pública se convierten a path y se firman.

Pendiente en base (no aplicado): cambiar el bucket de evidencias a privado y revisar las políticas de `storage.objects`; quitar las escrituras directas de la app sobre `riders` y `users` con la clave pública (RLS). Fotos de documentos de repartidor y de tickets siguen en bucket público (`SUPABASE_BUCKET`).

## Lectura pública de riders y users (2026-11-03)

- `src/lib/db-columns.ts` define las listas seguras para el panel. El select por defecto de `api.riders` y `api.users` (y de sus mutaciones) usa esas listas, no `*`.
- Columnas excluidas de `riders`: `password_hash`, `push_token`, `push_platform`, `push_token_updated_at`, `registration_token_hash`, `registration_token_expires_at`, `registration_last_resent_by`.
- Columnas excluidas de `users`: `password`, `web_push_token`, `web_push_token_updated_at`.
- Pendiente en código: `settings/page.tsx` usaba `push_token` y `web_push_token` para contar destinatarios de push. Con la lista segura quedan en cero. Requiere una ruta de servidor que devuelva destinatarios sin tokens.
- Pendiente en servidor: `PATCH /api/users/[id]` devuelve la fila completa (incluido `password`) al navegador. Corrección de una línea (`.select(USER_SAFE_SELECT)`), no aplicada por ser ruta de servidor.
- Pendiente en base: la suscripción realtime sobre `riders` (monitoreo) recibe la fila completa. Hay que cerrarla con RLS o privilegios de columna, no sólo en el panel.

## Token de registro de repartidores (2026-10-31)

- Migración `src/sql/2026-10-31_rider_registration_token.sql` (forward-only, sin DROP ni DELETE): agrega `grupohubs.riders.registration_token_hash TEXT` y `registration_token_expires_at TIMESTAMPTZ` con `IF NOT EXISTS`, más el índice único parcial `riders_registration_token_hash_key` sobre `registration_token_hash` donde no es nulo. Sólo se guarda el hash del token.
- Plantillas de correo para repartidores (`channel = 'email'`, `status = 'ACTIVE'`, audience `rider`, `ON CONFLICT (template_key, channel) DO NOTHING`): `rider.registration_link` (variables: `user.name`, `registration.link`, `registration.expires_at`, `app.brand_signature`) y `rider.documents_received` (variables: `user.name`, `app.brand_signature`).
- Estado: escrita, **no aplicada** en la base. La verificación previa y la aplicación quedaron bloqueadas por permisos de lectura sobre producción.
- Rollback: el cambio es sólo aditivo. Para revertir hay que quitar el índice, las dos columnas y las dos filas de plantilla. Eso implica DROP y debe autorizarse aparte, porque la regla de esta migración es no borrar.

## Plantilla de cuenta de repartidor activa (2026-10-31)

- Migración `src/sql/2026-10-31_rider_account_activated.sql` (forward-only, sólo INSERT): plantilla `rider.account_activated` con `channel = 'email'`, `audience = 'rider'`, `status = 'ACTIVE'`, asunto "Tu cuenta de repartidor está activa", `ON CONFLICT (template_key, channel) DO NOTHING`. Variables: `user.name`, `app.brand_signature`.
- Estado: escrita, **no aplicada** en la base. La verificación previa (que no exista) y la aplicación quedaron bloqueadas por permisos de lectura sobre producción.
- Rollback: quitar la fila `rider.account_activated` con `channel = 'email'`. Requiere DELETE, así que necesita autorización aparte.

## Columnas de pedidos para dashboards (2026-10-31)

- Migración `src/sql/2026-10-31_orders_dashboard_columns.sql` (forward-only, sin DROP ni DELETE): agrega a `grupohubs.orders` las columnas `delivery_failure_reason TEXT`, `cancellation_reason TEXT`, `expected_delivery_at TIMESTAMPTZ` y `cancelled_by TEXT`, todas con `IF NOT EXISTS`, nullable y sin default.
- `cancelled_by` tiene el CHECK `orders_cancelled_by_check` (`'negocio'`, `'repartidor'`, `'cliente'`, `'admin'`, `'sistema'`). Sólo se agrega si la columna es nueva, dentro de un bloque `DO` que verifica en `information_schema`.
- Verificación previa reportada por el coordinador: las cuatro columnas no existían en `orders`. Esta sesión no volvió a verificarla en la base.
- Estado: escrita, **no aplicada**.
- Rollback: quitar el CHECK y las cuatro columnas. Requiere DROP y necesita autorización aparte.
- Nota de código: `src/lib/monitoring/snapshot-service.ts` fija `expectedDeliveryAt: null` y no selecciona `expected_delivery_at`. Hasta que se corrija, la regla `late-delivery` no se evalúa.

## Dashboard: seguridad del endpoint y vista por rol (2026-10-31)

- `GET /api/dashboard-stats` ya no es público. Antes usaba la service role key sin verificar sesión y devolvía ingresos y clientes de cualquier negocio con `?business_id=`.
  - Admin: `requireAdminOperationSession()`. Sin cookie o sesión inválida: 401. Sesión válida sin rol admin: 403. Sin `business_id` devuelve los agregados de siempre; con `business_id` usa `get_business_dashboard_stats_v2`.
  - Dueño: cookie de sesión de servidor `hid-owner-session` verificada por `requireOwnerSession()` (`src/lib/auth/owner-session.ts`). Ignora cualquier `business_id` del query y usa el negocio de la cookie. Si el query trae otro negocio, responde 403.
  - Dueño: estadísticas con `get_business_dashboard_stats_v2` (día en hora de México, ingresos y ticket con `completed` y `delivered`, `daily_rider_earnings` null) más consultas acotadas al negocio para cola de acciones, comparación con el mismo día de la semana anterior, tasa de cancelación y tiempo de entrega (oculto si no hay `picked_up_at` y `completed_at`). No devuelve teléfonos, GPS, documentos ni nombres de clientes.
  - Error 500: mensaje genérico. En logs sólo se registra el tipo de error, nunca mensajes de Supabase ni datos personales.
- Cookie de dueño: token `base64url(payload).HMAC-SHA256`, payload `{uid, bid, rol, exp}`. Dura 12 h, `httpOnly`, `secure` en producción, `sameSite=lax`, `path=/`. Se emite en `POST /api/auth/sign-in` sólo para rol dueño con negocio vinculado, después de validar credenciales. `POST /api/auth/sign-out` la borra.
- Variable nueva obligatoria: `OWNER_SESSION_SECRET` (mínimo 32 caracteres, sin valor por defecto). Sin ella el login de dueño responde 500 y el endpoint de dueño no autentica. Está documentada en `.env.example`. Hay que definirla en el entorno antes de probar.
- Pendiente: la cookie de admin (`hid-admin-session`) sigue emitiéndose también al dueño por el flujo de sign-in existente. El admin no la acepta porque el rol no es admin.
- Vista del dueño (`src/app/(admin)/dashboard/owner-dashboard.tsx`): ventas, pedidos y ticket del día con comparación contra el mismo día de la semana anterior; cola de acciones; estado de pedidos con etiquetas canónicas; ventas y pedidos de 7 días; cancelación; tiempo de entrega. Sin datos muestra "Hoy aún no hay pedidos. Ayer a esta hora tenías X". Si falla la carga muestra "No pudimos cargar tus datos" con reintento.
- Vista por rol: `getDashboardRole()` en `src/lib/auth/roles.ts` es la única decisión. Repartidor no renderiza nada (el layout ya cierra su sesión y redirige). Dueño ve la vista del dueño. Admin ve la vista HID con agregados. Otros roles de HID ven un estado sin datos y no disparan consulta.
- Estado de pedidos (`order-status-grid.tsx`) usa etiquetas canónicas: Pendiente, Aceptado, En negocio (`at_store`), En preparación (`cooking`), Listo para recoger, Recogido (incluye `on_the_way` y `out_for_delivery`), En destino, Completado (`completed` y `delivered`), Cancelado, Fallido y Reembolsado. Textos e iconos en tono -700 sobre fondos -50.
- En la capacidad de repartidores, "En uso" pasa a "Conectados / registrados".
- Dependencias de base: el tiempo de entrega usa `orders.picked_up_at` y `orders.completed_at` (migración `2026-05-04_homologate_order_statuses.sql`). Si no existen, esa tarjeta se oculta. La cola usa `rider_id` y `status`.
- Pendiente: `get_daily_dashboard_stats_v2` no se usa aquí. Devuelve sólo KPI del día y no trae los totales del admin (negocios, repartidores, series de 7 días), así que el admin mantiene su agregado actual.
- Pendiente: la vista de dueño no se ha probado en navegador.

## Privilegios de anon en riders y users (2026-11-03)

- Migración `supabase/migrations/20261103010000_anon_column_grants_riders_users.sql`: continúa `20261103000000_revoke_anon_rider_user_writes.sql`, que aplicó parcialmente en producción. Estado en producción según el líder: anon ya no tiene INSERT, pero conserva SELECT y UPDATE en riders y users, y puede leer `users.password`.
- Paso 1 (en el archivo, activo): `REVOKE UPDATE ON grupohubs.riders, grupohubs.users FROM anon`. Verificado en código: las escrituras de riders y users usan rutas de servidor con clave de servicio. Ningún componente del navegador escribe con anon.
- Paso 2 (comentado, pendiente): `REVOKE SELECT` de tabla sobre users y riders, y `GRANT SELECT` por columnas. No se aplica hasta que el panel web deje de usar `select('*')` con cliente anon en `src/lib/api.ts` (createApi) y las páginas de usuarios y repartidores. Si no, el panel deja de cargar.
- Rollback: restaurar UPDATE y SELECT de tabla para anon. Está al final del archivo.
- Estado: escrita, **no aplicada**. Falta la lista de columnas por information_schema.

## Cuenta de acceso en negocios y repartidores (2026-12-10)

- Componente reutilizable `src/components/admin/login-account-card.tsx` (`LoginAccountCard`): muestra nombre, correo de acceso, teléfono y estado de la cuenta, y permite cambiar la contraseña desde un diálogo (con botón mostrar/ocultar). `OwnerAccountCard` (negocios) y `RiderLoginAccountCard` (repartidores) son envoltorios.
- Negocios: `GET/PATCH /api/businesses/[id]/owner-account`. Ahora el card aparece también en `/businesses/[id]/edit`, además del detalle.
- Repartidores: `GET/PATCH /api/riders/[id]/login-account` (nuevo). Lee `riders.user_id` -> `users` (email, status) y `riders.phone_e164`. Si el repartidor no tiene `user_id`, responde 404 y el card muestra "Este repartidor aún no tiene cuenta de acceso". El card aparece en `/riders/[id]` y `/riders/[id]/edit`.
- Permisos: solo `role-admin` (`requireAdminOperationSession`); PATCH exige mismo origen, body estricto `{password, passwordConfirmation}`, misma regla de contraseña, `hashPassword`, `Cache-Control: no-store`. Nunca se devuelve ni registra la contraseña o su hash.
- Pruebas: `tests/unit/riders/login-account-route.test.ts`.
- NO hay migración de base de datos.

## Auditoría y cierre de sesiones al cambiar contraseña (2026-12-10)

- Migración `supabase/migrations/20261210000000_audit_logs_password_changed_at.sql`.
- Tabla `grupohubs.audit_logs` (id uuid, created_at, actor_user_id, actor_name, actor_email, action, target_type, target_id, target_user_id, metadata jsonb, ip). Ids de actor y objetivo son `text` porque `admin_web_sessions.user_id` es varchar y no se verificó el tipo real de `users.id` en producción. Índices por `created_at desc`, `action`, objetivo y actor.
- RLS activada sin políticas; `REVOKE ALL` a PUBLIC, anon, authenticated y service_role, y solo `SELECT, INSERT` a service_role. Append-only: triggers que rechazan UPDATE, DELETE y TRUNCATE. `metadata` nunca debe llevar contraseñas, hashes ni tokens.
- Columna `users.password_changed_at timestamptz` nullable. El backend debe rechazar tokens de repartidor emitidos antes de esa fecha. No se otorga a anon (su SELECT en users es por columnas, `20261103020000`).
- Migraciones **YA APLICADAS en producción el 2026-12-10**: `20261210000000_audit_logs_password_changed_at.sql` y `20261210010000_notification_logs_service_role_only.sql` (`notification_logs` solo accesible por `service_role`; anon/authenticated sin acceso).
- Hallazgo resuelto: `src/lib/api.ts` ya no expone `notificationLogs` (dejó de funcionar con anon y nada lo usaba). La lectura va por rutas de servidor.

### Backend
- `src/lib/audit/audit-log.ts`: `writeAuditLog({actor, action, targetType, targetId, targetUserId, metadata, request})`. Best-effort (si falla solo hace `console.error` con acción y código, nunca rompe la operación). `sanitizeAuditMetadata` quita recursivamente claves que contengan password/hash/token/secret/authorization/cookie/api key/credential/otp/reset code. IP desde el primer valor de `x-forwarded-for`, validada con `net.isIP`.
- `requireAdminOperationSession` ahora devuelve también `name` y `email` del admin (opcionales).
- `src/lib/audit/password-change.ts`: `passwordUpdateFields(hash)` (`password` + `password_changed_at = now`) y `afterAdminPasswordChange` (revoca sesiones, audita, avisa).
- Usado en `PATCH /api/riders/[id]/login-account` (target `rider`), `PATCH /api/businesses/[id]/owner-account` (target `business`) y `PATCH /api/users/[id]` (target `user`) cuando hay cambio de contraseña. Acción registrada: `user.password_changed_by_admin`, metadata `{sessions_revoked, self_change}`.
- Revocación: `admin_web_sessions.revoked_at = now()` donde `user_id` = usuario y `revoked_at is null`. Si el admin se cambia a sí mismo se conserva su sesión actual (comparando `token_hash` de la cookie) y se cierran las demás.
- Aviso al usuario: plantilla `password.changed` (`sendPasswordChangedNotice`), best-effort, nunca incluye la contraseña.
- `PATCH /api/users/[id]`: cuando el payload cambia contraseña ahora exige mismo origen y sesión `role-admin` (antes la ruta no tenía autenticación). Las demás actualizaciones de esa ruta siguen sin autenticación: ver pendientes.
- Tokens de repartidor: `src/lib/rider-token-freshness.ts` compara `issuedAt` del token (ya existente en los tokens, formato sin cambios) con `users.password_changed_at` vía `riders.user_id`. Si es anterior responde 401. Aplicado en `rider-auth/refresh`, `requireRiderOrdersAccess` (pedidos) y `rider-location/ingest`. `password_changed_at` nulo acepta todo; un fallo de consulta responde 503 (no cierra sesión por error transitorio).

### Rutas de lectura y UI
- `GET /api/audit/notifications` y `GET /api/audit/events`: solo `role-admin`, `Cache-Control: no-store`, paginación por cursor (`cursor`, `limit` máx. 100, por defecto 25), filtros validados (`channel`, `status`, `template_key`, `from`, `to`; eventos: `action`, `target_type`, `from`, `to`).
- Notificaciones devuelve solo `id, template_key, channel, status, recipient (enmascarado), error_message (correos y teléfonos enmascarados), rendered_subject, created_at`. Nunca `rendered_body`, `variables` ni `provider_response`. `notification_logs` no tiene `sent_at` en el esquema del repo, por eso no se devuelve.
- UI `/audit` ("Auditoría", solo super admin, ítem `adminOnly` en el menú): pestañas "Notificaciones" y "Cambios y acciones".
- Qué se registra hoy en `audit_logs`: solo cambios de contraseña hechos por un admin. No se registran contraseñas, hashes, tokens ni contenido de mensajes. No se registran aún los cambios de contraseña iniciados por el propio usuario (`/api/auth/change-password`, `/api/auth/password-reset/confirm`).
- Pruebas: `tests/unit/audit/*`, `tests/unit/riders/token-freshness.test.ts`, `tests/unit/riders/refresh-route.test.ts`, `tests/unit/riders/login-account-route.test.ts`.
- Pendientes: (1) `PATCH /api/users/[id]` sigue sin autenticación para cambios que no son contraseña (p. ej. `role_id`), requiere decisión de seguridad; (2) `change-password` y `password-reset/confirm` no ponen `password_changed_at` ni revocan sesiones; (3) los demás endpoints de repartidor que validen tokens deben usar `checkRiderTokenFreshness`.
- Rollback: el cambio es sólo aditivo. Para revertir hay que quitar el índice, las dos columnas y las dos filas de plantilla. Eso implica DROP y debe autorizarse aparte, porque la regla de esta migración es no borrar.

## Plantilla de cuenta de repartidor activa (2026-10-31)

- Migración `src/sql/2026-10-31_rider_account_activated.sql` (forward-only, sólo INSERT): plantilla `rider.account_activated` con `channel = 'email'`, `audience = 'rider'`, `status = 'ACTIVE'`, asunto "Tu cuenta de repartidor está activa", `ON CONFLICT (template_key, channel) DO NOTHING`. Variables: `user.name`, `app.brand_signature`.
- Estado: escrita, **no aplicada** en la base. La verificación previa (que no exista) y la aplicación quedaron bloqueadas por permisos de lectura sobre producción.
- Rollback: quitar la fila `rider.account_activated` con `channel = 'email'`. Requiere DELETE, así que necesita autorización aparte.

## Columnas de pedidos para dashboards (2026-10-31)

- Migración `src/sql/2026-10-31_orders_dashboard_columns.sql` (forward-only, sin DROP ni DELETE): agrega a `grupohubs.orders` las columnas `delivery_failure_reason TEXT`, `cancellation_reason TEXT`, `expected_delivery_at TIMESTAMPTZ` y `cancelled_by TEXT`, todas con `IF NOT EXISTS`, nullable y sin default.
- `cancelled_by` tiene el CHECK `orders_cancelled_by_check` (`'negocio'`, `'repartidor'`, `'cliente'`, `'admin'`, `'sistema'`). Sólo se agrega si la columna es nueva, dentro de un bloque `DO` que verifica en `information_schema`.
- Verificación previa reportada por el coordinador: las cuatro columnas no existían en `orders`. Esta sesión no volvió a verificarla en la base.
- Estado: escrita, **no aplicada**.
- Rollback: quitar el CHECK y las cuatro columnas. Requiere DROP y necesita autorización aparte.
- Nota de código: `src/lib/monitoring/snapshot-service.ts` fija `expectedDeliveryAt: null` y no selecciona `expected_delivery_at`. Hasta que se corrija, la regla `late-delivery` no se evalúa.

## Dashboard: seguridad del endpoint y vista por rol (2026-10-31)

- `GET /api/dashboard-stats` ya no es público. Antes usaba la service role key sin verificar sesión y devolvía ingresos y clientes de cualquier negocio con `?business_id=`.
  - Admin: `requireAdminOperationSession()`. Sin cookie o sesión inválida: 401. Sesión válida sin rol admin: 403. Sin `business_id` devuelve los agregados de siempre; con `business_id` usa `get_business_dashboard_stats_v2`.
  - Dueño: cookie de sesión de servidor `hid-owner-session` verificada por `requireOwnerSession()` (`src/lib/auth/owner-session.ts`). Ignora cualquier `business_id` del query y usa el negocio de la cookie. Si el query trae otro negocio, responde 403.
  - Dueño: estadísticas con `get_business_dashboard_stats_v2` (día en hora de México, ingresos y ticket con `completed` y `delivered`, `daily_rider_earnings` null) más consultas acotadas al negocio para cola de acciones, comparación con el mismo día de la semana anterior, tasa de cancelación y tiempo de entrega (oculto si no hay `picked_up_at` y `completed_at`). No devuelve teléfonos, GPS, documentos ni nombres de clientes.
  - Error 500: mensaje genérico. En logs sólo se registra el tipo de error, nunca mensajes de Supabase ni datos personales.
- Cookie de dueño: token `base64url(payload).HMAC-SHA256`, payload `{uid, bid, rol, exp}`. Dura 12 h, `httpOnly`, `secure` en producción, `sameSite=lax`, `path=/`. Se emite en `POST /api/auth/sign-in` sólo para rol dueño con negocio vinculado, después de validar credenciales. `POST /api/auth/sign-out` la borra.
- Variable nueva obligatoria: `OWNER_SESSION_SECRET` (mínimo 32 caracteres, sin valor por defecto). Sin ella el login de dueño responde 500 y el endpoint de dueño no autentica. Está documentada en `.env.example`. Hay que definirla en el entorno antes de probar.
- Pendiente: la cookie de admin (`hid-admin-session`) sigue emitiéndose también al dueño por el flujo de sign-in existente. El admin no la acepta porque el rol no es admin.
- Vista del dueño (`src/app/(admin)/dashboard/owner-dashboard.tsx`): ventas, pedidos y ticket del día con comparación contra el mismo día de la semana anterior; cola de acciones; estado de pedidos con etiquetas canónicas; ventas y pedidos de 7 días; cancelación; tiempo de entrega. Sin datos muestra "Hoy aún no hay pedidos. Ayer a esta hora tenías X". Si falla la carga muestra "No pudimos cargar tus datos" con reintento.
- Vista por rol: `getDashboardRole()` en `src/lib/auth/roles.ts` es la única decisión. Repartidor no renderiza nada (el layout ya cierra su sesión y redirige). Dueño ve la vista del dueño. Admin ve la vista HID con agregados. Otros roles de HID ven un estado sin datos y no disparan consulta.
- Estado de pedidos (`order-status-grid.tsx`) usa etiquetas canónicas: Pendiente, Aceptado, En negocio (`at_store`), En preparación (`cooking`), Listo para recoger, Recogido (incluye `on_the_way` y `out_for_delivery`), En destino, Completado (`completed` y `delivered`), Cancelado, Fallido y Reembolsado. Textos e iconos en tono -700 sobre fondos -50.
- En la capacidad de repartidores, "En uso" pasa a "Conectados / registrados".
- Dependencias de base: el tiempo de entrega usa `orders.picked_up_at` y `orders.completed_at` (migración `2026-05-04_homologate_order_statuses.sql`). Si no existen, esa tarjeta se oculta. La cola usa `rider_id` y `status`.
- Pendiente: `get_daily_dashboard_stats_v2` no se usa aquí. Devuelve sólo KPI del día y no trae los totales del admin (negocios, repartidores, series de 7 días), así que el admin mantiene su agregado actual.
- Pendiente: la vista de dueño no se ha probado en navegador.

## Privilegios de anon en riders y users (2026-11-03)

- Migración `supabase/migrations/20261103010000_anon_column_grants_riders_users.sql`: continúa `20261103000000_revoke_anon_rider_user_writes.sql`, que aplicó parcialmente en producción. Estado en producción según el líder: anon ya no tiene INSERT, pero conserva SELECT y UPDATE en riders y users, y puede leer `users.password`.
- Paso 1 (en el archivo, activo): `REVOKE UPDATE ON grupohubs.riders, grupohubs.users FROM anon`. Verificado en código: las escrituras de riders y users usan rutas de servidor con clave de servicio. Ningún componente del navegador escribe con anon.
- Paso 2 (comentado, pendiente): `REVOKE SELECT` de tabla sobre users y riders, y `GRANT SELECT` por columnas. No se aplica hasta que el panel web deje de usar `select('*')` con cliente anon en `src/lib/api.ts` (createApi) y las páginas de usuarios y repartidores. Si no, el panel deja de cargar.
- Rollback: restaurar UPDATE y SELECT de tabla para anon. Está al final del archivo.
- Estado: escrita, **no aplicada**. Falta la lista de columnas por information_schema.

## Cuenta de acceso en negocios y repartidores (2026-12-10)

- Componente reutilizable `src/components/admin/login-account-card.tsx` (`LoginAccountCard`): muestra nombre, correo de acceso, teléfono y estado de la cuenta, y permite cambiar la contraseña desde un diálogo (con botón mostrar/ocultar). `OwnerAccountCard` (negocios) y `RiderLoginAccountCard` (repartidores) son envoltorios.
- Negocios: `GET/PATCH /api/businesses/[id]/owner-account`. Ahora el card aparece también en `/businesses/[id]/edit`, además del detalle.
- Repartidores: `GET/PATCH /api/riders/[id]/login-account` (nuevo). Lee `riders.user_id` -> `users` (email, status) y `riders.phone_e164`. Si el repartidor no tiene `user_id`, responde 404 y el card muestra "Este repartidor aún no tiene cuenta de acceso". El card aparece en `/riders/[id]` y `/riders/[id]/edit`.
- Permisos: solo `role-admin` (`requireAdminOperationSession`); PATCH exige mismo origen, body estricto `{password, passwordConfirmation}`, misma regla de contraseña, `hashPassword`, `Cache-Control: no-store`. Nunca se devuelve ni registra la contraseña o su hash.
- Pruebas: `tests/unit/riders/login-account-route.test.ts`.
- NO hay migración de base de datos.

## Auditoría y cierre de sesiones al cambiar contraseña (2026-12-10)

- Migración `supabase/migrations/20261210000000_audit_logs_password_changed_at.sql`.
- Tabla `grupohubs.audit_logs` (id uuid, created_at, actor_user_id, actor_name, actor_email, action, target_type, target_id, target_user_id, metadata jsonb, ip). Ids de actor y objetivo son `text` porque `admin_web_sessions.user_id` es varchar y no se verificó el tipo real de `users.id` en producción. Índices por `created_at desc`, `action`, objetivo y actor.
- RLS activada sin políticas; `REVOKE ALL` a PUBLIC, anon, authenticated y service_role, y solo `SELECT, INSERT` a service_role. Append-only: triggers que rechazan UPDATE, DELETE y TRUNCATE. `metadata` nunca debe llevar contraseñas, hashes ni tokens.
- Columna `users.password_changed_at timestamptz` nullable. El backend debe rechazar tokens de repartidor emitidos antes de esa fecha. No se otorga a anon (su SELECT en users es por columnas, `20261103020000`).
- Pendiente de backend: escribir en `audit_logs`, actualizar `password_changed_at` y revocar filas de `admin_web_sessions` al cambiar contraseña.
- Estado: escrita, **no aplicada**. Rollback: borrar `audit_logs` y la columna `password_changed_at` (requiere autorización).

## Cierre de PATCH /api/users/[id] y auditoría de rutas API (2026-12-10)

- `PATCH /api/users/[id]` exigía sesión solo al cambiar contraseña; ahora, para todo body: mismo origen (403) + `requireAdminOperationSession` con role-admin (401/403 genéricos, `no-store`). Valida que `role_id` exista en `roles` (400 si no), rechaza que un admin se desactive o cambie su propio rol (400), escribe `user.role_changed` y `user.status_changed` en `audit_logs` (metadata con valor anterior/nuevo, sin contraseñas) y no devuelve `error.message` de Supabase. No existen GET/DELETE en `users/[id]`.
- Nuevo guard `src/lib/auth/admin-api-guard.ts` (`guardAdminRequest`): sesión role-admin; mismo origen en métodos que no son GET/HEAD. Aplicado a `integrations/evolution` (GET/POST/DELETE), `push/test`, `notifications/test-send`, `areas` (POST) y `businesses/[id]` (DELETE).
- `/api/audit/notifications` redacta `rendered_subject` y `UUID_PATTERN` de `src/lib/audit/query.ts` exige UUID real.
- Rutas públicas por diseño (no tocadas): `riders` POST y `riders/[id]` (registro público, token), `riders/by-token`, `businesses` POST y `businesses/[id]` POST (registro público de negocio), `auth/sign-in`, `auth/sign-out`, `auth/password-reset/*`, `rider-auth/*`, `rider-app/*` y `rider-location/ingest` (token propio), `v1/*` (API key de negocio).
- Pendientes por decisión (siguen sin sesión): `customers` POST, `customers/[id]` DELETE, `products` POST, `products/[id]` POST, `business-branches` POST y `[id]` PATCH (los usa también el dueño de negocio; requieren helper admin-o-dueño con scope), `push/order-event`, `push/order-status`, `push/web-token` (userId arbitrario; debería atarse al usuario de la sesión) y `auth/change-password` (userId en el body, sin sesión; sin límite de intentos).
- Pruebas: `tests/unit/users/user-patch-route.test.ts`, `tests/unit/auth/admin-api-guard.test.ts`. Sin migración de base de datos.
