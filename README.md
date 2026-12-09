# Atrium

A multi-chain AI trading desk for crypto traders. Atrium normalizes positions from Hyperliquid, Solana, Ethereum and Base into one book, enforces hard risk rules, and runs an agent that proposes changes (reduce, hedge, close) which execute only after explicit approval. Every decision is written to an audit log, and a global kill switch halts execution everywhere.

This repository is the front end, with a realistic mock data layer so the whole desk works without exchange API keys.

## Run it

Requires Node.js 18.18 or newer (20+ recommended).

```bash
npm install
npm run dev
```

Open http://localhost:3000.

- `/` is the home page, `/architecture` explains the connector system.
- `/app` is the desk. Connect a wallet and you land on the dashboard.

Production build:

```bash
npm run build && npm start
```

### Wallet connection

Connecting goes through Atrium's own modal, `components/wallet/ConnectWalletModal.tsx`, built on wagmi 2 and viem. Its layout and measurements follow RainbowKit's phone sheet: "Connect a Wallet" with a row of wallet logos on a lighter band, then "What is a Wallet?" with **Get a Wallet** and **Learn More**. Phones get a bottom sheet; wider screens get the same card centred. RainbowKit can only recolour its own modal, so it now supplies just the account menu behind the address chip in the top bar.

Every supported wallet is always listed, on phones and desktop alike: **Browser Wallet**, **MetaMask**, **OKX Wallet**, **Coinbase**, **Rabby** and **Trust Wallet**, in that order. Any other wallet that announces itself (Phantom, Brave and others) is added with its own icon, and **WalletConnect** comes last once `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` is set. They sit in a four-column grid that wraps into rows, so nothing is hidden or scrolled out of view at any width down to 320px.

What tapping a wallet does:

| Wallet | Installed in this browser | Not installed, desktop | Not installed, phone |
| --- | --- | --- | --- |
| Browser Wallet | Connects to whichever wallet owns `window.ethereum` | Explains how to add one | Explains that phone browsers don't hold wallets |
| MetaMask | Connects to MetaMask's extension | Link to the extension for this browser | Opens Atrium inside the MetaMask app's browser |
| OKX Wallet | Connects to OKX's extension | Link to the extension for this browser | Opens Atrium inside the OKX app's browser |
| Coinbase | Connects to the extension | Coinbase's Smart Wallet sign-in window | Coinbase's Smart Wallet sign-in window |
| Trust Wallet | Connects to its extension | Link to the extension for this browser | Opens Atrium inside the Trust Wallet app's browser |
| Rabby | Connects to its extension | Link to the extension for this browser | Explains how to open Atrium in the Rabby app, with a link to get it |
| WalletConnect (with a project ID) | QR code on desktop, wallet list on phones | | |

While a wallet is asked to connect, a teal ring runs around its logo and the lower section explains what to approve. Declined requests, a request already open in the wallet and a wallet that doesn't answer each get a plain message with **Try again**. **Get a Wallet** lists download links for this browser or phone (App Store on iOS, Google Play on Android, the right extension store on desktop). **Learn More** opens ethereum.org's guide to wallets.

How installed wallets are found (`lib/walletDetect.ts`, used by `lib/wagmi.ts`):

- **EIP-6963 first.** Every modern extension announces itself, so MetaMask, OKX, Rabby and Trust can all be installed at once and each tile connects to the right one, whichever of them owns `window.ethereum`. wagmi's `multiInjectedProviderDiscovery` turns each announcement into its own connector.
- **Legacy fallback.** `window.ethereum`, its `providers` list and OKX's `window.okxwallet` are read for older extensions and in-app wallet browsers, with each wallet told apart by its own flags. Each known wallet has a matching `injected` connector for this case.
- **Late injection.** Discovery reruns on `ethereum#initialized`, shortly after load and whenever the modal opens, so a slow extension still shows up.

The connection persists across reloads (wagmi reconnects silently), and a successful connection from any `/app` route lands on the dashboard.

If a wallet that is installed doesn't appear, check that the extension is allowed to run on the site (some, like Rabby and MetaMask, have per-site access settings), and that the app isn't inside an iframe, where many extensions don't inject.

Wallet logos are the official marks, taken from RainbowKit (MIT License, Copyright (c) 2024 Rainbow) and embedded in `lib/walletIcons.ts`. Names, download links and phone app links live in `lib/wallets.ts`.

