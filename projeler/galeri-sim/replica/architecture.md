# Mimari: Galeri simülatörü (özgün oyun; türün ortak mekaniklerinden esinlenir)

Tek oyunculu, 2D, menü ağırlıklı bir simülasyon. Önce web (PWA, internetsiz çalışır), sonra Capacitor ile Android. MVP'de sunucu yok: tüm veri cihazda.

## Teknoloji yığını

| katman | seçim | neden |
| --- | --- | --- |
| dil | TypeScript | ekonomi formüllerinde tip hatalarını derleme anında yakalar |
| arayüz | Preact (React ile aynı API) | 3 KB; düşük donanımlı Android'de hızlı. React dokümanları aynen geçerli |
| oyun motoru | saf TS modülü (`engine/`), DOM yok | menü oyunu için canvas motoru gereksiz; motor testle doğrulanır |
| durum | Zustand | tek mağaza, 1 KB, Preact ile çalışır |
| stil | düz CSS + CSS değişkenleri (tasarım token'ları) | ek araç yok; token'lar replica-design'dan gelir |
| araç görselleri | prosedürel SVG (gövde × renk × hasar) | telifsiz, hafif, sınırsız çeşit |
| derleme | Vite + vite-plugin-pwa | hızlı; service worker ile internetsiz oyun |
| kayıt | IndexedDB (`idb-keyval`), A/B iki yuva + sağlama | yarım kalan yazımda kayıt bozulmaz |
| mobil | Capacitor (Android) | aynı web kodu; AdMob ve Play Billing eklentileri var |
| reklam | `AdService` arayüzü: Android'de AdMob ödüllü reklam; web'de Google H5 Games Ads (AdSense onayı gerekir) ya da oyun portalı SDK'sı; geliştirmede sahte reklam | sağlayıcı değişse de oyun kodu değişmez |
| izin | Google UMP (AdMob'un rıza formu) | KVKK ve GDPR |
| satın alma | Android'de Play Billing (RevenueCat ya da cordova-plugin-purchase); web VIP sonra | fiyat kararı launch aşamasında |
| bulut (isteğe bağlı, M4) | Supabase: anonim giriş + Postgres | bulut kaydı ve skor tablosu; `schema.sql` |
| test | Vitest (motor + 30 günlük denge simülasyonu), Playwright (uçtan uca) | ekonomi sayılarla doğrulanır |
| barındırma | GitHub Pages + GitHub Actions | ücretsiz; her push'ta tablette oynanabilir önizleme |

Not: Bilgisayarda Node kurulumu gerekmez. Kod bu bulut oturumunda yazılır, sen tablette önizleme linkinden oynarsın.

## Klasör yapısı

```
src/engine/   rng, catalog (uydurma markalar), pricing, haggle, repair, tax, market,
              customers, clock, quests, ads-economy, actions (tek reducer), types
src/services/ save, ads/ (admob | h5 | portal | mock), i18n, audio
src/ui/       components/, screens/ (S03 …), app.tsx
src/i18n/     tr.json, en.json
tests/        motor birim testleri, denge simülasyonu; e2e/ (Playwright)
```

## Kayıt şeması (yerel)

Bölüm sayısı 14 (recon'daki varlıklar). Erişim kuralı yok, tek oyuncu ve tek cihaz.

```ts
type TL = number            // tam sayı TL. Number.isSafeInteger ile korunur (±9e15).
                            // Para üzerinde |0 ya da bit işlemi YASAK (-2.147.000 hatası 32-bit taşmasıydı).
interface SaveFile {
  v: number                 // şema sürümü; migrations[v] ile yükseltilir
  rng: number               // tohumlu RNG durumu (mulberry32): yeniden yüklemede zar değişmez
  player:   { money: TL; rep: number /*0-100*/; xp: number; level: number; day: number; minute: number; city: string }
  cars:     Record<id, Car> // ilan, stok, vitrin, satıldı (satılanlar 30 gün sonra özetlenip silinir)
  listings: { carId; source: 'ilan'|'acikArtirma'|'galeriye'; sellerId; expiresDay }[]
  npcs:     Record<id, Npc> // aktif satıcı ve alıcılar
  deals:    Deal[]          // süren pazarlıklar
  ledger:   Transaction[]   // son 200 kayıt + günlük toplamlar
  tax:      { declared: TL; undeclared: TL; risk: number /*0-1*/; pendingFine: TL; lastAuditDay }
  staff:    { role; level; salary: TL }[]
  upgrades: Record<'park'|'lift'|'boya'|'tabela'|'cayOcagi', number>
  market:   { fx: number; demand: Record<Segment, number>; events: GameEvent[] }
  quests:   { date; daily: Quest[]; weekly: Quest[]; streak: number }
  ads:      { date; counts: Record<Placement, number>; milestones: number[]; spinTokens: number }
  biz:      { type: 'galeri'|'kafe'|'havayolu'; level; perHour: TL }[]
  settings: { lang: 'tr'|'en'; sound; music; lowPower; consent }
  iap:      { vip: boolean }
  meta:     { createdAt; updatedAt; lastSeenAt; tutorialStep }
}
Car = { id, modelId, year, km, realKm, color, fuel, gear, parts: PartState[13],
        mech /*0-100*/, tramer: TL, hidden: Issue[], status, boughtFor: TL, spent: TL, ask: TL, rolledBack: boolean }
```

**Kayıt kuralları:**
- Kayıt, değişiklikten 2 sn sonra (debounce) ve sayfa gizlenince yazılır.
- Yazım sırayla A ve B yuvasına gider, ikisi de FNV sağlama toplamı taşır. Yüklemede sağlaması geçerli olan en yeni yuva seçilir.
- Web'de tarayıcıdan `navigator.storage.persist()` ile kalıcı depolama istenir. Android'de ek bir kopya Filesystem'a yazılır.
- Dışa aktarma: sağlamalı bir JSON dosyası.

## Ekonomi formülleri (ilk değerler; denge testiyle ayarlanır)

**Araç değeri**
```
yaş         = takvim yılı − model yılı   (takvim 1 Mart 2026'da başlar; yeni yılda bütün araçlar yaşlanır)
yaşÇarpanı  = 0.95 ^ yaş   (klasik: en az 0.3)
kmÇarpanı   = clamp(1 − km/700.000, 0.45, 1) · clamp(1 − 0.1·(yıllık km/17.000 − 1), 0.8, 1.05)   (klasikte yıllık bakılmaz)
belge       = otomatik 1.06 · renk (beyaz 1.02 … sarı/turuncu 0.93; sporda parlak renk 1.03) · sahip (1: 1.03, 2: 1, 3: 0.98, 4+: 0.96) · servis 1.03
durum       = 0.5 + 0.5·mech/100 − Σ parça cezası (boyalı 2%, değişen 4%, hasarlı 8%; tavan: 6/15/12%) − min(tramer/taban·0.5, 0.25)
piyasa      = fx · talep[segment] · haber çarpanı   (her gün ±%2 rastgele yürüyüş)
gerçekDeğer = taban · yaşÇarpanı · kmÇarpanı · belge · durum · piyasa
görünenDeğer = gizli kusurlar hariç hesap (ekspertiz bunları ortaya çıkarır)
```
Gizli kusurlar ilan oluşturulurken zarla belirlenir. Ekspertiz yeni zar atmaz, sadece gösterir; böylece kaydı yeniden yüklemek işe yaramaz.

**NPC kişilikleri**

| kişilik | açılış (satıcı) | sınır (satıcı) | sabır | dürüstlük |
| --- | --- | --- | --- | --- |
| acemi | görünen ×0.85–1.00 | ×0.80 | 5 | yüksek |
| pazarlıkçı | ×1.10–1.25 | ×0.92 | 6 | orta |
| dolandırıcı | ×1.05–1.15 | ×0.95 | 4 | düşük: %10–30 değerinde gizli kusur saklar |
| zengin | ×1.00–1.10 | ×0.97 | 3 | yüksek |

Alıcıda aynı tablo ters yönde işler. Alıcının ödeyebileceği en yüksek fiyat şöyle hesaplanır:
`gerçekDeğer · (0.95 + itibar/1000) · (1 + danışmanSeviyesi·0.02)`

**Pazarlık**
```
n. turda karşı teklif = S + (A − S) · (1 − n/sabır)^1.5      (A açılış, S sınır)
teklif ≥ karşı teklif → anlaşma
teklif < S·0.8 (hakaret) → ruh hali −25; normal tur → −5; ruh hali 0 → masadan kalkar
çay ikramı: bir kez +15 ruh hali (çay ocağı yükseltmesi gerekir)
```

**Müşteri akışı (saat başına Poisson):**
`λ = 0.6 · (1 + itibar/100) · (1 + 0.1·tabela) · min(vitrindeki araç, 6)/3 · ort(fiyatÇekiciliği² · ilgi) · mevsim · haber`

`ilgi = model.popülerlik · renk çekiciliği · (otomatik 1.1) · (10 günden uzun vitrinde 0.85) / 1.1`. Fiyatı düşürülen ilan tazelenir. Mevsim: Oca 0.85, Şub 0.9, Mar 1.05, Nis–May 1.1, Haz 1.05, Tem 1, Ağu 0.95, Eyl 1.05, Eki 1, Kas–Ara 0.95.

**Galeri giderleri:** alışta noter 3.500 TL (satışta alıcı öder). Hafta sonunda kira `12.000 + 4.000·(park − 3) + 5.000·(lift − 1)` ve elektrik-su `2.500 + 1.000·lift + 800·tabela`.
Sıradaki müşterinin ne zaman geleceği ekranda gösterilir. Müşteri hiçbir zaman parayla satılmaz.

**Saat:** 1 oyun saati 30 sn sürer (09:00–19:00 arası 5 dk). 19:00'da galeri kapanır ama oyuncu garajda ve evrakta çalışmaya devam eder. Gün ancak oyuncu "Günü bitir"e basınca biter. Böylece "çok çabuk akşam oluyor" şikayeti çözülür. Zaman, sayaç tikleriyle değil zaman damgasıyla hesaplanır; arka plandaki sekmede kayma olmaz.

**Ekspertiz:** beyan değerinin %0,3'ü (1.500–8.000 TL). **Tamir:** ücretler aşınmış tabandan (taban · yaş · km): hasarlı parça boya (→ boyalı, %2) ya da orijinal parça (→ orijinal, %6), mekanik `(95 − mech)·aşınmışTaban·0.002` ile %95'e. Süre 30 sn ile 3 dk arası (lift sayısı kadar paralel). Reklam süreyi yalnızca kısaltır; reklamsız da adil.

**Vergi**
```
faturalı satış : kâr vergisi = max(0, satış − alış − masraf) · %20; hafta sonunda ödenir
faturasız satış: vergi yok; risk += 0.06 + fiyat/25.000.000 (her satış noterden geçer, iz bırakır); muhasebeci bu artışı %25/%50/%75 azaltır
haftalık denetim: olasılık = risk (en fazla 0.6); yalnızca o haftanın faturasız kayıtlarına bakar. Yakalanırsa:
                  ceza = kaçan vergi × 3 (vergi ziyaı + kaçakçılık), itibar −10, risk sıfırlanır
temiz hafta     : risk × 0.5, kayıt sıfırlanır
```
Hedef: Ara sıra faturasız satmak kârlı, sürekli yapmak zararlı olsun. Bunu denge testi doğrular.

**Kilometre düşürme**
```
maliyet = 1.500 TL · (1 + seviye)
kazanç  = değer(yeni km) − değer(gerçek km)
satıştan 1–7 gün sonra şikayet olasılığı = 0.15 + (düşürülen km/100.000)·0.25,
                 alıcı acemiyse ×0.5, pazarlıkçıysa ×1.5
şikayet: fark × 1.5 iade + itibar −15; %10 ihtimalle dava (ek ceza)
```

**İlerleme:** Her satış `kâr/1.000 + 10` XP verir. Açılan özellikler: S3 açık artırma, S5 personel, S8 kredi, S10 ikinci lift, S15 kafe, S25 havayolu. Seviye sınırı yok; S30'dan sonra koleksiyon garajı açılır.

**Çevrimdışı kazanç:** `min(uzakta geçen saat, 8) · saatlik pasif gelir`. Pasif gelir holding işletmelerinden ve koleksiyondan gelir. Saat geri alınırsa (negatif fark) kazanç yok sayılır.

## Ödüllü reklam planı

Kurallar:
- Reklam her zaman isteğe bağlı. Zorunlu reklam ve temel eylemlere bağlı reklam yok.
- Ödül reklamdan önce yazılır ve yalnızca ağın "ödül kazanıldı" çağrısında verilir (her reklamın kimliği bir kez işlenir).
- Reklam yüklenemezse buton "şu an reklam yok" der; oyun hiç beklemez.
- İnternet yoksa reklam butonları gizlenir.
- Süre hedefi ≤30 sn. Kesin süreyi reklam ağı belirler.

| # | yerleşim | ekran | ödül | günlük limit |
| --- | --- | --- | --- | --- |
| 1 | Satış kârına +%20 | S11 | kârın %20'si (en fazla 12.000 TL × seviye); 2x, +%50, +%30 denge testinde fazla geldi | 3 |
| 2 | Ücretsiz ekspertiz | S06 | gizli kusurları göster | 3 |
| 3 | Tamiri bitir | S09 | anında bitir | 3 |
| 4 | 2x çevrimdışı kazanç | S20 | ×2 | 1 |
| 5 | İlanları yenile | S04 | yeni ilan seti | 2 |
| 6 | Müşteri çağır | S03 | bir alıcı hemen gelir (zengin alıcı, denge testinde fazla geldi) | 2 |
| 7 | Avukat | S13 | ceza −%50 | 1 |
| 8 | Şans çarkı | S17 | çevirme hakkı (biriktirilir, en fazla 30) | 2 (+1 ücretsiz) |
| 9 | Nadir araç ilanı | S17 | koleksiyonluk araç ilana düşer (yine satın alınır) | 1 |
| 10 | Gün sonu bonusu | S19 | günün net kârının (kâr − noter/ekspertiz/tamir) %15'i, en fazla 25.000 TL × seviye | 1 |
| 11 | Pazarlığı kurtar | S07 | masadan kalkan müşteri geri döner, ruh hali +30 | 2 |
| 12 | Piyasa kulisi | S16 | yarın hangi segmentin yükseleceği | 1 |

M2b'de 1, 2, 3, 5, 6, 7, 10 çalışıyor (günde 15 hak); 4, 8, 9, 11, 12 M3'te. **Günlük reklam sandığı:** 3, 6 ve 10 reklamda bronz, gümüş ve altın sandık açılır: 4.000 / 8.000 / 16.000 TL (seviye başına +%25), 5 / 10 / 20 XP, altında itibar +1. Bu sandık, gönüllü 10 reklam hedefinin asıl kaldıracıdır.

**Denge hedefi:** Her gün bütün reklamları izleyen oyuncu 30 günde reklamsız oyuncudan %25–100 fazla kazansın, yani en fazla 2 kat hızlı ilerlesin (bileşik etki dahil). Reklamsız oynayan da ilerleyebilmeli. 30 günlük simülasyon testi ölçer; M2b: +%67, M3a-1 (giderler eklendi): +%89.

**VIP:** Her yerleşimin ödülü reklamsız verilir, limitler aynı kalır. Hiçbir koşulda reklam çıkmaz.

## API

MVP'de sunucu yok. Oyunun "API"si, motorun saf eylemleridir (`(durum, eylem) → durum`).

| eylem | ne yapar | girdi | akış |
| --- | --- | --- | --- |
| `market/refresh` | yeni ilanlar (gün başı ya da reklam) | — | F02 |
| `car/inspect` | ekspertiz (ücretli; reklamla tam) | carId, full? | F02 |
| `deal/start` · `deal/offer` · `deal/tea` · `deal/revive` | pazarlık | dealId, tutar | F01–F03 |
| `car/buy` | anlaşmayı kapat, parayı düş | dealId | F02 |
| `auction/bid` | açık artırma teklifi | carId, tutar | F04 |
| `repair/start` · `repair/finish` | tamir, boya, temizlik | carId, işler | F02 |
| `car/rollback` | km düşürme | carId, km | F06 |
| `car/setPrice` · `car/list` | vitrine koy | carId, fiyat | F02 |
| `customer/spawn` | müşteri gelir (saat ya da reklam) | — | F02 |
| `sale/close` | evrak: faturalı ya da faturasız, takas, kapora | dealId, seçenekler | F02 F03 F05 |
| `day/end` | maaş, vergi, denetim zarı, olaylar, rapor | — | F02 F05 |
| `audit/resolve` | ceza öde ya da avukat | lawyer? | F05 |
| `upgrade/buy` · `staff/hire` · `staff/fire` | galeriyi büyüt | id | F09 |
| `loan/take` · `loan/repay` | kredi | tutar | — |
| `quest/claim` · `streak/claim` · `spin/use` | görev, seri, çark | id | F08 |
| `ad/reward` | yerleşim ödülü (kimlik bir kez) | placement, adId | F07 |
| `offline/collect` | çevrimdışı kazanç | x2? | F08 |
| `biz/open` · `biz/upgrade` | holding | type | F10 |
| `save/export` · `save/import` | yedek | dosya | F11 |

Toplam 33 eylem. Bulut (M4, Supabase): `upsert save`, `get save`, `submit score`, `delete my data`. Bunlar RLS ile yalnızca sahibine açık; şema `schema.sql` dosyasında.

Webhook ve zamanlanmış iş yok; her şey cihazda. Satın alma doğrulamasını RevenueCat üstlenir.

## Dikkat edilecek yerler

- **Zaman:** Arka plandaki sekmede zamanlayıcılar yavaşlar, bu yüzden her şey zaman damgasıyla hesaplanır. Çevrimdışı kazanç 8 saatle sınırlı; saat geri alınırsa yok sayılır.
- **Kayıt bütünlüğü:** A/B yuva ve sağlama toplamı; sürüm geçişleri test edilir; Android'de depolama silinmesine karşı yedek kopya.
- **Sayı güvenliği:** Para tam sayı; her değişimde `isSafeInteger` kontrolü; biçimlendirme `Intl.NumberFormat('tr-TR')`.
- **Yeniden yükleme hilesi:** Zarlar tohumlu RNG ile kayıtta tutulur.
- **Reklam:** Reklam bulunamazsa ya da yüklenemezse oyun bekletilmez; aynı ödül iki kez verilmez; web reklamı AdSense onayına bağlıdır.
- **Hedef kitle:** Oyun 13 yaş altını hedeflemez (Play "Families" kurallarına girmez). Vergi kaçırma ve km düşürme kurgusal ve cezalı; yaş derecelendirme anketi dürüstçe doldurulur.
- **Performans:** Oyun döngüsü canvas değil, DOM ve CSS animasyonu; sekme gizlenince durur; düşük güç modunda 30 fps animasyon.
- **İnternetsiz çalışma:** Service worker önbelleği; yeni sürüm gelince "güncelle" bildirimi.
- **KVKK ve GDPR:** MVP'de veri yalnızca cihazda. Bulut kaydında "verimi sil" eylemi olacak.

## Yapım sırası

| aşama | içerik | ekranlar |
| --- | --- | --- |
| M0 kurulum | Vite + TS + Preact, PWA, GitHub Actions → Pages önizleme, sahte reklam | — |
| M1 dikey dilim (çirkin) | 8 araç modeli; fiyat, pazarlık, al, vitrine koy, müşteri, sat, saat, A/B kayıt, "2x kâr" sahte reklamı | S03 S04 S05 S07 S10 |
| M2 must | ekspertiz ve gizli kusur, tamir, satış evrakı ve vergi, denetim, finans, geliştirmeler, gün sonu, görevler ve reklam merkezi, eğitim, ayarlar (dil, dışa aktarma), itibar | S02 S06 S09 S11 S12 S13 S14 S17 S18 S19 S22 |
| M3 should | açık artırma, tüm kişilikler, takas, haber olayları, kredi, personel, km düşürme, çevrimdışı kazanç, haftalık görev, çark, ses, düşük güç; Android (Capacitor) + AdMob + UMP | S08 S15 S16 S20 |
| M4 could | holding (kafe, havayolu), koleksiyon garajı, şehirler, senet, noter, VIP + Play Billing, bulut kaydı + skor tablosu | S21 S23 |

`fixes.md`'deki 8 düzeltme M1–M3'e dağıtıldı: reklam kuralları M1–M2, kayıt ve sayı güvenliği M1, Türkçe M2, oyun sonu M3–M4, araç çeşitliliği M1–M3, adil süreler M2, müşteri göstergesi M1, düşük güç M3.
