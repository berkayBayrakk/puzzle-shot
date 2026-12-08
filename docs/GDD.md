# Puzzle Shot — Oyun Tasarım Dokümanı (GDD)

> **Durum:** Onay Bekliyor (Tasarımcı Fazı)  
> **Platform:** iOS & Android (Expo SDK 58 / React Native 0.88 — %100 Expo Go uyumlu)  
> **Yönlendirme:** Dikey (Portrait) mobil öncelikli tasarım  
> **Harici Asset Politikası:** Sıfır harici görsel/ses dosyası (tüm varsayılan görseller kodla üretilir, ikonlar `@expo/vector-icons` üzerinden sağlanır)

---

## 1. Oyun Özeti ve Vizyon

**Puzzle Shot**, kullanıcıların kendi galerisinden seçtiği fotoğrafları, kamerayla anlık çektiği kareleri veya uygulama içinde kodla üretilen renk geçişli geometrik test desenlerini tek dokunuşla interaktif bir ızgara yapbozuna dönüştüren mobil yapboz oyunudur.

- **Temel Döngü:** Görsel Kaynağı Seç → Zorluk Belirle (`3×3`, `5×5`, `10×10`) → Parçaları Havuzdan Tahtaya Sürükle & Manyetik Oturttur (Snap) → Gerekirse Yakınlaştır/Kaydır (Pinch & Pan) → Yapbozu Tamamla ve Süreni Gör.
- **Sürtünmesiz Başlangıç:** İzin verilmemesi veya hızlı deneme isteği durumunda hiçbir harici asset'e ihtiyaç duymadan prosedürel test ızgarasıyla oyun anında başlar.

---

## 2. Kullanıcı Akışı ve Ekranlar (Expo Router Mimarisi)

Navigasyon `AGENTS.md` kurallarına uygun olarak **Expo Router** (`src/app/`) ile kurulacaktır:

```mermaid
flowchart TD
    A["Ana Ekran (src/app/index.tsx)<br/>Zorluk Seçimi + 3 Görsel Kaynağı"] -->|Galeriden Seç| B{"Galeri İzni?"}
    A -->|Kamerayla Çek| C{"Kamera İzni?"}
    A -->|Hızlı Test| E["Prosedürel 1:1 Test Görseli"]
    B -->|İzin Verildi & Foto Seçildi| D["1:1 Kare Kırpma & 1024px Ölçekleme"]
    B -->|İzin Reddedildi| E
    C -->|İzin Verildi & Foto Çekildi| D
    C -->|İzin Reddedildi| E
    D --> F["Oyun Ekranı (src/app/game.tsx)"]
    E --> F
    F -->|Tüm Parçalar Yerleşti| G["Tebrik & Süre Modalı"]
    G -->|Tekrar Oyna| F
    G -->|Ana Menü| A
```

### 2.1. Başlangıç Ekranı (`src/app/index.tsx`)
1. **Başlık & Minimal Kimlik:** "Puzzle Shot" logosu (kodla çizilmiş 2×2 renkli karo ikonu) ve kısa açıklama.
2. **Zorluk Seçici (Segmented / Kart Seçimi):**
   - **Kolay:** `3×3` (9 Parça)
   - **Orta:** `5×5` (25 Parça) *(Varsayılan)*
   - **Zor:** `10×10` (100 Parça — mobil dokunma ergonomisi için maksimum sınır)
3. **3 Görsel Kaynağı Butonu:**
   - **Galeriden Seç:** `expo-image-picker` (`launchImageLibraryAsync`, `allowsEditing: true`, `aspect: [1, 1]`).
   - **Kamerayla Çek:** `expo-image-picker` (`launchCameraAsync`, `allowsEditing: true`, `aspect: [1, 1]`).
   - **Hızlı Test (Hazır Renkli Izgara):** Anında prosedürel modda oyunu başlatır.
4. **İzin Reddi Fallback Davranışı:**
   - Galeri veya kamera izni reddedildiğinde kullanıcıya kısa ve açıklayıcı bir bilgilendirme gösterilerek (bloke etmeden) doğrudan **Hızlı Test** görseliyle oyuna geçiş yapılır.
   - Kullanıcı sistem fotoğraf seçicisini iptal ederse (izin var ama fotoğraf seçmeden kapattıysa) başlangıç ekranında kalır.

