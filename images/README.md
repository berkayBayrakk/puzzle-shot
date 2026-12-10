# Seviye Görselleri (`/images`)

1'den 100'e kadar olan Campaign seviyeleri için görsellerinizi bu klasöre aşağıdaki adlandırma biçimiyle koyabilirsiniz:

- `level-1.png` (veya `.jpg`, `.jpeg`, `.webp`)
- `level-2.png`
- ...
- `level-100.png`

## Önerilen Görsel Oranı
Seviye Modundaki tüm yapbozlar **3 Sütun × 6 Satır (1:2 dikey)** oranındadır.  
En iyi görsel kalite için dikey (ör. `900×1800` veya `1080×2160`) görseller önerilir; farklı oranlardaki görseller otomatik olarak merkezden kırpılarak (`fit="cover"`) oran bozulmadan sığdırılır.

## Görselleri Uygulamaya Bağlama (Metro Bundler)
React Native dinamik `require()` desteklemediği için görsel ekledikten sonra şu komutu çalıştırmanız yeterlidir:

```bash
npm run sync:levels
```

Bu komut `/images` klasöründeki mevcut `level-1` ... `level-100` dosyalarını tarar ve `src/constants/levelImages.ts` eşleme dosyasını güvenli statik `require(...)` satırlarıyla otomatik günceller. Henüz görseli yüklenmemiş seviyeler ise prosedürel renkli Jigsaw desenleriyle sorunsuz çalışmaya devam eder.
