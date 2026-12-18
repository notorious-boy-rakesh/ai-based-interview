# Design System — Dual Aesthetic System

The application supports a live **Theme Switcher** (`ThemeContext`) persisted in local storage, toggling `.dark` on `document.documentElement` across all CSS custom properties, Recharts themes, Monaco Editor (`light` / `vs-dark`), and Three.js 3D material compositions.

## 1A. Light Theme (Default): Buttercream × Pistachio × Acid Lime
| Semantic Token | CSS Variable | Hex | Role |
| :--- | :--- | :--- | :--- |
| `carbon` | `--bg-canvas` | `#F8F5E9` | Main canvas background (Buttercream) |
| `charcoal` | `--bg-secondary` | `#E8F0C9` | Secondary background & inset bands (Pistachio) |
| `elevated` | `--bg-elevated` | `#FFFDF5` | Elevated workspaces, modals, popovers |
| `acid` | `--accent-fill` | `#DDF477` | Signature Acid Lime CTA & active pill fill |
| `acidtext` | `--accent-text` | `#385012` | Deep olive ink for accent typography & icons |
| `onaccent` | `--on-accent` | `#1A2014` | Crisp dark ink on Acid Lime / Peach fills |
| `copper` | `--secondary-accent` | `#C46C45` | Warm terracotta eyebrow & highlight typography |
| `chalk` | `--text-primary` | `#1B2117` | Primary Espresso Olive typography |
| `moss` / `softgreen` | `--soft-green` | `#C9E5B6` | Soft Green supporting rings, badges & organic blobs |
| `warmyellow` | `--warm-yellow` | `#F5DDAA` | Warm Yellow organic floating shapes & highlight badges |
| `peach` | `--peach-accent` | `#F5C8AE` | Peach accent droplets & secondary warm highlights |
| `ash` | `--text-muted` | `#4E5846` | Muted Sage secondary & metadata typography |
| `bordergrey` | `--border-line` | `#D0D8B2` | Organic sage hairline borders & dividers |

## 1B. Dark Theme: Carbon × Acid × Copper
| Semantic Token | CSS Variable | Hex | Role |
| :--- | :--- | :--- | :--- |
| `carbon` | `--bg-canvas` | `#151714` | Primary Carbon Black canvas background |
| `charcoal` | `--bg-secondary` | `#202421` | Deep Charcoal inset surfaces |
| `elevated` | `--bg-elevated` | `#292D28` | Elevated Charcoal workspaces, modals, popovers |
| `acid` | `--accent-fill` | `#D5F36A` | Acid Citron primary CTA, key metrics, active indicators |
| `copper` | `--secondary-accent` | `#C77B55` | Burnished Copper secondary highlight, editorial callouts |
| `chalk` | `--text-primary` | `#EAE7DE` | Warm Chalk primary typography |
| `moss` | `--support-moss` | `#52685A` | Muted Moss architectural surfaces & tags |
| `ash` | `--text-muted` | `#A7ADA3` | Soft Ash secondary & metadata typography |
| `bordergrey` | `--border-line` | `#373D36` | Hairline borders and structural dividers |

## 2. Typography
- **Display & Headings:** `Space Grotesk` (tight tracking `-0.03em` on display sizes)
- **Body & Interface:** `DM Sans` (`14px`–`16px` readable body, `1.6` line height)
- **Code & Metrics:** `JetBrains Mono` (`tabular-nums` for timers, scores, and code blocks)

## 3. Motion Architecture (3 Layers)
1. **GSAP + ScrollTrigger:** Hero choreography, staggered editorial reveals, and synchronized motion. Always scoped inside `gsap.context()` with unmount cleanup and `prefers-reduced-motion` guard.
2. **Motion for React (`motion/react`):** Route transitions, modal/drawer springs, tab indicator `layoutId`, toast entries, floating `OrganicAura` backdrops, `TiltSurface` depth, and dashboard micro-interactions.
3. **CSS Transitions:** Theme switches, hairline border highlights, and focus rings (`outline: 2px solid rgb(var(--accent-text))`).

## 4. 3D Asset Strategy
- Built with `three`, `@react-three/fiber`, and `@react-three/drei`.
- **Light Mode Sculpture (`OrganicLightMonument`):** Soft matte Tangerine (`#FFCDAA`) & Vanilla (`#F5E8D5`) spheres, Soft Blue (`#CDE5E9`) torus, Warm Highlight (`#FFE8C9`) geometric capsule, and a floating Ice-Blue (`#DCEFF0`) `RoundedBox` plane.
- **Dark Mode Sculpture (`DarkCarbonMonument`):** Procedural faceted architectural polyhedron core & orbiting brushed copper (`#C77B55`) and emissive acid (`#D5F36A`) rings.
- **Performance & Accessibility:** Lazy-loaded via `React.lazy`, capped device pixel ratio (`dpr={[1, 1.5]}`), WebGL availability detection with theme-aware SVG fallback, and static/reduced motion on `prefers-reduced-motion`.