### 2.2. Oyun Ekranı (`src/app/game.tsx`)
Ekran dikeyde 3 net bölgeye ayrılır:

| Bölge | İçerik | Etkileşim |
| :--- | :--- | :--- |
| **Üst HUD** | Geri butonu, İlerleme (`14 / 100 Parça` + progress bar), Kronometre (`01:24`), **Önizleme** butonu, Zoom sıfırlama (`2.1x ↺`) | Tek dokunuş; Önizleme aç/kapat (veya basılı tut) |
| **Orta Oyun Tahtası (Board)** | `1:1` kare hedef ızgara, soluk kılavuz çizgileri, yerleşmiş kilitli parçalar, opsiyonel Önizleme katmanı | İki parmakla Pinch-to-Zoom (`1.0x – 3.5x`), Pan (sürükleyerek gezme), çift dokunuşla zoom sıfırlama |
| **Alt Parça Havuzu (Piece Tray)** | Yerleştirilmemiş parçaların Fisher-Yates ile karıştırılmış yatay kaydırılabilir listesi | Yatay kaydırma ile parça tarama; yukarı çekerek parçayı havuzdan koparıp tahtaya sürükleme |

---

## 3. Klasik Yapboz (Jigsaw) Kenar Matrisi ve Skia Çizim Sistemi

### 3.1. Kenar Tipleri (Edge Matrix)
Her parçanın 4 kenarı (`top`, `right`, `bottom`, `left`) için 3 durum tanımlıdır:
- **`0` (Flat / Düz):** Yalnızca tahtanın en dış çerçevesine denk gelen kenarlar düz çizgi olur.
- **`+1` (Tab / Dışa Çıkıntı):** Kenar ortasında dışarı doğru yuvarlak başlı bir kulakçık bulunur (%22 yükseklik).
- **`-1` (Blank / İçe Girinti):** Kenar ortasında içeri doğru oyulmuş bir yuva bulunur.
- **Tamamlayıcılık Kuralı:** Yatay komşular `(r, c).right === -(r, c+1).left` ve dikey komşular `(r, c).bottom === -(r+1, c).top` koşulunu her zaman sağlar.

### 3.2. Assetsiz Dinamik Skia Path & Maskeleme
- Harici PNG maske kullanılmaz; her parça için `u = 0.5` eksenine göre **tam simetrik 4 segmentli Kübik Bezier eğrileri** (`Skia.PathBuilder` → `cubicTo`) ile dinamik native `SkPath` üretilir.
- **Fotoğraf Modu:** Seçilen fotoğraf `expo-image-manipulator` ile 1:1 merkez kırpma ve maks. `1024×1024 px` boyutlandırma sonrası `useImage` ile GPU'ya tek seferde yüklenir; her parça kendi `SkPath` maskesiyle kırpılır (`<Group clip={path}>`).
- **Hızlı Test Modu:** Harici asset olmadan tüm ızgara boyunca kesintisiz akan 2D renk geçişli ve geometrik halkalı Skia çizimi aynı `SkPath` ile kırpılır; temel hücre merkezinde okunaklı numara etiketi (`1..N²`) gösterilir.
- **Derinlik ve Kontur:** Her parça içine ince iç gölge (`<Shadow inner shadowOnly />`) ve kenar hattına net kontur (`stroke`) eklenir.
- **Çıkıntı Payı & Snap Merkezi:** Çıkıntılar (+%22) nedeniyle bağımsız parça tuvali her yönden simetrik +%25 dolguyla (`tileSize × 1.5`) çizilir; böylece temel ızgara hücresinin merkezi daima tuvalin tam ortasındadır ve Snap hesaplaması çıkıntılardan tamamen bağımsız olarak temel hücre merkezine göre yapılır.
- **10×10 Performans:** Tüm oyun tahtası tek bir Skia `<Canvas>` içinde çizilir; tüm iç yapboz kılavuz hatları tek bir birleşik `SkPath` ile tek draw call'da işlenir.

---

## 4. Oynanış, Hareket (Gesture) ve Manyetik Snap Mekaniği

