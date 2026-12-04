# Lost Sock Club: Yapay Zekâ ile Oyun Görseli Rehberi

## 1. Mevcut 3 görselin dürüst eleştirisi

**Harika olanlar:** Sıcak, tutarlı "cozy" stil; çorap desenleri (kedi, ayı, kareli) çok çekici; POP! patlaması ve top animasyonu fikri net; koleksiyon hayvanları ve ikonlar güçlü bir temel.

| Sorun | Oyunda neden bozulur | Çözüm |
|---|---|---|
| Yazılar resme gömülü ("Çamaşırhane", "Seviye 12", "POP!") | Yerelleştirilemez, yazı değiştirilemez | Yazısız üret, yazıyı kodla bas |
| Mock ekran görüntüsü | Asset değil; parçalara ayrılamaz | Sadece referans olarak kullan |
| UI arka plana gömülü | Butonlar tıklanamaz, ekran oranı değişince kayar | Arka planı boş, UI'yı ayrı üret |
| Şeffaf sayfada kırmızı/sarı halo-saçak | Koyu zeminde çirkin kenar çıkar | Düz renk zeminde üret, temiz kes (bölüm 4) |
| Çoraplar farklı açı, boyut ve ışıkta | Mandala asılınca zıplar, hizalanmaz | Aynı tuval, aynı açı, manşet tepesi sabit |
| İzometrik oda ve sahne perspektifi | 7 mandallı ip + sol yığın + sağ sepet düzenine uymaz | Düz, ön görünüm arka plan |
| Sepet tek parça | Top içine "düşemez" | Arka ve ön katman ayrı |
| Çok fazla öğe tek sayfada | Kaliteyi ve tutarlılığı düşürür | Bir asset = bir görsel (veya kesilecek ızgara) |

## 2. Üretilecek dosya listesi

| Grup | Dosya | Boyut / oran | Format |
|---|---|---|---|
| Arka plan | `bg_cozy_land.webp` | 1920x1080 (16:9) | WebP |
| Arka plan | `bg_cozy_port.webp` | 1080x2340 (~9:19.5) | WebP |
| Çorap | `sock_<renk>_<desen>.png` | Hepsi 256x320 tuval, manşet üstü ortada, yukarıdan 20 px | WebP/PNG (alfa) |
| Mandal | `peg_1..7.png` | 128x192, sayı kodla yazılır (yazısız) | PNG |
| İp | `rope.png` | 1920x64, yatay döşenir | PNG |
| Sepet | `basket_back.png`, `basket_front.png` | 512x400, aynı tuval | PNG |
| Top | `ball_<renk>.png` | 128x128 | PNG |
| UI | `ui_btn_9s.png`, `ui_panel_9s.png`, `ui_plate_9s.png` | 192x192, 9-dilim, yazısız | PNG |
| İkon | coin, gem, star, heart, pause, play, album, shop | 128x128 | PNG |
| FX | `fx_sparkle`, `fx_pop_burst`, `fx_bubble` | 256x256 | PNG |
| Koleksiyon | `animal_<ad>.png` | 256x256 | WebP |
| Era | `bg_neon_*`, `bg_cosmic_*` | Aynı boyut; sadece palet değişir | WebP |

Boyutlar 2x kalite içindir, oyunda küçültürsün. Her arka planın ortası (ip + çorap alanı) sakin ve boş olsun.

## 3. Stil kitabı ve prompt şablonları

**Stil kitabı (her prompte yapıştır):**
```
STYLE: cozy hand-painted mobile game art, soft rounded shapes, thick warm
outline, gentle gradients, pastel saturated colors, soft light from top-left,
cute and clean, no text, no letters, no watermark.
```
Türkçe: Bu blok her üretimde aynı kalır. Işık hep sol üstten gelsin.

**Era ekleri:** Neon Night için `deep purple walls, neon pink and cyan glow`; Cosmic Laundry için `purple space, stars, nebula glow`.

```
1) ARKA PLAN
[STYLE] Empty cozy laundry room, flat front view, 16:9, walls, shelves and
window only, center of the image calm and empty, no characters, no UI, no
clothesline, no text.
```
Türkçe: Ortası boş olsun, ip ve çorapları kod çizer.

```
2) ÇORAP SETİ (düz renk zemin)
[STYLE] One single hanging sock, front view, straight vertical, cuff at top
center, pattern: pink flowers. Plain solid #00FF00 background, centered,
full sock visible, no shadow on background.
```
Türkçe: Her çorap ayrı üretilir, desen ve renk değişir. Yeşil zemin kolay silinir (yeşil çorap için `#FF00FF` kullan).

```
3) MANDAL
[STYLE] One wooden clothespin, front view, vertical, plain solid #00FF00
background, no number, no text.
```

