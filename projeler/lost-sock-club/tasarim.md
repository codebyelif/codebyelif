# 🧦 Lost Sock Club — Tasarım Dokümanı

**Tür:** Hibrit-gündelik eşleştirme ve sıralama
**Tema:** Rahatlatıcı toparlama + sevimli hayvanlar (her pazarda tutan tema)
**Tek cümle:** Çamaşırhanede yığından çorapları çiftleyip ipe asarak kaybolan çorapların gizemini çözersin.

## Çekirdek döngü
1. Leğendeki yığından bir çorabı istediğin mandala (7 mandal) sürükle; dokunursan ilk uygun mandala asılır. Yerine yığından yenisi çıkar.
2. Aynı desenli iki çorap yan yana mandallarda durursa çift olup patlar, top olup müşteri sepetine uçar ("pop" anı).
3. Eşler yan yana değilse asılı bir çorabı boş bir mandala sürükleyerek düzenlersin. Doğrudan yer değiştirme yoktur, boş mandal gerekir.
4. Yığın boşalırsa kazanırsın. Boş mandal kalmaz ve yan yana çift de yoksa kaybedersin. Seviye ilerledikçe görünen çorap sayısı 7'den 4'e iner.

### Özgün dokunuşlar (her 10 seviyede bir yenisi)
- **Baş aşağı çorap:** Asmadan önce bir dokunuşla çevrilir.
- **Düğümlü çorap:** Başka bir çorapla düğümlüdür; ikisi birlikte asılır ve 2 boş mandal ister.
- **Islak çorap:** İpte 2 hamle kuruyana kadar eşleşmez.
- **Delik çorap:** İçinden saklı bir hayvancık çıkar, koleksiyon albümüne girer.

## Ödüllü reklam noktaları (gönüllü izleme oranına göre)
| Nerede | Ödül |
|---|---|
| İp doldu, kaybettin | +1 mandal ile devam |
| Tıkandın | Mıknatıs (eşini çeker) / Sepeti salla (karıştır) |
| Seviye sonu | 2x köpük (para) |
| Günlük | Ücretsiz "Kayıp Çorap Kutusu" (nadir desen/hayvan) |
| Seri bozulacak | Seriyi kurtar |

Geçiş reklamı az; "Reklamsız" satın alma seçeneği var.

## Bağlılık kancaları
- **Meta:** Köpüklerle çamaşırhaneyi yenile ve dekore et.
- **Koleksiyon:** Desen ve hayvan albümü; set tamamlanınca ödül.
- **Günlük seri ve takvim:** Reklamla kurtarılabilir.
- **Haftalık etkinlik:** Mevsimsel, dinî olmayan temalar (Kış, Karnaval, Bahar).

## Pazara göre uyarlama
| Pazar | Ayar |
|---|---|
| ABD/İngiltere | Mizahi metinler, 3 seviyelik eğitim, en yüksek eCPM |
| Almanya/İskandinavya | Sakin arayüz, neredeyse hiç geçiş reklamı yok, GDPR onay ekranı (CMP) |
| Fransa | Tam Fransızca, illüstrasyon tarzı |
| Japonya/Kore | Maskot öne çıkar, koleksiyon + haftalık lig, anadil kalitesinde çeviri, 4 ve 9 sayılarından kaçın |
| Brezilya | Brezilya Portekizcesi, Karnaval etkinliği, daha fazla ödüllü reklam noktası |
| Türkiye/MENA | RTL arayüz, küçük APK, çark yerine kutu (kumar görüntüsü yok) |

## Görsel dönemler (seviye ilerledikçe daha marjinal)
| Dönem | Seviyeler (oyunda / demoda) | Görünüm | Yeni çoraplar |
|---|---|---|---|
| Sıcak Çamaşırhane | 1–30 / 1–3 | Krem duvar, ahşap mandal, raflar, yuvarlak pencere | Çizgili, puantiyeli, zikzak, kalpli, yıldızlı |
| Neon Gece | 31–60 / 4–7 | Mor duvar, neon ip ve mandallar, ışık zinciri, boyası akan tabela | Neon leopar, holografik, dama |
| Kozmik Çamaşırhane | 61+ / 8+ | Yıldızlı gece duvarı, kristaller, parlayan bronz mandallar | Galaksi, devre kartı, dişli |

Her dönem geçişinde "Yeni dönem açıldı!" kutlaması çıkar. Ekran düzeni: üstte seviye çubuğu, günlük kutu, altın ve koleksiyon; ortada numaralı mandallı ip; solda masada çorap yığını, ortada güçlendiriciler, sağda çiftlerin top olup uçtuğu müşteri sepeti.

## MVP
30 seviye, 1 oda, 3 güçlendirici, AppLovin MAX mediasyonu. Önce Android'de soft launch; D1 tutma %40'ın üzerindeyse iOS ile ABD'ye geç.

> Not: Ülke tercihleri sektör deneyimine dayalı tahmindir; yalnızca eCPM sıralaması (ABD, İngiltere, Japonya, Kore en üstte) araştırmayla destekleniyor. "Lost Sock Club" adının mağazalarda boşta olup olmadığı henüz kontrol edilmedi.
