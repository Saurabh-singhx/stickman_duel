# Stickman Duel

A minimal, cinematic 2D stick-figure sword-duel fighting game built with **TypeScript**, **PixiJS v8**, **Web Audio API** (100% procedural — zero image or audio files), and a **pure deterministic 60 Hz fixed-point simulation core**.

**Play Live:** [stickmanduel.browsergame.fun](https://stickmanduel.browsergame.fun) · **Portal:** [browsergame.fun/games/stickman-duel](https://browsergame.fun/games/stickman-duel/)

---

## Key Features

- **Pure Deterministic 60 Hz Combat Core (`src/sim/`):** All combat logic runs in integer fixed-point math (`FP_SCALE = 1000`) with zero DOM, `Math.random`, PixiJS, or WebRTC dependencies (strictly enforced by ESLint).
- **Frame-Disciplined Sword Combat:** 3-hit light slash chains with cancel windows, heavy slashes with wall-bounce, unblockable red-flash attacks, guard meter & guard break stun, timed parries with slow-motion counter windows, invulnerable dodge rolls, grabs, meter specials, and 10 cinematic finishers.
- **8 Game Modes:**
  - **Local 2-Player Duel** (shared keyboard or dual gamepads)
  - **Vs Bot AI** (4 personalities: Aggressive, Defensive, CounterPuncher, Boss × 4 difficulty tiers)
  - **6-Stage Boss Rush** gauntlet
  - **Endless Waves** survival
  - **Training Dojo** (hitbox/hurtbox overlays, single-frame step, P2 dummy record & playback)
  - **Online 1v1 Multiplayer** (WebRTC via PeerJS with 6-character room codes & adaptive input-delay lockstep)
  - **Ghost Duel & Replay Store** (50 save slots + shareable base64 replay codes)
  - **UTC Daily Challenge** (seeded daily combat trial)
- **Procedural Visuals & Audio:** 2-bone IK skeletal stick rigs, Verlet spring-chain capes, pooled blade arcs and sparks, 4 parallax stages (including destructible stone coffin-slab hazards in Ruined Hall), and adaptive generative Web Audio music and SFX.
- **Community Integration:** Syncs player profiles, leaderboards, and threaded comments with `api.browsergame.fun`.

---

## Quick Start

### Prerequisites

- **Node.js** `20+`
- **npm**

### Install & Run

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Vite development server on port `5173` |
| `npm run build` | Type-check (`tsc --noEmit`) and build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint (including strict `src/sim` purity checks) |
| `npm run typecheck` | Run TypeScript with `strict` and `noUncheckedIndexedAccess` |
| `npm test` | Run Vitest unit suite (12 files, 58 tests: determinism, combat, bots, replay, netcode) |
| `npm run test:e2e` | Run Playwright headless E2E tests and visual screenshot checks |
| `npm run capture:visuals` | Capture visual verification screenshots (`scripts/capture-visuals.mjs`) |
| `npm run deploy` | Build production bundle and deploy via Wrangler (`wrangler.jsonc`) |

### Environment Variables

Copy `.env.example` to `.env` if needed:

| Variable | Default | Description |
| :--- | :--- | :--- |
| `VITE_POSTHOG_KEY` | *(unset)* | Optional PostHog analytics key (analytics is a no-op if unset) |
| `VITE_POSTHOG_HOST` | `https://us.i.posthog.com` | PostHog ingestion host |
| `VITE_API_URL` | `https://api.browsergame.fun` | Leaderboard & community API base URL |

---

## Controls

| Action | Player 1 (Keyboard / Mouse) | Player 2 (Keyboard) | Gamepad |
| :--- | :--- | :--- | :--- |
| **Move Left / Right** | `A` / `D` | `←` / `→` | Left Stick / D-Pad |
| **Jump / Crouch** | `Space` / `C` | `↑` / `↓` | `A` (Cross) / Down |
| **Light Slash (3-hit chain)** | `Left Click` or `J` | `Numpad 1` | `X` (Square) |
| **Heavy Slash** | `Right Click` or `K` | `Numpad 2` | `Y` (Triangle) |
| **Unblockable Red-Flash** | `C + Right Click` or `C + K` | `↓ + Numpad 2` | Down + Heavy |
| **Block (hold) / Parry (tap)** | `Q` | `Numpad 3` | `LB` / `L1` |
| **Dodge / Perfect Dodge** | `Left Shift` | `Numpad 0` | `B` (Circle) |
| **Grab / Execute** | `U` | `Numpad 4` | `RB` / `R1` |
| **Special Power (100% meter)** | `E` | `Numpad 5` | — |

Mobile browsers also receive a dedicated touch controls overlay.

### Debug & Training Dojo Shortcuts

- `Esc` — Pause menu
- `F1` — Toggle Debug Overlay (hitboxes, hurtboxes, pushboxes, frame data, checksum, sim-ms)
- `F2` — Toggle Frame-Step Pause Mode
- `F3` or `.` — Advance exactly 1 simulation frame while paused
- `F4` / `F5` — Record / Play Back P2 dummy inputs in Training Dojo

---

## Project Architecture

```text
src/
├── main.ts        # Entry point and game loop orchestration
├── sim/           # Pure deterministic 60 Hz engine (fixed-point math, physics, combat, hazards, checksums)
├── data/          # Typed definitions for moves, characters, enemies/waves/bosses, stages, finishers
├── input/         # Bitfield encoding, rebindable keyboard, Gamepad poller, touch overlay, ring buffer
├── ai/            # Reaction-delayed BotBrain with 4 profiles & 4 difficulty tiers
├── render/        # PixiJS v8 procedural renderer, 2-bone IK rigs, Verlet capes, pooled FX, HUD
├── audio/         # Procedural Web Audio mixer, event-driven SFX, adaptive generative stage music
├── modes/         # Local2P, VsBot, BossRush, Waves, GhostDuel, Online
├── net/           # Transport abstraction, PeerJS WebRTC transport, binary protocol, input-delay lockstep
├── replay/        # RLE ReplayRecorder, base64 share codes, ReplayPlayer, 50-slot GhostStore
├── systems/       # SaveSystem, Settings, Progress (UTC Daily), Stats, Analytics, BackendSync, bgClient
├── ui/            # Menus, HUD overlays, community modals
└── debug/         # Frame-stepping & combat inspection tools
```

### Further Documentation

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Module map and data-flow diagram
- [`docs/COMBAT_SPEC.md`](docs/COMBAT_SPEC.md) — Complete 60 fps frame data and priority rules
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — Engineering and art direction decisions
- [`docs/NETCODE.md`](docs/NETCODE.md) — Determinism, input-delay protocol, and rollback plan
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Next milestones and post-v1 features

---

## Extending Content (Data-Driven)

All moves, characters, enemies, stages, and finishers live in `src/data/` — no changes to `src/sim/` are required.

### 1. Add a New Move (`src/data/moves.ts`)

Add the move ID to `MoveId` and define its frame data in `MOVES`:

```ts
export type MoveId = 'light1' | 'light2' | 'light3' | 'heavy' | 'unblockable' | 'grab' | 'counter' | 'pommel_strike';

pommel_strike: {
  id: 'pommel_strike',
  name: 'Pommel Strike',
  startup: 6,
  active: 3,
  recovery: 11,
  damage: 10,
  guardDamage: 24,
  hitstop: 6,
  hitstun: 16,
  blockstun: 12,
  pushback: 6_500,
  lunge: 4_000,
  rangeX: 78_000,
  offsetY: -64_000,
  halfHeight: 32_000,
  unblockable: false,
  isGrab: false,
  isCounter: false,
  canCancelInto: ['heavy'],
  cancelWindowStart: 7,
},
```

### 2. Add a New Character / Enemy (`src/data/characters.ts` & `src/data/enemies.ts`)

Add a character specification to `CHARACTERS` in `src/data/characters.ts`, then reference it in `BOSS_RUSH_ENCOUNTERS` or `getWaveConfig()` inside `src/data/enemies.ts`.

### 3. Add a New Stage (`src/data/stages.ts`)

Add the stage ID to `StageId`, define its palette and music scale in `STAGES`, and append it to `STAGE_LIST`.

---

## Online Multiplayer & Deployment Notes

- **Online Rooms (WebRTC / PeerJS):** Static builds support 1v1 online rooms via PeerJS's public signaling service (one host and one guest, 6-character room codes or invite URLs). The host must keep the browser tab open. Because PeerJS signaling and WebRTC ICE do not include a hosted TURN relay by default, restrictive NATs/firewalls may require deploying your own signaling + authenticated TURN service or a Cloudflare Worker + Durable Object relay (never embed long-lived TURN credentials in the static bundle).
- **Testing:** `npm test` covers determinism, 100-match headless bot stress tests, combat priority, replays, room parsing, and mocked signaling; Playwright E2E tests exercise the live browser & WebRTC path.
- **Cloudflare Pages / Wrangler:** Pre-configured in `wrangler.jsonc` (`assets.directory: "./dist"`). Build with `npm run build` or deploy with `npm run deploy`.