### 4.1. Sürükle-Bırak ve Scroll Çakışması Çözümü
Alt havuz yatay kaydırılabilir olduğu için parça tutma ile havuzu kaydırma hareketlerinin çakışmaması kritik öneme sahiptir:
- **Yatay hareket** → Parça Havuzunu (`FlatList` / `ScrollView`) akıcı şekilde kaydırır.
- **Yukarı çekme veya kısa basılı tutma sonrası sürükleme** → Parçayı havuzdan koparır ve ekranın en üstündeki `DragOverlay` katmanında `react-native-reanimated` `SharedValue` koordinatlarıyla 60fps+ hızda parmağı takip ettirir.
- **Parmak Ofseti (Touch Ergonomics):** Sürüklenen parça parmağın altında gizlenmemesi için dikey eksende hafifçe yukarı kaydırılır (`-24 pt` ila `-36 pt`, zorluğa göre uyarlanmış) ve sürüklerken tahtanın o anki zoom seviyesindeki gerçek hedef hücre boyutuna ölçeklenir.

### 4.2. Tahta Zoom & Pan (10×10 Modu İçin Ergonomi)
- `Gesture.Simultaneous(pinchGesture, panGesture)` ile:
  - **Ölçek aralığı:** `1.0x` (tam tahta) – `3.5x` (`10×10` modda her bir hücre ~110 pt genişliğe ulaşır, parmakla yerleştirme son derece rahat olur).
  - **Sınır Kilidi (Clamping):** Tahta hiçbir zaman ekran dışına kaybolmaz; `translateX` ve `translateY` değerleri mevcut `scale` oranına göre güvenli sınırlarda tutulur.
  - **Hızlı Sıfırlama:** Çift dokunuş (`Gesture.Tap().numberOfTaps(2)`) veya HUD'daki `1x` sıfırlama butonu tahtayı yay animasyonuyla merkeze alır.

### 4.3. Manyetik Snap Matematiği
Parça bırakıldığı anda ekran koordinatı `(dropX, dropY)` tahta-içi koordinata dönüştürülür:

1. Tahtanın ekrandaki merkez koordinatı `(boardCenterX, boardCenterY)` ve aktif dönüşümü `(scale, panX, panY)` alınır.
2. Bırakılan parçanın tahta-içi (ölçeklenmemiş) merkez koordinatı hesaplanır:
   $$localX = \frac{dropX - boardCenterX - panX}{scale} + \frac{boardSize}{2}$$
   $$localY = \frac{dropY - boardCenterY - panY}{scale} + \frac{boardSize}{2}$$
3. Parçanın doğru hedef hücresinin `(row, col)` merkezi hesaplanır:
   $$targetX = (col + 0.5) \times tileSize, \quad targetY = (row + 0.5) \times tileSize$$
4. Öklid mesafesi kontrol edilir:
   $$d = \sqrt{(localX - targetX)^2 + (localY - targetY)^2}$$
   - **Snap Koşulu:** $d \le tileSize \times 0.25$ (**%25 tolerans**).
   - **Başarılı Snap:** Parça hedef hücreye manyetik olarak oturur ve kilitlenir (`placed = true`), havuzdan kaldırılır, kısa haptik titreşim (`Haptics.ImpactFeedbackStyle.Medium`) tetiklenir, ilerleme sayacı artar.
   - **Başarısız Bırakma:** Parça kısa geri bildirimle havuzdaki yerine döner.

---

## 5. Arayüz Detayları ve Oyun Sonu

- **İlerleme Göstergesi:** Üst barda `"14 / 100 Parça"` metni ve yüzdelik dolan ince bar.
- **Önizleme (Orijinal Resmi Göster):**
  - Üst bardaki göz ikonlu **"Önizleme"** butonuna dokunulduğunda tahta üzerinde orijinal 1:1 görsel (veya Hızlı Test tam ızgarası) net bir katman olarak görünür; tekrar dokunulduğunda kapanır.
- **Kronometre:** İlk parçaya dokunulduğunda (veya oyun başladığında) başlar, son parça yerine kilitlendiğinde durur (`MM:SS`).
- **Tebrik Ekranı (Completion Modal):**
  - Son parça oturduğunda `Haptics.NotificationFeedbackType.Success` titreşimi.
  - Kutlama kartı: Tamamlanan görselin küçük önizlemesi, **Zorluk**, **Süre (`MM:SS`)**, **Hamle Sayısı**, **"Aynı Görselle Tekrar Oyna"** ve **"Yeni Oyun"** aksiyonları.

---

## 6. Teknik Mimari ve Dosya Yapısı

