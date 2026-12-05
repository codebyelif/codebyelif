# Arayüz parçaları

Kod: `design/ui.css` (stiller), `design/car.js` (araç ve ekspertiz çizimleri). Canlı önizleme: `design/index.html`.
Tailwind kullanılmıyor (mimari kararı): parçalar `var(--c-*)` token'larıyla düz CSS. Simgeler satır içi SVG `<symbol>`; ileride gerekirse Lucide (MIT). Emoji simge yok.
Genel kurallar: dokunma alanı en az 44 px, odak halkası 2 px plaka mavisi, `prefers-reduced-motion` açıkken animasyon yok. Sarı hiçbir zaman metin rengi olmaz, yalnızca dolgu.

```
Button              .btn
  varyant   primary (sarı dolgu, koyu yazı), secondary (kenarlı), ghost, danger
  boyut     sm 36px, md 44px
  durum     normal, basılı (1px aşağı), odak, disabled (%45), yükleniyor (aria-busy, etiket kalır)
  a11y      gerçek <button>; disabled'da neden yazılı ("Para yetmiyor")
  ekran     hepsi

RewardAdButton      .ad
  yapı      oynat kutusu | yerleşim adı + ödül (yeşil) | kalan hak "2/3"
  durum     hak var, yükleniyor, limit doldu (disabled + "Bugünlük hak bitti"), reklam yok ("oyun devam ediyor")
  kural     ödül reklamdan ÖNCE yazılır; çevrimdışıyken gizlenir; ödül yalnızca ağ onayında verilir
  a11y      erişilebilir ad: "Reklam izle: 2x satış kârı, +42.000 TL, 2 hak kaldı"
  ekran     S06 S07 S09 S13 S16 S17 S19 S20

MoneyDisplay        .money (.money--big)  + .delta--up/--down
  token     Anton xl/display; üst barda sarı, panelde metin rengi; tabular rakam, satır kırılmaz
  biçim     Intl.NumberFormat('tr-TR') + " TL"; 1 milyon üstü kısaltma yalnızca SATILIK kartında ("1,2 M")
  hareket   değişimde sayaç 220 ms akar; delta 2 sn görünür
  ekran     üst bar (hepsi), S11 S12 S19 S20

StatBar             .stat (--warn, --bad)
  kullanım  itibar, ruh hali, denetim riski, XP
  durum     iyi (yeşil), uyarı (sarı), kötü (kırmızı); sayısal değer her zaman yanında
  a11y      role="meter" aria-valuenow/min/max
  ekran     S03 S07 S12 S13

CarCard             .card.car-card
  yapı      çizim | model + plaka | yıl · km · yakıt · vites | rozetler | SATILIK kartı + satıcı
  varyant   ilan, stok, açık artırma (sayaçlı), satıldı (soluk)
  durum     normal, seçili (aria-selected, mavi halka), satıldı, yükleniyor (iskelet)
  a11y      tüm kart tek odak noktası; Enter detay açar
  ekran     S04 S08 S10

CarIllustration     car.js carSVG({body,color,seed,dirt,damage,price})
  gövde     sedan, hatchback, SUV, pikap, spor, klasik; 10 renk
  stil      ışık sol üstten: gövde + alt gölge düzlemi + açık üst kenar; cam iki renkli gradyan; yer gölgesi
  durum     temiz, kirli (benekler), hasarlı (göçük + çizik), camda SATILIK kartı
  kural     uydurma markalar; gerçek model silueti, logo, ızgara deseni yok
  ekran     S03 S04 S05 S07 S10

PartDiagram         car.js partDiagram({parca: 'o'|'b'|'d'|'h'|'?'})
  parçalar  13 standart ekspertiz paneli (tamponlar, kaput, tavan, bagaj, 4 çamurluk, 4 kapı)
  durum     orijinal, B boyalı (mavi), D değişen (kırmızı), H hasarlı (sarı), ? bilinmiyor (taralı)
  a11y      renk + harf; her panelde <title>; lejant yanında
  ekran     S06 S09

OfferSlider + Mood  .offer, .mood
  yapı      konuşma balonları | teklif değeri (Anton) | kaydırıcı | ruh hali 10 parça | Teklif ver / Çay / Baştan
  durum     sürüyor, anlaşma, masadan kalktı (→ "Pazarlığı kurtar" reklam butonu)
  a11y      range'e aria-label; ±1.000 TL ok tuşlarıyla; sonuç role="status"
  ekran     S07 S08

DialogueBubble      .bubble (--npc, --me, --typing)
  durum     NPC solda (yüzey), oyuncu sağda (mavi); yazıyor "…"
  ekran     S02 S07

Modal               .scrim > .modal[role=dialog]
  davranış  telefonda alttan sayfa, 600px+ ortada; Esc ve dış tık kapatır (zorunlu kararlar hariç); odak içeride, kapanınca açan butona döner
  ekran     S13 S18 S20

Toast               .toast (--warn, --bad)
  davranış  alttan, 3 sn; en fazla 2 üst üste; role="status"
  ekran     hepsi

BottomNav           .nav
  sekmeler  Galeri, İlanlar, Garaj, Finans, Hediye (rozetli sayaç)
  durum     aktif (sarı, aria-current=page), rozet
  ekran     ana kabuk

ProgressTimer       .timer (--done)
  davranış  sarı çizgili dolum, kalan süre m:ss; bitince yeşil "Bitti"; zaman damgasıyla hesaplanır
  ekran     S08 S09

Badge / Plate / PriceTag   .badge (--b, --d, --rare)  .plate  .tag
  plaka     beyaz zemin, mavi TR şeridi (fiziksel nesne: temadan bağımsız renk)
  etiket    camdaki sarı SATILIK kartı, 2° eğik, fiyat Anton
  ekran     S04 S05 S06 S10

UpgradeCard / StaffCard / BusinessCard   .upg (--locked)  .pips
  yapı      simge | ad | seviye noktaları ya da açıklama | aksiyon butonu
  durum     alınabilir, para yetmiyor (disabled + neden), kilitli ("Seviye 10'da açılır"), maks
  ekran     S14 S15 S21
```
