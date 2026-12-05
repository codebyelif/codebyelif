# Keşif haritası: Galeri simülatörü (web + Android)

Kapsam: tür düzeyinde keşif. Tek bir oyun kopyalanmıyor; mobil galeri/araba ticareti oyunlarının ortak mekanikleri inceleniyor, özgün bir oyun tasarlanıyor.
Kimin için: Türkiye ağırlıklı mobil oyuncu kitlesi; gelir modeli gönüllü ödüllü reklam.
Tarih: 2026-12-05

## Kaynaklar

| # | kaynak | URL | notlar |
| --- | --- | --- | --- |
| 1 | Car For Sale Simulator 2023 (Steam) | https://store.steampowered.com/app/2248760 | diyalogla pazarlık, ekspertiz raporu, banka + vergi, yönetim tableti, yetenek ağacı |
| 2 | Car For Sale Simulator 2023 (iOS) | https://apps.apple.com/us/app/6478659676 | değerleme, açık artırma |
| 3 | Car Dealer 3D (iOS) | https://apps.apple.com/us/app/car-dealer-3d/id1594890403 | mobil çekirdek döngü; yorumlar: aşırı reklam, donma |
| 4 | Car Dealer 3D (yorum özeti) | https://gamebrain.co/game/car-dealer-3d | şikayet temaları |
| 5 | Car Trader Simulator 2025 (yorum özeti) | https://gamebrain.co/game/car-trader-simulator-2025 | kayıt sonrası kaybolan para |
| 6 | City Car Dealership (yorum özeti) | https://gamebrain.co/game/city-car-dealership-car-games | parayla reklam kaldırıldıktan sonra yine reklam |
| 7 | Car Dealer Idle (web) | https://www.crazygamesonline.com/game/car-dealer-idle | web idle: stand, tamir alanı |
| 8 | Idle Car Show Master (iOS) | https://apps.apple.com/us/app/-/id6572290850 | çevrimdışı kazanç |
| 9 | Idle Car Empire (iOS) | https://apps.apple.com/us/app/-/id1421137495 | rastgele yöneticiler |
| 10 | Car Dealer Tycoon (iOS) | https://apps.apple.com/us/app/id1628299091 | asistan / yönetici personel |
| 11 | Araba Bayiliği İş Oyunu | https://www.tamindir.com/indir/araba-bayiiligi-is-oyunu/ | TR pazarı, al-sat-büyüt |
| 12 | Cat Cafe Manager (yorum özeti) | https://vaporlens.app/app/1354830/cat_cafe_manager | holding kafe modülü için tekrar şikayeti |
| 13 | Airline Manager 4 (Steam) | https://store.steampowered.com/app/1641650/Airline_Manager/ | holding havayolu modülü için |
| 14 | Galeri Simülatörü, ArcGames Interactive (Google Play) | kullanıcının mağaza ekran görüntüleri, 2026-12-05 | **en yakın rakip, aynı ad.** Koyu lacivert ve altın arayüz, render araç görselleri, gerçek modellerin parodisi (Audra, Toyoka, Mazora). 12 sekme: ilanlar, mezat, banka, ekip, yatırımlar, şirket. Reklam artı ücretli hızlandırma. Vergi ve denetim, pazarlık kişilikleri görünmüyor. |

Ekran görüntüsü alınmadı: tek hedef yok; mağaza sayfaları referans için yeterli.

## Çekirdek döngü

İlandan ucuz araç bul → ekspertizle gizli kusuru yakala → pazarlıkla al → tamir et → müşteriyle pazarlıkla kârla sat (faturalı ya da riskli faturasız) → galeriyi büyüt.

## Ekranlar

