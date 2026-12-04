# Recon map: hybrid-casual sort/match puzzle genre (web + Android)

Scope: the shared screens, loop and IAP + rewarded-ad economy of top-grossing sort/match puzzles in the US, Germany, France and the UK. No single game is copied; the target is the **genre pattern**, applied to Lost Sock Club.
For: Lost Sock Club (`../demo.html`), our own game, released by codebyelif.
Date: 2026-12-04

## Sources

| # | source | URL | notes |
| --- | --- | --- | --- |
| 1 | User's market statistics | (pasted in chat) | Reference markets US/DE/FR/UK; most downloads worldwide |
| 2 | Genre store listing (tray-match leader) | https://apps.apple.com/us/app/match-factory/id6449094229 | 5 lives, timed refill, coin packs, boosters, team life requests |
| 3 | H1 2026 genre revenue | https://www.pocketgamer.biz/h1-2026-genre-analysis-strategy-stumbles-rpgs-fall-and-puzzle-revenue-ramps-up/ | Puzzle ~$4.9B in H1 2026, US 48% of it; DE +7%, UK +10%, FR +8% IAP growth |
| 4 | Casual report H1 2026 | https://appmagic.rocks/research/casual-report-H12026?hl=en | Top grossing is match-3 + merge with a meta loop |
| 5 | Fail offers | https://appmagic.rocks/blog/fail-offers | Revive on fail is the main IAP and ad moment; beginner bundle is a top earner |
| 6 | Hybrid puzzle analysis | https://www.deconstructoroffun.com/blog/2025/2/3/hybridcasual-puzzles-expanding-the-puzzle-market | Two camps: LTOs + season pass, or rewarded ads + Remove Ads |
| 7 | Hybrid monetization | https://unity.com/blog/iap-to-hybrid-monetization | Rewarded ads before interstitials; no pay-to-win |
| 8 | Lost Sock Club research | `../tasarim.md` | Market adaptation table, ad placements (not repeated here) |

No screenshots were saved; the reference is a pattern, not one app.

## Core loop

Play a short level, then on failure **pay or watch to continue**, then earn coins/stars, then spend them on the meta (decor, album), then come back for lives and daily rewards.

## Screens

Status: ✅ in the demo · 🟡 partial · ⬜ missing

| ID | screen | how to reach | purpose | key components | states | demo |
| --- | --- | --- | --- | --- | --- | --- |
| S01 | Splash + consent | App start | Load, GDPR/UMP consent | Logo, CMP dialog | first run, returning, EU | 🟡 UMP on native only |
| S02 | Home | After splash, after win/lose | Hub: Play button, lives, coins, events, decor | Top bar, Play CTA, side buttons | full lives, 0 lives, event on | ⬜ (straight into the level) |
| S03 | Level start | Play on S02 | Goal + pick boosters | Popup, booster chips | free / locked boosters | ⬜ |
| S04 | Gameplay | S03 | The puzzle | HUD, line of pegs, pile, boosters, basket | playing, stuck, era themes | ✅ |
| S05 | Fail offer | Line full | Revive: coins or rewarded ad | Popup, 2 CTAs, countdown | can afford, can't afford, ad fail | 🟡 ad only |
| S06 | Lose confirm | Decline S05 | Lose a life, retry | Popup | lives left / 0 | ⬜ |
| S07 | Level complete | Pile cleared | Reward, 2x via ad | Coins, stars, CTA | normal, era unlock | ✅ |
| S08 | Shop | Coin button, S05, S09 | IAP: coin packs, bundles, starter pack, Remove Ads | Product cards, price, badge | loading, owned, purchase error, restored | ⬜ |
| S09 | Out of lives | Play with 0 lives | Wait, refill with coins, ad, or purchase | Timer, CTAs | timer running | ⬜ |
| S10 | Daily reward | First open of the day | Retention | 7-day calendar, claim | claimed, missed, streak saved | 🟡 one daily box |
| S11 | Album | Album button | Collection meta | Grid, set progress | empty, partial, complete | 🟡 |
| S12 | Decor room | S02 | Spend stars on the room | Room, task list | task done / locked | ⬜ |
| S13 | Settings | Gear | Sound, language, privacy, restore purchases | Toggles, links | — | 🟡 language only |
| S14 | Limited offer / event | Pops on S02 | Starter pack, weekend event, streak | Popup, timer | active, expired | ⬜ |
| S15 | Tutorial | Levels 1–3 + new twists | Teach drag, flip, knot | Hand pointer, dim | step 1..n | 🟡 hint text |

## Flows

```
F01 First session
    S01 -> S15 -> S04 -> S07 -> S02
    happy path clicks: ~3 + play
    edge: consent declined (non-personalized ads), offline
F02 Fail and continue
    S04 -> S05 -> (ad | coins | S08) -> S04
    happy path clicks: 2
    edge: no ad fill, not enough coins, purchase cancelled
F03 Out of lives
    S02 -> S09 -> (wait | coins | ad | S08) -> S03
    edge: clock changed, life refilled while open
F04 Purchase
    S08 -> store sheet -> grant -> S08 owned
    edge: cancel, pending, refund, restore on a new device
F05 Daily return
    S01 -> S10 -> S02 -> S12 decor task
    edge: missed day, timezone change
F06 Remove Ads
    S08 -> purchase -> interstitials off, rewarded stay optional
```

## Components

| component | variants | states | used on |
| --- | --- | --- | --- |
| Top bar | home, in-level | lives timer, coin count | S02, S04 |
| Popup card | info, offer, reward | open, closing | S03, S05–S10, S14 |
| CTA button | primary, ad (▶ icon), price, ghost | default, pressed, disabled, loading | all |
| Product card | coins, bundle, no-ads, starter | normal, best value, owned | S08, S14 |
| Booster chip | magnet, shake, dry | count, locked, ad-unlock | S03, S04 |
| Lives badge | full, counting down | — | S02, S09 |
| Toast | info, error | — | all |
| Timer | countdown | running, done | S09, S14 |

## Inferred data model (on-device first)

```
Player     level, coins, stars, lives, lives_at, boosters{mag,shake,dry}, no_ads,
           streak, last_daily, album[], decor[], lang, consent
           evidence: S02, S09, S10, source 2 | confidence: high
Purchase   product_id, token, state(pending|granted|refunded), at
           evidence: F04, Play Billing / StoreKit rules | confidence: high
Product    id, type(consumable|non_consumable), grants{coins,boosters,no_ads}, price(store)
           evidence: S08, source 5 | confidence: high
Level      n, designs, twists, slots, visible  (generated, as in the demo)
```

Relationships: Player 1-n Purchase; Product 1-n Purchase.

## Feature matrix

See `features.csv`. Must: 14, should: 9, could: 6, skip: 3.

## Out of scope

- Teams/clans and friend life requests: need a social network and moderation.
- Other games' level layouts, characters, art, names.
- Leaderboards across players: need a server (later, if retention justifies it).

## Size

Screens 15, flows 6, entities 3. Hard parts: store billing on Android (Play Billing via a Capacitor plugin) and iOS later; server-side receipt validation; an economy balance (lives, coin prices) that isn't pay-to-win. Size: **M** (a few weeks), since S04 and the build pipeline already exist.