To also offer WalletConnect (any mobile wallet, by QR code or deep link), create a free project ID at https://cloud.reown.com, add `localhost` and your production domain to its allowed origins, and put it in `.env.local`:

```bash
cp .env.example .env.local
# NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
```

Restart `npm run dev` after changing it. Disconnecting from Settings or the account menu ends the session cleanly and returns to the connect screen.

Connecting shares the wallet address only. Balances and positions in the desk come from the mock data layer described below, so the whole product works end to end before exchange APIs are wired.

## What works

| Area | Behavior |
| --- | --- |
| Connect gate | Unconnected visits to any `/app` route show the connect screen. Connecting from any route lands on the dashboard. Disconnecting returns to it. |
| Dashboard | Portfolio metrics, an equity chart (24H, 7D, 30D, with a crosshair readout) beside the agent's suggestions, a market strip of the six largest holdings with price, 24h change, sparkline, funding and size, the position book, the execution panel (connector status and kill switch) and the latest audit entries. |
| Live book | Prices follow a mean-reverting random walk every 2.4s. Equity, PnL, leverage, liquidation distance, funding and rule status recompute on every tick. Numbers animate between values. |
| Agent | `lib/agent.ts` scans the book on every tick and after every rule change. It raises suggestions for breached position size, leverage, liquidation distance and funding, plus early advisories as funding nears its threshold. |
| Approve | Shows the order being sent, simulates a fill at mark with slippage and taker fee, updates the position, credits realized PnL, and writes an execution entry to the audit log. Impact rows are projected with the same simulation that executes, so what you see is what happens. |
| Dismiss | Logs the decision and suppresses the same suggestion for 30 minutes. |
| Risk rules | Six editable hard limits with live status (within, approaching at 80%+, breached). Saving logs old and new values and can immediately raise new suggestions. |
| Kill switch | Press and hold to engage (pointer, Space or Enter). Voids pending suggestions, disables approvals, shows a lock banner, and is logged. Release from Settings or the top bar. |
| Audit log | Grouped by day, filterable by type and chain, expandable fill details, CSV export. |
| Settings | Connected accounts with sync status. The Base connector starts in a delayed state so the error and retry flow is visible. Notification toggles. Disconnect. |
| Persistence | Session, rules, kill switch state and notification settings persist in `localStorage`. The mock book regenerates on each load. |

## Project structure

```
app/
├── layout.tsx                 Root layout, Geist fonts, metadata, site/desk transition
├── (site)/
│   ├── layout.tsx             Persistent header; content and footer transition between routes
│   ├── page.tsx               Home
│   └── architecture/page.tsx  Architecture
└── app/
    ├── layout.tsx             Desk shell: dark terminal theme, wallet providers, connect gate
    ├── page.tsx               Dashboard
    ├── positions/page.tsx
    ├── rules/page.tsx
    ├── audit/page.tsx
    ├── settings/page.tsx
    └── error.tsx              Designed error state

components/
├── layout/       AppShell, Sidebar, TopBar, ConnectGate, MobileNav, LockBanner, ShellSkeleton
├── dashboard/    PortfolioSummary, EquityChart, MarketStrip, RiskAlerts, AlertCard, PositionsPreview,
│                 ExecutionPanel, AuditPreview
├── positions/    PositionsTable, PositionRow, PositionsView
├── rules/        RulesList, RuleEditor, RulesView
├── audit/        AuditView, Outcome
├── settings/     SettingsView
├── shared/       MetricCard, ChainBadge, RiskIndicator, KillSwitch, EmptyState, PageHeader, Figures
├── home/         Home sections, hero panel, compare slider
├── architecture/ LayerDiagram and architecture sections
├── motion/       RouteTransition, Magnetic, ScrollProgress
├── site/         Public header, footer, Reveal / Stagger / MaskLines
├── providers/    Wagmi, RainbowKit (account menu), React Query, store hydration, TerminalTheme
├── wallet/       ConnectWalletModal, useWalletOptions, walletModalStore
└── ui/           Button, Panel, Badge, Dialog, Toggle, SegmentedControl, Skeleton, Toaster, Icons, Logo, XLink

lib/
├── types.ts        Domain types
├── risk.ts         Equity, leverage, liquidation, funding, rule evaluation, risk score
├── agent.ts        Suggestion generation and impact projection
├── execution.ts    Fill simulation shared by projection and execution
├── mock-data.ts    Seed book, rules and audit history
├── chains.ts       Chain metadata and colors
├── format.ts       Number, currency and time formatting
├── motion.ts       Easing curves, springs and shared variants
├── series.ts       Seeded equity history for the chart, ending at live equity
├── walletDetect.ts Installed-wallet discovery (EIP-6963 and window.ethereum)
├── wallets.ts      Wallets the connect modal offers: names, download and app links
├── walletIcons.ts  Official wallet logos as data URIs
└── wagmi.ts        Wallet connectors and chains

store/
├── useAtriumStore.ts   Single Zustand store
└── useToastStore.ts
```