| ID | ekran | nasıl ulaşılır | amaç | ana bileşenler | durumlar |
| --- | --- | --- | --- | --- | --- |
| S01 | Açılış | uygulama açılışı | yükleme, kayıt kontrolü | logo, ilerleme çubuğu | yükleniyor, kayıt bozuk |
| S02 | Hikayeli eğitim | ilk açılış | dayının galerisini devral, ilk alım-satım | DialogueBubble, vurgulu ok | adım adım, atlanabilir |
| S03 | Galeri (ana ekran) | alt menü | park yerleri, para, itibar, gün/saat | CarSlot, MoneyDisplay, StatBar, BottomNav | boş galeri, dolu, gece |
| S04 | İlan uygulaması | S03 → İlanlar | piyasadaki araçlar | CarCard, Filter, Tabs | boş liste, filtre sonucu yok |
| S05 | Araç detayı | S04 / S10 → araç | özellikler, fiyat, satıcı | CarIllustration, SpecTable, Badge | ilan, stokta, satıldı |
| S06 | Ekspertiz | S05 → Ekspertiz | parça haritası, tramer, km kontrolü | PartDiagram, Badge, RewardAdButton | kısmi (gizli bilgi kilitli), tam |
| S07 | Pazarlık | S05 → Teklif ver / müşteri gelince | teklif ve karşı teklif | OfferSlider, MoodMeter, DialogueBubble | anlaşma, ret, müşteri kızdı ve gitti |
| S08 | Açık artırma | S04 → Açık artırma | süreli teklif yarışı | Timer, BidButton, CarCard | yaklaşıyor, canlı, kazandın, kaybettin |
| S09 | Garaj / tamir | S03 → Garaj | tamir, boya, temizlik, riskli işler | PartDiagram, ProgressTimer, RewardAdButton | boş lift, tamirde, bitti |
| S10 | Stok | S03 → Stok | araçlarım, satış fiyatı, vitrine koy | CarCard, PriceInput | boş, dolu |
| S11 | Satış evrakı | S07 anlaşma → | faturalı/faturasız, kapora, senet, noter | ChoiceCard, Toggle | normal, takaslı, taksitli |
| S12 | Finans | S03 → Finans | gelir/gider, vergi, kredi | MiniChart, TransactionList | ilk gün boş, borçlu |
| S13 | Maliye denetimi | olay (modal) | ceza veya avukat | Modal, RewardAdButton | temiz çıktı, ceza |
| S14 | Geliştirmeler | S03 → Geliştir | park yeri, lift, boya kabini, tabela | UpgradeCard | kilitli, alınabilir, maks |
| S15 | Personel | S03 → Personel | usta, satış danışmanı, muhasebeci, çaycı | StaffCard | boş kadro, işe alındı |
| S16 | Haberler / olaylar | bildirim | kur şoku, ÖTV, kampanya, ünlü müşteri | EventCard | yeni, okunmuş |
| S17 | Görevler + reklam merkezi | S03 → Hediye | günlük görevler, giriş serisi, ödüllü reklamlar | QuestRow, RewardAdButton, Wheel | hepsi alındı, hak kaldı |
| S18 | Ödüllü reklam teklifi | herhangi bir RewardAdButton | ödülü göster, onay iste | Modal | reklam yok/yüklenemedi, ödül verildi |
| S19 | Gün sonu raporu | gün bitince | kâr, satışlar, itibar değişimi | SummaryCard, RewardAdButton | kârlı, zararlı |
| S20 | Tekrar hoş geldin | uygulamaya dönüş | çevrimdışı kazanç | Modal, RewardAdButton (2x) | kazanç var, yok |
| S21 | Holding haritası | seviye ile açılır | kafe, havayolu modülleri | BusinessCard | kilitli, açık |
| S22 | Ayarlar | S03 → çark | ses, dil, kayıt dışa/içe aktar, reklam izni | Toggle, Button | — |
| S23 | Mağaza (VIP) | S22 / S17 | reklamsız paket | ProductCard | satın alındı |

## Akışlar

```
F01 İlk oturum: ilk aracı al ve sat
    S01 -> S02 -> S03 -> S04 -> S05 -> S06 -> S07 -> S10 -> S07 (müşteri) -> S11 -> S19
    doğru yoldaki dokunuş: ~12 (eğitimli)
    edge: oyuncu eğitimi atlar, parası yetmez, müşteri kızıp gider
F02 Araç çevirme (ana döngü)
    S04 -> S05 -> S06 -> S07 (al) -> S09 -> S10 -> S07 (sat) -> S11
    doğru yoldaki dokunuş: ~10
    edge: gizli arıza çıkar, tamir parası yetmez, piyasa düşer
F03 Takaslı satış
    S07 (müşteri takas ister) -> S05 (takas aracı) -> S11
    edge: takas aracı hasarlı çıkar
F04 Açık artırma
    S04 -> S08 -> S10
    edge: son saniyede fiyat artar, parası yetmez
F05 Faturasız satış ve denetim
    S11 (faturasız) -> ... günler sonra -> S13
    edge: muhasebeci varsa risk düşük, avukat (reklam) cezayı düşürür
F06 Kilometre düşürme
    S09 (riskli iş) -> S07 -> S11 -> sonra S16 şikayet olayı
    edge: itibar düşer, para iadesi
F07 Ödüllü reklam izleme
    herhangi RewardAdButton -> S18 -> reklam -> ödül toast
    edge: reklam yüklenemedi, günlük limit doldu, çevrimdışı
F08 Günlük dönüş
    S01 -> S20 -> S17 -> S03
F09 Galeriyi büyütme
    S03 -> S14 / S15
F10 Holding modülü açma
    S03 -> S21
F11 Kayıt yedekleme
    S22 -> dışa aktar / içe aktar
```

## Bileşenler

