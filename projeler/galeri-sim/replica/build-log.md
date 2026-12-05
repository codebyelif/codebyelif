# Yapım günlüğü

| ekran | tarih | durum | eksik | zor çıkan |
| --- | --- | --- | --- | --- |
| M0 kurulum | 2026-12-05 | bitti | GitHub Pages yayını 11. aşamada | Vite 8 + Preact 11 + TS 7 sorunsuz; car.js ES modülüne çevrildi, oyun ve önizleme aynı dosyayı kullanıyor |
| S03 Galeri | 2026-12-05 | bitti | gün sonu raporu (S19) | flama çizimi 0 genişlikte NaN üretiyordu (düzeltildi) |
| S04 İlanlar | 2026-12-05 | bitti | filtre/sıralama, ilan yenileme reklamı | — |
| S05 Araç detayı | 2026-12-05 | kısmi | ekspertiz ve parça şeması (S06, M2) | pazarlık başlayınca detay penceresi geri açılıyordu (düzeltildi) |
| S07 Pazarlık | 2026-12-05 | bitti | çay ikramı, "pazarlığı kurtar" reklamı | kasadan pahalı ilan için "Para yetmiyor" durumu eklendi |
| S10 Stok (Garaj) | 2026-12-05 | bitti | tamir (S09, M2) | — |
| S12 Finans | 2026-12-05 | kısmi | vergi, kredi, grafik | — |
| S17 Hediye | 2026-12-05 | taslak | görevler, çark, reklam sandığı (M2) | — |

**Denge notu:** İlk taslakta "2x satış kârı" reklamı tek başına kazancın %65'ini ekliyordu, 60'lık hedefin üstündeydi. Ödül "+%50 kâr" yapıldı; oran 0,34'e indi. Test: `tests/engine.test.ts`.
**Doğrulama:** 8 motor testi ve tarayıcıda uçtan uca oyun testi (al → vitrine koy → müşteri → sat → reklam bonusu → yeniden yükle, kayıt korunuyor) geçti. 390 ve 1440 px genişlikte konsol hatası ve yatay taşma yok. Ekran görüntüleri `replica/clone-screens/` klasöründe.
