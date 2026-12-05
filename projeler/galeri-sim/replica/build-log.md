# Yapım günlüğü

| ekran | tarih | durum | eksik | zor çıkan |
| --- | --- | --- | --- | --- |
| M0 kurulum | 2026-12-05 | bitti | GitHub Pages yayını 11. aşamada | Vite 8 + Preact 11 + TS 7 sorunsuz; car.js ES modülüne çevrildi, oyun ve önizleme aynı dosyayı kullanıyor |
| S03 Galeri | 2026-12-05 | bitti | gün sonu raporu (S19) | flama çizimi 0 genişlikte NaN üretiyordu (düzeltildi) |
| S04 İlanlar | 2026-12-05 | bitti | filtre/sıralama, ilan yenileme reklamı | — |
| S05 Araç detayı | 2026-12-05 | bitti | — | pazarlık başlayınca detay penceresi geri açılıyordu (düzeltildi); uzayan pencerede araç resmi eziliyordu (düzeltildi) |
| S06 Ekspertiz | 2026-12-05 | bitti | — | beyan ve gerçek durum ayrı tutuluyor; kayıt v1→v2 geçişi gerekti |
| S09 Tamir | 2026-12-05 | kısmi | temizlik, lift geliştirmesi (S14) | süre gerçek zamanla işler, kapalıyken de biter |
| S11 Satış evrakı | 2026-12-05 | bitti | takas, kapora (M3) | — |
| S13 Denetim | 2026-12-05 | bitti | muhasebeci (S14) | — |
| S07 Pazarlık | 2026-12-05 | bitti | çay ikramı, "pazarlığı kurtar" reklamı | kasadan pahalı ilan için "Para yetmiyor" durumu eklendi |
| S10 Stok (Garaj) | 2026-12-05 | bitti | tamir (S09, M2) | — |
| S12 Finans | 2026-12-05 | kısmi | kredi, grafik | vergi kartı eklendi |
| S17 Hediye | 2026-12-05 | bitti | şans çarkı (M3) | görevler, reklam sandığı ve kalan reklam hakları tek ekranda |
| S14 Geliştir | 2026-12-05 | kısmi | boya kabini (M3) | park yeri 5'i geçince vitrin iki sıraya iniyor; sütun sayısı araç sayısına göre |
| S16 Günün haberi | 2026-12-05 | bitti | piyasa kulisi reklamı (M3) | — |
| S19 Gün sonu | 2026-12-05 | bitti | — | haber ve vergi bildirimleri rapora taşındı; ekranı bildirimler kaplıyordu |
| S02 Eğitim | 2026-12-05 | bitti | — | adımlar oyunda yapılınca kendiliğinden geçiyor; eski kayıtta gösterilmez |
| S22 Ayarlar | 2026-12-05 | kısmi | dil (EN), ses (M3) | kayıt indir/yükle sağlamalı; Android'de indirme için Capacitor dosya eklentisi gerekecek |

**Denge notu:** İlk taslakta "2x satış kârı" reklamı tek başına kazancın %65'ini ekliyordu, 60'lık hedefin üstündeydi. Ödül "+%50 kâr" yapıldı; oran 0,34'e indi. Test: `tests/engine.test.ts`.
**Doğrulama:** 8 motor testi ve tarayıcıda uçtan uca oyun testi (al → vitrine koy → müşteri → sat → reklam bonusu → yeniden yükle, kayıt korunuyor) geçti. 390 ve 1440 px genişlikte konsol hatası ve yatay taşma yok. Ekran görüntüleri `replica/clone-screens/` klasöründe.

**M2a denge notu:** Ekspertiz ücreti ilk %0,8 idi; bot kazancının dörtte birini yiyordu, %0,3'e indi. Denetim, temiz haftadan sonra riski yalnızca ×0,9 azaltınca ara sıra kaçırmak da zarar ettiriyordu; artık temiz hafta riski yarıya indiriyor ve denetim yalnızca o haftanın kayıtlarına bakıyor. 5 tohum, 30 gün: faturalı 13,8 M · hep faturasız 11,6 M (8 denetim) · 10 satışta bir faturasız 14,7 M (1 denetim). Reklamsız ortalama kazanç 6,0 M'den 2,8 M'ye indi (vergi, ekspertiz, dolandırıcı). **Reklam oranı 0,57, sınır 0,60:** M2b'de reklam sandığı ve görevler eklenince bütçe aşılır; x2 bonusu vergi sonrası kâra bağlamak ya da diğer ödülleri küçük tutmak gerekecek.
**M2a doğrulama:** 15 motor testi geçti. Tarayıcı testi: ekspertiz → al → tamir başlat → reklamla bitir → vitrine koy → sat → faturasız → finans → (kayda yazılan) denetim → cezayı öde. Konsol hatası ve yatay taşma yok. Yeni görüntüler: S06, S09, S11, S12, S13.

**M2b denge notu:** Sandık parası seviyeyle katlanıyor, çağrılan müşteri hep zengin geliyordu; tam reklam izleyen bot 30 günde 3,4 kat kazandı. Sandık seviye başına +%25'e, çağrılan müşteri normal alıcıya indi: fark +%67 (hedef %25–80). Ayrıca tamir ücreti sıfır araç fiyatından hesaplanıyordu; eski araçta bakım aracın değerini aşıyordu. Ücret artık yaş ve kilometreyle aşınmış fiyattan.
**M2b doğrulama:** 24 motor testi geçti. Tarayıcı testi M2a akışına ek olarak: eğitim adımları kendiliğinden ilerliyor → Hediye → ilan yenileme reklamı → park yeri geliştirme → gün sonu raporu ve bonus reklamı → haber kartı → ayarlardan kaydı indir → yeni oyun → kaydı geri yükle. Konsol hatası ve yatay taşma yok.

**M3a-1 gerçek piyasa (2026-12-05):** Değer artık yıllık km ortalamasına, vitese, renge, ruhsattaki sahip sayısına, servis bakımına ve tavan değişenine bakıyor. Takvim 1 Mart 2026'da başlıyor; yeni yılda araçlar yaşlanıyor, mevsim müşteri akışını değiştiriyor. Model ve renk satış hızını etkiliyor, 10 günü geçen ilan bayatlıyor. Alışta noter, hafta sonunda kira ve faturalar ödeniyor. Kayıt v3→v4.
**M3a-1 denge notu:** Giderler reklamsız kazancı %27 düşürünce reklamın payı +%126'ya çıktı. Ödüller önce kısıldı (+%89), sonra kullanıcı kararıyla eski cömert değerlere döndü: tam reklam izleyen +%126. Az satan oyuncu için sürekli faturasız satmak kârlı çıkmaya başladı. Risk artışı 0,04 → 0,06 (her satış noterden geçer), ceza 2 → 3 kat. Vergi karşılaştırması 5 yerine 12 oyunla ölçülüyor; denetim zarı haftada bir atıldığı için 5 oyun şansa çok açıktı. Sonuç: hep faturasız 35,6 M < faturalı 39,7 M < ara sıra 45,2 M.
**M3a-1 doğrulama:** 29 motor testi ve tarayıcıda uçtan uca akış geçti; konsol hatası ve yatay taşma yok.

