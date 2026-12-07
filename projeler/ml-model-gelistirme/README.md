# Makine Öğrenmesi Model Geliştirme

Breast Cancer Wisconsin veri setinde Random Forest ile iyi huylu / kötü huylu sınıflandırması.

📓 [Notebook](ml_model_gelistirme.ipynb) · ▶️ [Google Colab'da aç](https://colab.research.google.com/github/codebyelif/codebyelif/blob/main/projeler/ml-model-gelistirme/ml_model_gelistirme.ipynb)

## Sonuçlar

| Metrik | Değer |
|---|---|
| Accuracy | 0.974 |
| Precision | 1.000 |
| Recall | 0.929 |
| F1 Score | 0.963 |
| MCC | 0.944 |

| | Tahmin: İyi huylu | Tahmin: Kötü huylu |
|---|---|---|
| **Gerçek: İyi huylu** | 72 (TN) | 0 (FP) |
| **Gerçek: Kötü huylu** | 3 (FN) | 39 (TP) |

114 test örneğinin 111'i doğru tahmin edildi. Hataların üçü de False Negative, yani kaçırılan kötü huylu örnekler. Accuracy yüksek olsa da recall'a ayrıca bakmak gerekiyor.
