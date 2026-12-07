# Task 3: İlk Makine Öğrenmesi Modelim

Çankaya IEEE Ada Yazılım, TEKNOFEST Sağlıkta Yapay Zekâ hazırlık çalışması.

📓 Notebook: [task3_breast_cancer_random_forest.ipynb](task3_breast_cancer_random_forest.ipynb)
▶️ [Google Colab'da aç](https://colab.research.google.com/github/codebyelif/codebyelif/blob/main/projeler/task3-ilk-ml-modeli/task3_breast_cancer_random_forest.ipynb)

## Veri seti ve yöntem

scikit-learn'deki **Breast Cancer Wisconsin** veri setini (`load_breast_cancer`) kullandım. 569 hücre örneği ve her biri için 30 sayısal özellik var (yarıçap, alan, doku, içbükeylik gibi ölçümler). Etiketler iyi huylu (357) ve kötü huylu (212). Kötü huyluyu pozitif sınıf (1) olarak aldım.

Veriyi %80 eğitim / %20 test olarak **stratified** ayırdım, **Random Forest** (100 ağaç) modelini sadece eğitim verisiyle eğittim ve 114 örneklik test verisinde değerlendirdim.

## Sonuçlar

| Metrik | Değer |
|---|---|
| Accuracy | 0.974 |
| Precision | 1.000 |
| Recall | 0.929 |
| F1 Score | 0.963 |
| MCC | 0.944 |

**Confusion Matrix (test verisi)**

| | Tahmin: İyi huylu | Tahmin: Kötü huylu |
|---|---|---|
| **Gerçek: İyi huylu** | 72 (TN) | 0 (FP) |
| **Gerçek: Kötü huylu** | 3 (FN) | 39 (TP) |

114 örneğin 111'i doğru tahmin edildi. Hiç False Positive yok, ama 3 kötü huylu örnek iyi huylu sanılmış (False Negative). Sağlıkta en tehlikeli hata türü bu, çünkü hasta tedavisiz kalabilir. Accuracy %97.4 olsa da hataların hepsinin bu türden olması, accuracy'nin tek başına yeterli olmadığını gösteriyor. Herkese "iyi huylu" diyen hiçbir şey öğrenmemiş bir model bile %63 accuracy alıyor ama recall, F1 ve MCC değerleri 0 çıkıyor.

Karşılaşılan problemler, çözümleri ve TEKNOFEST'e katkısıyla ilgili değerlendirmem notebook'un sonunda.
