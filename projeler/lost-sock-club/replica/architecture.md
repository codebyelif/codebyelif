# Architecture: Lost Sock Club (genre pattern of top sort/match puzzles)

Scope: the **must** rows of `features.csv` only.

## Stack

| layer | choice | why |
| --- | --- | --- |
| game (web + Android) | Existing single-file `demo.html` (vanilla JS, SVG + WebP) | Already works; no framework, small APK |
| Android shell | Capacitor 9 + GitHub Actions APK | Already builds in CI; no PC needed |
| ads | `@capacitor-community/admob` 9 + UMP consent | Already wired; web keeps the simulated ad |
| payments | Google Play Billing via `@revenuecat/purchases-capacitor` 15 (peer `@capacitor/core >=8`) | Play requires its own billing for digital goods (Stripe isn't allowed). RevenueCat verifies receipts on its servers, so we don't need our own backend |
| web payments | None. Web is the free demo: the shop shows "Get it on Google Play" | Avoids a second payment system |
| database | None. One versioned JSON save on the device (`localStorage` key `lsc2`) | No accounts in the must scope |
| auth / email / jobs | None | Not needed until cloud save or events |
| hosting | Artifact (web demo) + Google Play | Already in place |

Fallback if RevenueCat is ruled out: `cordova-plugin-purchase` 13.20 (free). It needs our own receipt check later.

## Schema

There is no SQL: the data lives on the device, and the purchase record lives in Play and RevenueCat. Save shape `lsc2` (extends today's `lsc1`; old saves migrate on load):

```js
{ v:2, lvl, coins, album:[], boost:{mag,shake,dry}, lang, box,          // existing
  lives:5, livesAt:0,           // ms timestamp of the next refill; 0 = full
  noAds:false,                  // mirrors the RevenueCat entitlement "no_ads"
  granted:[],                   // last 50 transaction ids, so coins are never granted twice
  tut:{drag:0,flip:0,knot:0},   // tutorial steps already seen
  consent:'' }                  // '', 'ok', 'np' (non-personalized)
```

Store products (created in Play Console, prices set there per country):

| id | type | grants | suggested US price |
| --- | --- | --- | --- |
| `coins_s` | consumable | 500 coins | $1.99 |
| `coins_m` | consumable | 1,300 coins | $4.99 |
| `coins_l` | consumable | 3,000 coins + 3 of each booster | $9.99 |
| `no_ads` | non-consumable → entitlement `no_ads` | interstitials off | $3.99 |

Economy, a first guess to tune in testing: about 20–40 coins per level today.

| item | cost |
| --- | --- |
| Revive (+1 peg) | 120 coins or 1 rewarded ad |
| Refill all lives | 150 coins |
| +1 life | 1 rewarded ad |
| Life refill | 1 per 30 min, max 5 |
| Lose a level | −1 life; winning costs none |

## API (client calls only; no routes of our own)

| call | does | when | flow |
| --- | --- | --- | --- |
| `Purchases.configure({apiKey})` | start billing | app start (native) | F04 |
| `Purchases.getOfferings()` | localized prices | open shop | F04 |
| `Purchases.purchaseStoreProduct()` | buy | tap price | F04 |
| `Purchases.restorePurchases()` | restore `no_ads` | Restore button | F04 |
| `Purchases.getCustomerInfo()` | read entitlement | app start | F06 |
| `AdMob.showRewardVideoAd()` | reward | revive, +1 life, 2x | F02, F03 |
| `AdMob.showInterstitial()` | interstitial | after a win, rules below | F06 |
| UMP `requestConsentInfo` / `showConsentForm` | GDPR | first start, before any ad | F01 |

Webhooks: none for now; RevenueCat → our server comes with cloud save. Jobs: none; lives refill from timestamps when the app opens.

## The parts that bite

- **Time / lives:** compute refills from `livesAt` on open and every second on the home screen, never with long timers. If the clock goes backwards, clamp to now (cheating is accepted).
- **Idempotency:** grant coins once per transaction id (`granted`). Grant only when the purchase completes, never while it's "pending".
- **Prices:** always show the store's localized price string (€, £, $). Never hard-code prices.
- **Remove Ads value:** today there are no forced ads, so `no_ads` would sell nothing. Plan:
  - Add a calm interstitial: only after a win, from level 10, at most 1 per 3 levels, 3+ minutes apart.
  - Never right after a purchase or in the first session.
  - Rewarded ads stay optional for everyone.
- **Consent:** UMP before the first ad request. DE/FR/UK need it, and "non-personalized" must still work.
- **Kids policy:** set the Play target audience to 13+, since ads plus a cozy look can trigger Families policy review.
- **Loot boxes:** never sell random boxes. The daily box stays free (BE/NL rules, and our TR note).
- **Offline:** the game is fully playable offline. The shop and ads show a friendly "no connection" state.
- **GDPR deletion:** there are no accounts. The privacy policy lists AdMob and RevenueCat (anonymous user id); "Reset progress" in settings clears the save.

## Build order (small stages, approval before each)

1. **Vertical slice (web):** save v2 + home S02 + lives S09 + lose → −1 life → home. No new assets.
2. **Fail offer:** S05 revive with coins or ad, then S06 lose confirm.
3. **Shop UI:** S08 with a simulated store on web; Remove Ads switches interstitials off; Restore button.
4. **Native billing** (`/replica-backend`): RevenueCat plugin, Play Console products, license testers, CI build.
5. **Consent + tutorial:** UMP order check, S15 hand pointer for drag, flip and knot.
6. **Interstitial rule** + `/replica-test`.

Should/could rows and fixes from `/replica-entrepreneur` come after `/replica-diff`.
