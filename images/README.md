# Seviye Görselleri (`/images`)

Tema bazlı Campaign seviyeleri için görsellerinizi bu klasöre aşağıdaki adlandırma biçimiyle koyabilirsiniz:

- `theme-1-level-1.png` ... `theme-1-level-10.png` (veya `.jpg`, `.jpeg`, `.webp`)
- `theme-2-level-1.png` ... `theme-2-level-10.png`
- `theme-3-level-1.png` ... `theme-3-level-10.png`

## Görselleri Bağlama (Metro Bundler)
Görselleri ekledikten sonra şu komutu çalıştırmanız yeterlidir:

```bash
npm run sync:levels
```

Bu komut yalnızca klasörde mevcut olan dosyaları `src/constants/levelImages.ts` içindeki statik `require(...)` haritasına bağlar; henüz eklenmemiş seviyeler prosedürel Jigsaw desenleriyle sorunsuz çalışır.