## State

`store/useAtriumStore.ts` holds wallet session, portfolio snapshot, positions, alerts, audit log, rules, connector status, kill switch and UI state, with the actions `connectWallet`, `disconnect`, `approveAlert`, `dismissAlert`, `updateRule`, `activateKillSwitch`, `releaseKillSwitch`, `setSelectedChain`, plus `tick` and `loadDesk` for the live feed. Every dashboard component reads from it.

## Replacing the mock layer

The risk engine and agent operate only on the normalized `Position` and `CashBalance` types, so real data slots in at two points:

1. `createDesk()` in `lib/mock-data.ts` produces the initial book. Replace it with calls to your connectors.
2. `tick()` in the store advances prices. Replace it with connector subscriptions (for example the Hyperliquid WebSocket) that write marks and funding into the store.

`simulateAction()` in `lib/execution.ts` is where a connector would build and submit a real order after approval.

## Design system

Bold and light: uppercase display type, full-bleed teal statements, near-black rules and sections. Defined once in `app/globals.css` (Tailwind v4 `@theme`).

| Role | Value |
| --- | --- |
| Teal | `#0D9488` (blocks, large type, fills). A deeper step of the same teal, `#0B7A70`, is used only for small teal text on white so it meets WCAG AA. |
| White / off-white | `#FFFFFF` / `#F7F7F7` |
| Near-black | `#0A0A0A` (text, rules, black sections, primary dark buttons) |
| Muted | `#525252` |

There are no extra hues. Risk status is carried by shape and weight instead of red, amber and green: within a limit is a teal dot, approaching is a hollow ring with a dashed underline on the value, and breached is a solid black square with the value shown as an inverted black chip. Gains are teal, losses are near-black with a true minus sign.

Display headlines use the `display` utility (uppercase, 600 weight, −0.045em tracking, 0.9 line height). Numbers use tabular figures throughout.

### The app: dark terminal

The public site is light. Everything under `/app` is a dark trading terminal. It's the same components and utilities with different values: `app/app/layout.tsx` wraps the desk in `data-theme="terminal"`, and `TerminalTheme` sets the same attribute on `<html>` while the desk is mounted, so the page ground, scrollbars, native controls and everything portalled to `<body>` (dialogs, toasts, the wallet modal) go dark too. Leaving the app removes it. The overrides are one block in `app/globals.css`:

| Role | Terminal value |
| --- | --- |
| Background | `#0A0A0A` |
| Panels / raised | `#141414` / `#1A1A1A` |
| Borders | `#2A2A2A` (strong `#3A3A3A`) |
| Text / muted / faint | `#F5F5F5` / `#A3A3A3` / `#808080` |
| Teal | `#0D9488` for fills; `#2DD4BF` for small teal text and gains, so they read at AA on `#141414` |
| Text on teal | `#0A0A0A` |

Status keeps the same shape language as the site, inverted: breached is a solid light square with the value as a light chip, losses are light with a true minus sign. Panels are split into cells by 1px `#2A2A2A` gaps rather than spacing, which gives the dense, segmented look of a trading desk. Chain colours are CSS variables (`--color-chain-*`) so the chain dots step correctly on either ground.

### Social