```
4) SEPET (iki katman)
[STYLE] Wicker laundry basket, front view, plain solid #00FF00 background.
(a) whole basket, empty inside (b) only the front wall of the basket.
```
Türkçe: "a" arka katman olur, "b" ön katman; top arada kalır. En kolayı tek sepeti üretip arka/ön katmanı Photopea'da kesmektir.

```
5) UI BUTON / ÇERÇEVE
[STYLE] Empty wooden rounded rectangle button, blank, no icon, no text,
symmetrical, flat front view, plain solid #00FF00 background.
```
Türkçe: Simetrik ve boş olmalı ki 9-dilim olarak esnesin.

```
6) KOLEKSİYON HAYVANI
[STYLE] Cute orange kitten peeking out of a knitted sock, front view, plain
solid #00FF00 background, no text.
```

**Tutarlılık ipuçları**
- Aynı referans görseli (en beğendiğin çorap) her üretime ver; aracın "style reference" / "image reference" özelliğini kullan, ya da aynı seed.
- Bir görselde bir asset üret. Ya da 3x3 ızgara iste, sonra kes.
- Hep düz zemin rengi iste. Gradyan veya sahne olmasın.
- Tek ışık yönü, tek kontur kalınlığı.

**Araçlar (araştırma özeti):** Scenario kendi referans görsellerinle stil tutarlılığı için öne çıkıyor; Leonardo.ai, Recraft ve Adobe Firefly genel amaçlı, ücretsiz kredili seçeneklerdir. Midjourney yerel şeffaf PNG vermez, bu yüzden her durumda ayrı arka plan silme adımı planla. Sıralamalar çoğunlukla satıcı yazılarıdır; 2-3 araçta aynı prompt'u deneyip kendi gözünle seç.

## 4. Tablet dostu iş akışı

1. **Üret:** Yukarıdaki prompt, düz yeşil zemin.
2. **Arka planı sil:** Tarayıcıda çalışan ByeBackground veya Removerized (cihazda işler), ya da Photopea (sihirli değnek + "Kenarı daralt 1 px"). Halo kalırsa kenarı 1 px daralt.
3. **Kırp ve hizala:** Photopea'da 256x320 tuval aç, çorabı manşet üstü hep aynı noktada olacak şekilde yerleştir.
4. **Büyüt gerekirse:** Görseli baştan yüksek çözünürlükte üret; çoğu üretim aracının kendi "upscale" düğmesi var. Upscayl masaüstü içindir.
5. **Izgara kestiysen:** Photopea'da her hücreyi seçip ayrı dosya olarak dışa aktar (Dosya > Dışa aktar > seçimi kaydet).
6. **Dışa aktar:** Squoosh veya Photopea ile WebP (kalite ~85); alfa gerekiyorsa WebP da olur, ya da PNG.

**İsimlendirme:** `kucukharf_alt_cizgi`, kategori ile başla: `sock_pink_flower.webp`, `peg_3.png`, `bg_cozy_land.webp`, `ui_btn_9s.png`, `fx_pop_burst.png`.

**Klasör yapısı:**
```
projeler/lost-sock-club/assets/
  bg/  socks/  ui/  fx/
```

**GitHub web sitesinden yükleme (tablet):**
1. Tarayıcıda depoyu aç (Chrome, "Masaüstü sitesi" önerilir).
2. `projeler/lost-sock-club/assets/` klasörüne git; yoksa **Add file > Create new file**, dosya adına `assets/bg/.gitkeep` yaz (klasör oluşur).
3. **Add file > Upload files**; dosyaları sürükle ya da "choose your files" ile seç.
4. Commit mesajı yaz ("görseller eklendi"), **Commit changes**'a bas.
5. Bana yüklediğini söyle; kod tarafında oyuna bağlarım. Bir seferde çok dosya yükleyebilirsin (yaklaşık 100'e kadar).

## 5. Yasal ve mağaza notları

- Kullandığın aracın **ticari kullanım şartlarını** oku; ücretsiz planlar çoğu zaman ticari hakkı vermez veya filigran ekler. Üretim tarihini ve planı not al.
- Var olan oyunlara ve markalara benzetme: ünlü çamaşır markaları, mevcut oyunların arayüzü veya karakterleri prompt'ta geçmesin. Referans olarak sadece kendi görsellerini ver.
- **Google Play:** AI ile içerik üreten uygulamalar için ayrı bir politika var (kullanıcı kendi prompt'uyla içerik üretiyorsa uygulama içi bildirme mekanizması şart). Oyununda sadece önceden üretilmiş görsel kullanıyorsan bu genelde seni doğrudan ilgilendirmez; yine de Play Console politika merkezinden güncel metni kontrol et ve yanıltıcı görsel kullanma.

Kaynaklar: Play politikası: https://support.google.com/googleplay/android-developer/answer/14094294
