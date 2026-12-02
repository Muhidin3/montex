# Frontend UI system

The web app uses Ant Design v6 with one theme. Tailwind is used only for layout and spacing. Every screen is built from the components listed here.

## Look and feel

- The brand is **Montex**. The sidebar and the login brand panel are navy-black. Content sits on cool blue-white surfaces, text is dark slate ("ink"), and the accent is royal blue. There are no gradients, glows, or decorative colors.
- Gold is reserved for the Montex logo and wordmark. Do not use gold for buttons, links, statuses, or charts, because it would be confused with the amber warning color.
- Cards have a thin border and a very soft shadow. The header is translucent white and blurs content scrolling under it. Status tags are pill-shaped.
- Radii are 6 px for small elements, 8 px for controls and 12 px for cards. Animations are short (150–200 ms).
- Fonts are Inter (Latin) and Noto Sans Ethiopic (Amharic), loaded with `next/font`. Numbers always use Western digits and tabular figures.
- Status colors mean only one thing each. Green means confirmed or within tolerance. Amber means waiting or needs attention. Red means disputed, cancelled, or out of tolerance. Navy means locked.

| Token | Value | Use |
|---|---|---|
| `blue.500` | `#2254C5` | Primary buttons, links, focus, selected states |
| `navy.950` | `#070C18` | Sidebar, login brand panel |
| `gold.400` / `gold.600` | `#D7B15F` / `#9C7628` | Montex logo on dark / on light backgrounds only |
| `ink.900` | `#0F172A` | Body text |
| `paper.100` | `#F2F5FA` | Page background |
| `paper.0` | `#FFFFFF` | Cards, inputs, tables |
| `green.600` | `#1F7A4A` | Success |
| `amber.600` | `#A55A07` | Warning |
| `red.600` | `#B42318` | Error |

The source of truth is [`frontend/theme/palette.ts`](../frontend/theme/palette.ts) and [`frontend/theme/antd-theme.ts`](../frontend/theme/antd-theme.ts). antd exposes every token as a CSS variable with the `--erp-` prefix (for example `var(--erp-color-primary)`).

## Layouts

| Layout | Component | Used for |
|---|---|---|
| Office | `components/shell/app-shell.tsx` | All pages in the `app/[locale]/(workspace)` route group. Has a collapsible sidebar that becomes a drawer below 992 px, a connection indicator, a language switch, and the account menu. |
| Floor | `components/shell/floor-shell.tsx` | One-task tablet screens. Has larger controls (48 px), a sticky footer for the submit button, and a connection indicator. |

The sidebar shows a module only when the user has at least one permission starting with that module's prefix (for example `fabric.`). This only hides menu items; the API still enforces every permission. When you add a module page, add its entry to `components/shell/navigation.tsx` in the same change.

## Components

| Component | Purpose |
|---|---|
| `PageHeader` | Page title, description, record metadata, and actions |
| `DataTable` | Table with loading, empty, and error states, and either offset pagination (25/50/100 per page) or cursor pagination (previous/next) |
| `FilterBar` | Filter controls placed above a table, with a reset button |
| `RecordStatusTag`, `HandoverStatusTag`, `ToneTag` | Status labels for the record lifecycle (§7.1) and handovers (§7.3) |
| `RecordMeta` | Document number, status, author, submit time, version, and the time left in the edit window |
| `EditWindowCountdown` | Time left in the 30-minute edit window. Display only; the server decides what can be edited |
| `HandoverCounts` | Sent count, received count, and difference for two-party handovers |
| `Quantity` | Decimal string from the API plus its unit, with thousands separators. It does not round or convert |
| `DateTimeText` | A timestamp or business date shown in `Africa/Addis_Ababa`, in the Gregorian or Ethiopian calendar |
| `StatCard` | One KPI value |
| `EmptyState`, `ResultState` | Empty, error, no-access, and no-connection states |
| `ReasonModal` | Collects the required reason for cancellations, correction requests, and rejections |
| `NumericKeypad` | On-screen keypad for floor entry. The value stays a string with limits on integer and decimal digits |
| `FloorActionTile` | Large link tile on floor home screens |

To review every component, run `pnpm dev` and open `/en/ui-kit`. Each section has a "Looks good / Needs change" control and a notes box. Notes are kept in the browser's local storage, and **Copy review** copies them as Markdown. `/en/ui-kit/floor` shows the floor layout on its own. These pages return 404 in production builds.

## Rules

- Do not use colors, radii, or shadows outside the theme. Use `palette`/`tones` or the `--erp-*` variables.
- Quantities and money come from the API as decimal strings. Display them with `Quantity`. Never turn them into JavaScript numbers.
- All text comes from `messages/en.json` and `messages/am.json`. antd has no Amharic locale, so antd's built-in text stays English. Supply your own text where it is visible (for example `DataTable` empty states).
- antd's CSS-in-JS goes into `@layer antd`. `app/layer-order.css` sets the layer order so Tailwind utilities override antd and antd overrides Tailwind's base reset. Do not use `!important` utilities to win against antd.
- Server Components cannot use compound antd members such as `Typography.Text`, `Form.Item`, or `Skeleton.Avatar`, because they are undefined on the client reference. Put that markup in a client component.
- `@ant-design/icons` has no `"use client"` directive. In Server Components, import icons through `components/ui/icons.ts`, and add each new icon there.
- Before a submit button sends anything, check that the device is online with `useOnlineStatus()` (§7.10).

## Configuration

| Variable | Where | Meaning |
|---|---|---|
| `API_INTERNAL_ORIGIN` | Web server, required | API origin that the Next.js server uses to load the signed-in user, for example `http://127.0.0.1:3001`. Browsers keep calling `/api` on the same origin. |
| `DEV_API_ORIGIN` | Development only | Target that `next dev` rewrites `/api/*` requests to |

## Not built yet

- Ethiopian date **picker**. This needs the Ethiopian ↔ Gregorian conversion package (`packages/calendar`, §7.5) and its tests. Ethiopian dates can already be **displayed** through `Intl` with `DateTimeText`.
- Per-user calendar preference. `DateTimeText` takes a `calendar` prop until the profile stores this setting.
- Change-password screen for users with `mustChangePassword`.
- Notification bell. It is waiting for the notifications module.
- TanStack Query provider and the generated API client. Add them with the first module that loads data on the client.
