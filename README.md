# Plataforma de clases de Mario

Página de venta y, más adelante, área privada de alumnos. Next.js, TypeScript, PostgreSQL y Stripe.

## Ponerla en marcha

```bash
npm install
cp .env.example .env.local   # rellena los valores
npm run db:migrate           # necesita DATABASE_URL en el entorno
npm run dev
```

Para probar pagos: usa una clave `sk_test_…` y reenvía los avisos con
`stripe listen --forward-to localhost:3000/api/stripe/webhook`.

| Comando | Qué hace |
| --- | --- |
| `npm test` | Pruebas de compra, reembolso, disputas y embudo |
| `npm run typecheck` / `npm run lint` | Tipos y estilo de código |
| `npm run check:launch` | Lista lo que falta antes de vender |

## Dónde se cambia cada cosa

- Precio, contacto, vídeo, foto y políticas: `src/content/site.ts`
- Textos de las secciones y costes: `src/content/landing.ts`
- Textos legales: `src/content/legal.ts`

Un dato a `null` sale marcado como «Pendiente». Con claves reales de Stripe, la compra queda cerrada mientras falte alguno.

## Cómo funciona la compra

1. `POST /api/checkout` exige la casilla de desistimiento y abre Stripe Checkout.
2. Stripe avisa a `/api/stripe/webhook`. Ahí, y solo ahí, se guarda la compra, ligada al correo del pago.
3. `/gracias` informa, pero no concede acceso.

Avisos que hay que activar en Stripe: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
`charge.refunded`, `charge.dispute.created` y `charge.dispute.closed`.

Falta por construir: el correo tras el pago, el registro con código y el área de alumnos.

## Decisiones de seguridad

- **Firma e idempotencia:** el webhook verifica la firma. Un aviso repetido no duplica la compra ni deshace un reembolso, y si un reembolso llega antes que su compra se pide a Stripe que lo reintente.
- **Contenido:** CSP estricta con un nonce por petición, sin scripts ni estilos externos. Por eso la portada se genera en cada visita.
- **Peticiones:** las rutas que usa el navegador solo aceptan JSON pequeño enviado desde la propia web.
- **Medición sin cookies:** cada carga de página usa un identificador aleatorio que vive en memoria. No se guardan IP ni datos personales en el embudo.
- **Pendiente en Cloudflare:** límite de peticiones en `/api/checkout` y `/api/events`, y bloqueo de rastreadores. `robots.txt` solo disuade.

## Consultar el embudo

```sql
select type, utm_source, count(*) from funnel_events group by 1, 2 order by 3 desc;
```