### 6.1. Paket Bağımlılıkları (Tümü Expo SDK 58 & Expo Go Uyumlu)
- Mevcut: `expo` (`~58.1.1`), `expo-image-picker` (`~58.0.10`), `expo-status-bar`, `react` (`19.3.0`), `react-native` (`0.88.1`)
- Eklenecek (`npx expo install` ile):
  - `expo-router`, `react-native-screens`, `react-native-safe-area-context`, `expo-linking`, `expo-constants` (Expo Router altyapısı)
  - `react-native-gesture-handler`, `react-native-reanimated`, `react-native-worklets` (60fps+ sürükle-bırak & pinch/pan)
  - `expo-image-manipulator` (1:1 kırpma ve 1024px performans ölçekleme)
  - `expo-haptics` (Snap & tamamlama dokunsal geri bildirimi)
  - `@expo/vector-icons` (Assetsiz ikon seti)

### 6.2. Klasör Yapısı

```text
puzzle-shot/
├── docs/
│   └── GDD.md                          # Bu tasarım dokümanı
├── src/
│   ├── app/                            # Expo Router ekranları
│   │   ├── _layout.tsx                 # GestureHandlerRootView + SafeArea + Stack
│   │   ├── index.tsx                   # Başlangıç ekranı (Zorluk + 3 kaynak seçimi)
│   │   └── game.tsx                    # Ana oyun ekranı (HUD + Board + Tray + Modal)
│   ├── components/
│   │   ├── PuzzleTileContent.tsx       # Fotoğraf dilimi veya prosedürel renkli/numaralı karo (React.memo)
│   │   ├── PuzzleBoard.tsx             # Pinch-to-zoom & Pan destekli 1:1 tahta + hedef hücreler
│   │   ├── PieceTray.tsx               # Yatay kaydırılabilir, sürükleme başlatan parça havuzu
│   │   ├── DragOverlay.tsx             # Sürüklenen parçayı 60fps UI thread'de taşıyan katman
│   │   ├── GameHud.tsx                 # İlerleme ("14 / 100 Parça"), süre, önizleme, zoom reset
│   │   └── VictoryModal.tsx            # Oyun bitiş tebrik ve süre/istatistik ekranı
│   ├── state/
│   │   └── gameStore.ts                # Oyun oturumu durumu (seçili görsel URI / mod / zorluk)
│   ├── types/
│   │   └── puzzle.ts                   # GridSize, PuzzleSource, PuzzlePiece, BoardTransform tipleri
│   └── utils/
│       ├── puzzleLogic.ts              # Parça üretimi, Fisher-Yates karıştırma, snap koordinat matematiği
│       ├── proceduralTile.ts           # Prosedürel 2D gradyan renk ve geometrik stil hesaplayıcı
│       └── imagePrep.ts                # expo-image-picker izin yönetimi & 1:1 kırpma/ölçekleme
├── app.json                            # Expo Router plugin & scheme konfigürasyonu
└── package.json
```

---

## 7. Performans ve Kalite Kontrol Kriterleri (Test Fazı)

1. **TypeScript:** `npx tsc --noEmit` sıfır hata (`strict: true`).
2. **Lint / Expo Sağlık:** `npx expo lint` (varsa) ve `npx expo-doctor` temiz.
3. **10×10 (100 Parça) Performans Kontrolü:**
   - Tahta üzerindeki yerleşik parçalar ve havuzdaki parçalar `React.memo` ile sarılır.
   - Sürükleme, pinch ve pan sırasında React state güncellenmez (tamamen Reanimated `SharedValue` + UI thread).
   - Havuzda `FlatList` sanallaştırması ve `getItemLayout` kullanılır.
   - Birim/mantık kontrolü: `puzzleLogic.ts` içindeki koordinat dönüşümü, %25 snap toleransı sınır değerleri ve 3×3 / 5×5 / 10×10 parça sayıları doğrulanır.

---

## Onay

Bu tasarım dokümanını (`docs/GDD.md`) inceleyip onayladığınızda **Mimar** rolüne geçerek paket kurulumunu, Expo Router yapısını ve çalışan oyun iskeletini kodlayacak; ardından **Test** rolüyle TypeScript, mantık ve 10×10 performans doğrulamasını tamamlayacağım. Değiştirmek veya eklemek istediğiniz bir detay var mı?
