# ipucfb.com

Página web de la congregación IPUC — *Un Señor, una fe, un bautismo* (Efesios 4:5).

## Stack

- **Next.js 16** (App Router, Turbopack, `cacheComponents`) + React 19
- **Tailwind CSS 4** con el design system IPUC (`src/app/globals.css`, vista en `/design-system`)
- **Prisma 6 + Neon** (driver serverless `@prisma/adapter-neon`)
- **Wasapi** (`@wasapi/js-sdk`) para llevar oraciones/visitas/mensajes a WhatsApp

## Arranque

```bash
pnpm install
cp .env.example .env   # llena DATABASE_URL, DIRECT_URL y WASAPI_*
pnpm db:migrate        # crea las tablas en Neon
pnpm dev
```

La página funciona sin base de datos ni Wasapi (los horarios salen de `src/config/church.ts`),
pero el formulario solo guarda/avisa cuando esas variables están configuradas.

## STAMINA 2027 (jóvenes)

| Ruta | Qué es |
|---|---|
| `/jovenes/entrar`, `/jovenes/cuenta` | Cuenta del joven (WhatsApp + PIN), saldo, mapa del año y tienda |
| `/jovenes/equipo` | Panel del equipo: llegadas en vivo, cronograma editable, jóvenes y STAMS |
| `/jovenes/equipo/calendario` | Propuesta del año: cada quien da su check, deja notas, anota los turnos (predica, dirige, alabanza, aseo), edita y vota el lema, los colores y el logo (se pueden subir ideas). Se entra solo con el correo (no abre el panel) |
| `/jovenes/equipo/qr` | Pantalla del QR único. Cambia cada 30 s y se enciende 1 h antes de cada evento |
| `/jovenes/qr` | A donde lleva el QR: según la hora decide el evento y si llegó temprano |

`jovenes.ipucfb.com/algo` lleva a `ipucfb.com/jovenes/algo`.

```bash
pnpm db:deploy                                       # crea las tablas
pnpm jovenes:cronograma ~/ruta/cronograma.json       # carga eventos y tienda (no pisa lo editado)
pnpm jovenes:equipo correo@ejemplo.com "Nombre"      # enlace de acceso al panel (añade AUXILIAR si no ve lo confidencial)
pnpm test                                            # reglas de horario y racha
```

Requiere `STAMINA_SECRET`. El repo es público: el JSON del cronograma y los correos del equipo **no** se suben.
Reglas (ventana, llegada temprano, racha) en `src/lib/stamina/rules.ts`; bonos en `src/config/stamina.ts`.
Aviso de llegada por WhatsApp: se activa al poner `WASAPI_CHECKIN_TEMPLATE_ID`.

## Dónde cambiar las cosas

| Qué | Dónde |
|---|---|
| Nombre, dirección, pastores, WhatsApp, redes | `src/config/church.ts` (busca «POR CONFIRMAR») |
| Horarios de cultos | tabla `Service` en Neon, o `defaultServices` en `src/config/church.ts` |
| Colores, tipografía, sombras | `src/app/globals.css` (`@theme`) |
| Secciones de la home | `src/components/sections/` |
| Lógica de WhatsApp | `src/lib/wasapi.ts` |

## Design system

- Azul institucional `navy-700` `#00338d`, celeste `sky-500` `#009fda`, dorado `gold-400` `#f0ab00` (tomados de ipuc.org.co)
- Tipografía: Source Sans 3 (texto, pariente libre de Myriad Pro) + Oswald (títulos)
- Logos en `public/brand/` (IPUC azul y blanco, SonarPiano solo sobre fondo oscuro)

---

Desarrollado por amor, por ser siervo por amor, por [@thisalvarez](https://www.instagram.com/thisalvarez) · Financiado por [SonarPiano](https://sonarpiano.com)