The official X account, [@atriumdesk](https://x.com/atriumdesk), is linked from the site header (beside Access app), the footer and the app sidebar. The handle and URL live in `lib/brand.ts` (`X_HANDLE`, `X_URL`); the link component and the X mark (from Simple Icons, CC0) are in `components/ui/XLink.tsx`.

### Logo

`public/brand/atrium-logo-original.jpg` is the supplied logo. `lib/brand.ts` holds the mark traced directly from that file with the same geometry, so it renders sharp at any size and can be teal on white, white on teal, or teal on black. `public/brand/atrium-mark.png` is the original mark with its dark background removed. `components/ui/Logo.tsx` renders the mark and the ATRIUM wordmark; `app/icon.svg` is the favicon.

### Motion

Framer Motion throughout. The language is weighted, never bouncy, and animates only `transform` and `opacity`. Every token lives in `lib/motion.ts`:

| Token | Use |
|---|---|
| `ease` `[0.22, 1, 0.36, 1]` | UI, page transitions, list items |
| `easeReveal` `[0.18, 1, 0.3, 1.08]` | Headline masks. Settles about 2% past its mark, so lines land with weight |
| `springHover` `{ stiffness: 400, damping: 25 }` | Hover and press on every interactive element |
| `springLayout` `{ stiffness: 380, damping: 38 }` | Shared-layout moves and list reflow (overdamped) |
| `springNumber` `{ stiffness: 90, damping: 22 }` | Live figures (overdamped, so a number never overshoots its true value) |
| `VIEWPORT` `{ once: true, margin: '-100px' }` | Every section reveal |
| `fadeUp`, `scaleIn`, `slideIn`, `maskLine`, `staggerContainer(step, delay)`, `pageTransition`, `alertItem`, `expand` | Shared variants |

Where each technique is used:

- **Masked headlines.** `MaskLines` splits a headline into lines or words, each rising out of an `overflow: hidden` mask with a stagger. Used for the home hero (by word), section headings, the architecture hero and the connect screen.
- **Entrances per section type.** `Reveal` and `Stagger` / `StaggerItem` trigger once at `VIEWPORT`. Copy uses `fadeUp`, figures and media `scaleIn` (stat counters, the compare slider, diagrams, the code block), and rows that read across use `slideIn` (capabilities, rules).
- **Scroll-linked motion.** In the home hero, the headline drifts up and the logo mark sinks as you scroll (`useScroll` + `useTransform`). A reading-progress rule grows under the site header (`useScroll` + `useSpring`). On the architecture page, a rail fills as the six execution steps pass through the viewport.
- **Shared layout.** `layoutId` drives the active nav item, the segmented-control pill, the teal marker on the selected position row (it travels between rows) and the suggestion cards. `layout="position"` on list rows, FAQ items, the alert card footer and the desk's `<main>` (inside a `LayoutGroup` with the lock banner) turns every reflow into a transform glide. The chain-exposure bar uses `layout` so segment resizes animate by transform.
- **Gestures.** `Button` is a `motion.button` with spring hover and press. `Magnetic` pulls the main CTAs toward the cursor (mouse only) with an overdamped spring. Approve morphs from label to spinner to a check that springs in, via `AnimatePresence mode="wait"`; the kill switch control swaps state the same way.
- **Live figures.** `AnimatedNumber` springs to each value with `useSpring` and writes the text straight to the DOM, so ticking numbers cost no React renders. A tint fades behind the figure on each change: teal for a change for the better, ink for the worse (`polarity` sets which direction is good, so leverage and the risk score flash ink when they rise).
- **Page transitions.** `RouteTransition` wraps routes in `AnimatePresence mode="wait"`: the old page fades and settles to 98% scale (0.4s), then the new one rises in (0.55s). A frozen router context keeps the outgoing page intact while it exits. The root layout transitions between site and desk; the site layout and the desk shell transition between their own pages, so the header and sidebar stay put.
- **Suggestion list.** Cards stagger in at 0.08s, leave with a fade and a 24px slide to the right, and are popped out of the flow immediately (`mode="popLayout"`) so the cards below glide up while the card fades.
- **Expanding detail.** Accordions, row detail and reasoning fade and rise in; neighbours move by layout animation rather than animating height.

`prefers-reduced-motion` is respected: Framer Motion skips transforms, the hero parallax is turned off, magnetic pull is disabled and continuous loops stop.

## Notes

- Approvals execute against the mock book. `simulateAction()` in `lib/execution.ts` is the single place to send real orders once a venue connector is wired.
- The mock layer seeds a realistic book, rule set and audit history on each connection.