| bileşen | varyantlar | durumlar | kullanıldığı yer |
| --- | --- | --- | --- |
| Button | birincil, ikincil, tehlike, hayalet | normal, basılı, pasif, yükleniyor | hepsi |
| RewardAdButton | küçük, büyük | hak var, limit doldu, yükleniyor, reklam yok | S06 S09 S13 S17 S19 S20 |
| MoneyDisplay | üst bar, büyük | artış/azalış animasyonu | hepsi |
| StatBar | itibar, ruh hali, risk | düşük, orta, yüksek | S03 S07 S12 |
| CarCard | ilan, stok, açık artırma | normal, seçili, satıldı | S04 S08 S10 |
| CarIllustration | sedan, hatchback, SUV, pikap, spor, klasik × renk | temiz, kirli, hasarlı | S03 S05 S07 |
| PartDiagram | ekspertiz, tamir | orijinal, boyalı, değişen, hasarlı, gizli | S06 S09 |
| OfferSlider | alış, satış | sınır içinde, aşırı teklif | S07 S08 |
| DialogueBubble | NPC, oyuncu | yazıyor, tamam | S02 S07 |
| Modal | bilgi, onay, olay | açık | S13 S18 S20 |
| Toast | başarı, uyarı | — | hepsi |
| BottomNav | 5 sekme | aktif, rozetli | hepsi |
| ProgressTimer | tamir, açık artırma | sayıyor, bitti | S08 S09 |
| Badge | boyalı, değişen, tramer, nadir | — | S05 S06 |
| UpgradeCard / StaffCard / BusinessCard | — | kilitli, alınabilir, maks | S14 S15 S21 |

## Çıkarılan veri modeli

Tek oyunculu; tüm veri cihazda (IndexedDB). Sunucu yalnızca isteğe bağlı bulut kaydı için.

```
Save        version, money, reputation, xp, level, day, clock, city, flags, lastSeenAt, settings
            kanıt: S03, S20; güven: yüksek
CarModel    id, brand (uydurma), name, segment, body, yearRange, basePrice, popularity
            kanıt: kaynak 1-3 araç listeleri; güven: yüksek
Car         id, modelId, year, km, realKm, color, fuel, gear, parts{13 parça: orijinal|boyalı|değişen|hasarlı},
            mechanical (0-100), tramer (TL), hiddenIssues[], status (ilan|stok|vitrin|satıldı),
            boughtPrice, spent, askPrice
            kanıt: S05 S06 S09; güven: yüksek
Npc         id, name, persona (pazarlıkçı|acemi|dolandırıcı|zengin), patience, honesty, budget, wants
            kanıt: kaynak 1 "satıcı kandırabilir"; güven: orta
Deal        id, carId, npcId, side (alış|satış), offers[], mood, result, invoiced, tradeInCarId, installments
            kanıt: S07 S11; güven: orta
Transaction id, day, type (alış|satış|tamir|maaş|vergi|ceza|kredi|reklam_ödülü), amount, carId, invoiced
            kanıt: S12; güven: yüksek
Tax         declared, undeclared, auditRisk, pendingFine
            kanıt: kaynak 1 vergi sistemi + özgün; güven: tahmin
Staff       id, role, level, salary, skill
Upgrade     id, type, level
Market      exchangeIndex, demandBySegment{}, activeEvents[]
GameEvent   id, type, effects, startDay, duration
Quest       id, date, type, target, progress, reward, claimed
AdLedger    placement, date, count, cap
Business    id, type (galeri|kafe|havayolu), level, incomePerHour
```

İlişkiler: Save 1-n Car, Car n-1 CarModel, Deal n-1 Car, Deal n-1 Npc, Save 1-n Transaction/Staff/Upgrade/Quest/Business.

## Ödüllü reklam tasarım notu

Hedef: oyuncu günde gönüllü olarak 10+ reklam izlesin. Bunu zorlayarak değil, değerli ve çeşitli yerleşimlerle sağlayacağız. Günlük limitli yaklaşık 12 yerleşim olacak (2x kâr, ekspertiz ipucu, tamiri hızlandır, 2x çevrimdışı kazanç, ilan yenile, müşteri çağır, avukat, çark, nadir araç…). Hiçbir yerde zorunlu reklam olmayacak. Ödüller ekonomiyi bozmayacak şekilde dengelenecek (architect aşaması).

## Özellik matrisi

`features.csv` dosyasında. Must: 30, should: 27, could: 8, skip: 5. 65 satırın 41'i türde olmayan özgün eklememiz (9'u yorum analizinden: fixes.md).

## Kapsam dışı

- Gerçek araba markaları, model adları ve logoları: marka hakkı. Uydurma markalar kullanılacak.
- 3D açık dünya sürüş ve yarışlar: kapsam büyük. Bunun yerine 2D vektör çizimler.
- Gerçek ilan sitesi markası: oyun içinde uydurma bir ilan uygulaması olacak.
- Lisanslı müzik ve çok oyunculu ticaret.

## Boyut

23 ekran, 11 akış, 14 varlık. Zor kısımlar:
1. Ekonomi ve pazarlık yapay zekasını dengelemek (ödüller cazip olmalı ama ekonomiyi bozmamalı).
2. Web ve Android'de ödüllü reklam (Android'de AdMob; web'de reklam ağı seçenekleri kısıtlı).
3. Telifsiz, özgün ve çeşitli araç görselleri (prosedürel SVG).

Boyut: MVP (must satırları) M, tam oyun L.
