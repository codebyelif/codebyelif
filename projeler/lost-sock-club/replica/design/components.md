# Components: Lost Sock Club

Tokens: `tokens.json` / `tokens.css`; `[data-th=0..4]` switches the room mode. Preview: `design.html`. Contrast: 8 pairs × 5 modes, 0 AA failures.
Sources: the user's own mockups and asset sheets (sprites in `assets/`). Text is never baked into images; every label comes from the i18n table.

## Room modes (each gets more marginal than the one before)

| mode | levels (game / demo) | wall · floor | rope · pegs | panel | special |
| --- | --- | --- | --- | --- | --- |
| 0 Cozy | 1–20 / 1–2 | cream, wood | jute, wood | wood frame, cream inside | window, sun |
| 1 Mint | 21–40 / 3–4 | teal, beige | jute, wood | light wood, green ribbon title | towel shelves |
| 2 Bubble | 41–60 / 5–6 | pastel cream | light jute | glossy white, blue rim, round buttons | round bubble window, **wet-sock jar** |
| 3 Neon basement | 61–90 / 7–9 | dark plum, drips | pink/cyan neon, tinted pegs | dark metal, brass rivets, paint drips | neon sign, crystals |
| 4 Cosmic | 91+ / 10+ | night sky | violet/cyan, glowing bronze | dark glass, cyan glow | planet, stars |

## Specs

```
HUD level plate    level n + progress bar; mode-tinted plate (wood / metal / glass)
                   a11y: role=status, "Level 12, 62%" | S02 S04
Currency pill      coin | heart(lives) [+ green plus]; states: normal, timer "2 · 12:30", full
                   tap = opens shop (coins) or lives popup | S02 S04 S08
Peg + rope         7 numbered pegs (number drawn in code); states: empty, target (gold glow),
                   invalid (red glow), filled; rope = 2-tone SVG curve from --r1/--r2 | S04
Sock               sprite; states: idle, dragging (lifted, shadow), matched (gold glow +
                   "Matched!" tag), upside-down (rotated 180°), knotted (2 sprites + knot),
                   wet (blue drip), holey (pet peeks out) | S04
Pile tub           bottom-left; 4–7 visible socks, the rest stacked behind | S04
Wet-sock jar       2 places; wet socks dry there in 3 moves, then can be dragged out (mode ≥2) | S04
Customer basket    bottom-right; ball flies in on POP, label pill | S04
Panel (popup)      title, body, CTA row, red ✕ close (Esc, back button); mode style above
                   a11y: role=dialog, focus on the first CTA, focus returns on close | S03 S05–S10
Button             accent (play/buy), ad (▶ violet), price (gold + coin), disabled; 44px min height
                   states: default, pressed (y+2, smaller shadow), disabled, loading (spinner, label kept)
Product card       icon, amount, sub-line, store price button; badge "Best value"/"Owned" | S08
Side button        square icon tile + label (Album 2/12, Daily streak, Event timer) | S02 S04
Toast              hud pill, 2 s, aria-live=polite | all
Tutorial hand      pointer sprite looping pile → peg, dims the rest; tap anywhere to skip | S15
```

## Motion

Drop: 120 ms ease. Pop: 420 ms bounce, the ball flies along an arc to the basket. A popup scales in from 0.9 (220 ms). Reduced-motion: fades only.

## Backgrounds to generate (the remaining visual gap)

Until these exist, the rooms are drawn from CSS + props (see `design.html`). Prompt = the style bible in `../../gorsel-rehberi.md` + this:

```
Empty laundry room, flat front view, 16:9, no characters, no clothesline, no socks,
no UI, no text. Center and lower-left/right areas calm for game UI.
0 cozy: cream walls, wooden shelves, round window, warm lamp light
1 mint: teal tiled walls, light wood shelves with towels, plants
2 bubble: pastel cream walls, big round window full of soap bubbles
3 neon basement: dark plum brick, neon tubes pink/cyan, paint drips, crystals, graffiti hearts
4 cosmic: night-sky walls with nebula, floating crystals, glowing bronze fixtures
```

Export each as `assets/bg/bg_<mode>_land.webp` (1920×1080) and `_port.webp` (1080×2340).
