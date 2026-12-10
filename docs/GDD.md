# Puzzle Shot — Oyun Tasarım Dokümanı (GDD)

> **Durum:** Onay Bekliyor (Game Designer Fazı — v2: İki Modlu Ana Sayfa, 100 Seviye & 3×6 Dikey Jigsaw)  
> **Platform:** iOS & Android (Expo SDK 58 / React Native 0.88 — %100 Expo Go uyumlu)  
> **Yönlendirme:** Dikey (Portrait) mobil öncelikli tasarım  
> **Görsel & Asset Politikası:** Başlangıçta sıfır kırık asset bağımlılığı; seviye görselleri `/images` klasörü ve statik `src/constants/levelImages.ts` eşlemesi üzerinden yönetilir, henüz yüklenmemiş seviyeler seviyeye özgü prosedürel Skia desenine otomatik düşer.

---

## 1. Oyun Özeti ve İki Ana Mod

**Puzzle Shot**, klasik birbirine geçmeli (interlocking) Jigsaw deneyimini iki ana oyun modunda sunar:

1. **Seviyeler (Campaign Mode):**
   - 1'den 100'e kadar numaralandırılmış kademeli yapboz yolculuğu.
   - Her seviye **3 Sütun × 6 Satır (18 parça, `1:2` dikey oran)** klasik Jigsaw yapısındadır.
   - Seviye 1 açık başlar; bir seviye tamamlandıkça bir sonraki seviye otomatik açılır ve ilerleme cihazda (`AsyncStorage`) kalıcı olarak saklanır.
2. **Serbest Mod (Custom Puzzle):**
   - Kullanıcının galerisinden seçtiği, kamerayla çektiği veya prosedürel Hızlı Test ızgarasından ürettiği `1:1` kare yapbozlar.
   - Ölçeklenebilir zorluk seçenekleri: **Kolay (`3×3` – 9 parça)**, **Orta (`5×5` – 25 parça)** ve **Zor (`10×10` – 100 parça)**.

---

## 2. Kullanıcı Akışı ve Ekranlar (Expo Router Mimarisi)

Navigasyon `AGENTS.md` kurallarına uygun olarak **Expo Router** (`src/app/`) ile kurulur:

```mermaid
flowchart TD
    Home["Ana Sayfa (src/app/index.tsx)<br/>2 Ana Mod Seçimi"]
    Home -->|Seviyeler| Levels["Seviye Haritası (src/app/levels.tsx)<br/>1..100 Kaydırılabilir Izgara"]
    Home -->|Serbest Mod| Custom["Serbest Mod (src/app/custom.tsx)<br/>Zorluk (3x3, 5x5, 10x10) + 3 Kaynak"]

    Levels -->|Açık Seviye Seçimi| Game["Oyun Ekranı (src/app/game.tsx)<br/>Campaign: 3×6 (18 Parça, 1:2)<br/>Custom: N×N (1:1)"]
    Custom -->|Galeri / Kamera / Hızlı Test| Game

    Game -->|Seviye Bitti| WinLevel["Seviye Tamamlandı Modalı<br/>Sonraki Seviye açılır + AsyncStorage kayıt"]
    WinLevel -->|Sonraki Seviye| Game
    WinLevel -->|Ana Sayfa| Home

    Game -->|Serbest Mod Bitti| WinCustom["Tebrik Modalı<br/>Tekrar Oyna / Ana Sayfa"]
    WinCustom -->|Tekrar Oyna| Game
    WinCustom -->|Ana Sayfa| Home
```

### 2.1. Ana Sayfa (`src/app/index.tsx`)
- Kodla çizilmiş minimal **Puzzle Shot** logosu ve karşılama başlığı.
- İki büyük ana mod kartı:
  1. **Seviyeler (Campaign Mode):** Toplam ilerleme özeti (`örn: 12 / 100 Tamamlandı`), ince ilerleme çubuğu ve "Kaldığın Yerden Devam Et (Seviye X)" bilgisiyle `/levels` ekranına gider.
  2. **Serbest Mod (Custom Puzzle):** "Kendi fotoğrafınla 3×3, 5×5 veya 10×10 yapboz oluştur" açıklamasıyla `/custom` ekranına gider.

### 2.2. Seviye Haritası (`src/app/levels.tsx`)
- 1'den 100'e kadar numaralandırılmış, 4 sütunlu (`numColumns={4}`), sanallaştırılmış kaydırılabilir `FlatList` ızgarası (`getItemLayout` ile akıcı 60fps kaydırma).
- Üst barda geri butonu, `"Seviyeler"` başlığı ve `"X / 100 Tamamlandı"` sayacı.
- Her seviye kartının 3 durumu:
  - **Tamamlandı (`completed`):** Yeşil onay ikonu + en iyi süre (`MM:SS`) rozeti; tekrar oynanabilir.
  - **Açık / Sıradaki (`unlocked`):** Vurgulu mavi/amber çerçeve; dokunulduğunda `3×6` Seviye Modu oyunu başlar.
  - **Kilitli (`locked`):** Kilit ikonu + soluk görünüm; önceki seviye tamamlanmadan açılamaz.
- **Kalıcı Depolama (`@react-native-async-storage/async-storage`):**
  - `src/state/levelProgressStore.ts` üzerinden `unlockedUpTo` (varsayılan: `1`), `completedLevels` ve `bestTimes` cihaz hafızasında tutulur.

### 2.3. Serbest Mod Ekranı (`src/app/custom.tsx`)
- Mevcut zorluk seçici (`3×3`, `5×5`, `10×10`) ve 3 görsel kaynağı (**Galeriden Seç**, **Kamerayla Çek**, **Hızlı Test**).
- Galeri/kamera izni reddedildiğinde kullanıcıyı engellemeden prosedürel Hızlı Test ızgarasıyla hemen oyuna başlar.

### 2.4. Oyun Ekranı (`src/app/game.tsx`)
Her iki modu da (`campaign` ve `custom`) ortak, performanslı Skia motoruyla çalıştırır:

| Bölge | İçerik | Etkileşim |
| :--- | :--- | :--- |
| **Üst HUD** | Geri butonu, Mod/Seviye başlığı (örn. `Seviye 4`), İlerleme (`6 / 18 Parça` veya `14 / 100 Parça`), Kronometre (`01:24`), **Önizleme** butonu, Zoom sıfırlama (`2.1x ↺`) | Tek dokunuş; Önizleme aç/kapat |
| **Orta Oyun Tahtası (Board)** | Campaign'de **`1:2` dikey (`3×6`)**, Custom'da **`1:1` kare (`N×N`)** tek Skia `<Canvas>` hedef tahta | Pinch-to-Zoom (`1.0x – 3.5x`), Pan (sınır kilitli), çift dokunuşla sıfırlama |
| **Alt Parça Havuzu (Piece Tray)** | Yerleştirilmemiş klasik Jigsaw parçalarının Fisher-Yates ile karıştırılmış yatay kaydırılabilir listesi | Yatay kaydırma; yukarı çekerek sürükleme |

---

## 3. 100 Seviye Görsel Yönetimi (`/images` ve Metro-Güvenli Mapping)

React Native / Metro Bundler derleme zamanında statik analiz yaptığı için dinamik `require(\`../../images/level-${n}.png\`)` çağrılarını desteklemez ve klasörde henüz olmayan bir dosyaya yapılan `require` derlemeyi kırar.

Bu kurala %100 uyumlu, çökme riski olmayan mimari:
1. **Klasör Yapısı:** Proje kök dizininde `/images` klasörü oluşturulur (`images/README.md` ile adlandırma rehberi: `level-1.png` ... `level-100.png` veya `.jpg` / `.webp`).
2. **Statik Eşleme Dosyası (`src/constants/levelImages.ts`):**
   - `LEVEL_IMAGE_MAP: Partial<Record<number, ImageRequireSource>>` yapısında tanımlanır.
   - Başlangıçta eksik dosyalardan kaynaklı build hatası olmaması için eşleme güvenle boş başlar; her seviye (`1..100`) için yoruma alınmış net kullanım örneği içerir.
   - `getLevelPuzzleSource(levelId: number): PuzzleSource`:
     - Eşlemede statik `require(...)` görseli tanımlıysa `{ kind: 'asset', asset: source }` döndürür (Skia `useImage(asset)` doğrudan Metro asset ID'sini GPU'ya yükler).
     - Görsel henüz eklenmemişse otomatik olarak `{ kind: 'procedural', seed: levelId }` döner; her seviye `levelId` tohumuna göre kendine özgü renk paleti ve geometrik desen varyasyonuyla anında oynanır.
3. **Tek Komutlu Otomatik Senkronizasyon (`scripts/sync-level-images.mjs`):**
   - Kullanıcı `/images` klasörüne istediği kadar `level-1.png` ... `level-100.jpg` ekledikten sonra `npm run sync:levels` çalıştırdığında, sadece **gerçekten diskte mevcut olan** dosyalar için statik `require(...)` satırları `src/constants/levelImages.ts` içine otomatik yazılır. Böylece hem 100 satırı elle düzenleme zahmeti kalkar hem de eksik dosya yüzünden build asla kırılmaz.

---

## 4. Genelleştirilmiş Dikdörtgen (`cols × rows`) Jigsaw & Skia Motoru

### 4.1. Izgara Boyutları ve Oranlar
- `GridDimensions = { cols: number; rows: number }`:
  - **Seviye Modu (Campaign):** `cols = 3`, `rows = 6` → **18 parça**, her parça temel olarak kare (`tileSize × tileSize`), tahta oranı **`3:6` (`1:2` dikey)**.
  - **Serbest Mod (Custom):** `3×3` (9), `5×5` (25), `10×10` (100) → **`1:1` kare**.
- **Responsive Tahta Ölçümü:**
  - `tileSize = Math.floor(Math.min(maxAvailableWidth / cols, maxAvailableHeight / rows))`
  - `boardWidth = cols * tileSize`, `boardHeight = rows * tileSize`
  - Görsel (fotoğraf veya seviye asset'i) Skia `<SkiaImage x={artX} y={artY} width={boardWidth} height={boardHeight} fit="cover" />` ile `1:2` (veya `1:1`) tahta oranına en-boy oranı bozulmadan merkezden kırpılarak (cover) yerleştirilir.

### 4.2. Kenar Matrisi (Edge Matrix) & Kübik Bezier Eğrileri
- Her parçanın 4 kenarı (`top`, `right`, `bottom`, `left`) için `0` (Flat — sadece dış çerçeve), `+1` (Tab — dışa %22 yuvarlak kulakçık) ve `-1` (Blank — içe yuva) üretilir.
- `generateEdgeMatrix(cols, rows)`:
  - Yatay iç sınırlar: `(rows - 1) × cols` (`3×6` modda 15 yatay iç sınır)
  - Dikey iç sınırlar: `rows × (cols - 1)` (`3×6` modda 12 dikey iç sınır)
  - Komşu iki parçanın ortak kenarı daima zıttır (`+1 ↔ -1`).
- Tam simetrik 4 segmentli Kübik Bezier eğrileri (`Skia.PathBuilder.Make()` → `cubicTo`) ile her parça `clipPath` maskesi, iç gölge (`<Shadow inner shadowOnly />`) ve net `stroke` ile çizilir.

### 4.3. Manyetik Snap (%25) ve Çıkıntı Merkezi Kuralı
- Bağımsız parçalar (`PieceTray`, `DragOverlay`) her yönden simetrik `+%25` çıkıntı dolgusuyla (`tileSize × 1.5`) çizilir; bu sayede **temel ızgara hücresinin merkezi** çıkıntılardan bağımsız olarak daima tuvalin tam ortasındadır.
- Dikdörtgen tahta dönüşümü:
  $$localX = \frac{dropX - (pageX + boardWidth/2) - translateX}{scale} + \frac{boardWidth}{2}$$
  $$localY = \frac{dropY - (pageY + boardHeight/2) - translateY}{scale} + \frac{boardHeight}{2}$$
- Hedef temel hücre merkezi `((col + 0.5) * tileSize, (row + 0.5) * tileSize)` ile Öklid mesafesi `<= tileSize × 0.25` olduğunda parça manyetik olarak yerine kilitlenir.
- Pan sınır kilidi `boardWidth` ve `boardHeight` için ayrı ayrı hesaplanır (`maxOffsetX = ((scale - 1) * boardWidth) / 2`, `maxOffsetY = ((scale - 1) * boardHeight) / 2`).

---

## 5. Oyun Sonu (VictoryModal) Davranışı

- **Seviye Modu Tamamlandığında:**
  - İlgili seviye `AsyncStorage`'a tamamlandı olarak kaydedilir ve bir sonraki seviye (`levelId + 1 <= 100`) anında açılır.
  - Kutlama kartında `"Seviye X Tamamlandı!"`, süre, hamle bilgisi ve şu aksiyonlar yer alır:
    - **"Sonraki Seviye"** (Seviye 100 değilse doğrudan `levelId + 1` oyununu başlatır)
    - **"Ana Sayfa"** (Ana Sayfaya döner)
    - *(İkincil)* **"Tekrar Oyna"**
- **Serbest Mod Tamamlandığında:**
  - **"Tekrar Oyna"** ve **"Ana Sayfa"** butonları sunulur.

---

## 6. Teknik Mimari ve Dosya Yapısı

### 6.1. Eklenecek Paket (Expo Go SDK 58 Uyumlu)
- `@react-native-async-storage/async-storage` (`2.2.0` — SDK 58 Expo Go dahili modülü)

### 6.2. Güncel Klasör Yapısı

```text
puzzle-shot/
├── images/
│   └── README.md                       # level-1.png .. level-100.png yükleme rehberi
├── scripts/
│   └── sync-level-images.mjs           # /images içindeki mevcut görselleri levelImages.ts'e bağlayan araç
├── docs/
│   └── GDD.md                          # Bu tasarım dokümanı
├── src/
│   ├── app/
│   │   ├── _layout.tsx                 # GestureHandlerRootView + SafeArea + Stack + Progress yükleyici
│   │   ├── index.tsx                   # Ana Sayfa (Seviyeler & Serbest Mod seçimi)
│   │   ├── levels.tsx                  # 1..100 Seviye Haritası (kilit/açık/tamamlandı durumu)
│   │   ├── custom.tsx                  # Serbest Mod (3x3, 5x5, 10x10 + Galeri/Kamera/Hızlı Test)
│   │   └── game.tsx                    # Ortak Oyun Ekranı (Campaign 3x6 & Custom NxN)
│   ├── constants/
│   │   └── levelImages.ts              # Metro-güvenli statik seviye görseli eşlemesi + fallback
│   ├── components/
│   │   ├── SkiaJigsawArtwork.tsx       # Dikdörtgen (boardWidth×boardHeight) destekli Skia clip + gölge + desen
│   │   ├── JigsawPieceView.tsx         # Çıkıntı dolgulu tekil Skia parça görünümü
│   │   ├── PuzzleBoard.tsx             # Dikdörtgen & kare uyumlu tek Canvas Skia tahta (Pinch/Pan)
│   │   ├── PieceTray.tsx               # Sanallaştırılmış yatay parça havuzu
│   │   ├── DragOverlay.tsx             # 60fps UI-thread sürükleme katmanı
│   │   ├── GameHud.tsx                 # Seviye/Mod başlığı, ilerleme, süre, önizleme, zoom reset
│   │   └── VictoryModal.tsx            # Campaign ("Sonraki Seviye" / "Ana Sayfa") & Custom bitiş ekranı
│   ├── state/
│   │   ├── gameStore.ts                # Aktif oyun oturumu (mode, levelId, cols, rows, source)
│   │   └── levelProgressStore.ts       # AsyncStorage destekli 100 seviye ilerleme deposu
│   ├── types/
│   │   └── puzzle.ts                   # GameMode, GridDimensions, PuzzleSource (asset/image/procedural)
│   └── utils/
│       ├── jigsawPath.ts               # Dikdörtgen (cols×rows) Edge Matrix & simetrik Kübik Bezier
│       ├── skiaJigsawPath.ts           # Native SkPath & birleşik tahta kılavuz üreticisi
│       ├── puzzleLogic.ts              # Dikdörtgen tahta Snap, clamping ve parça üretimi
│       └── imagePrep.ts                # Galeri/kamera izin & 1:1 kırpma yardımcısı
└── package.json
```

---

## 7. QA Test ve Kalite Kontrol Kriterleri

1. **TypeScript (`npx tsc --noEmit`):** Sıfır hata (`strict: true`).
2. **Metro / Hermes Bundle (`npx expo export --platform ios`):** `/images` klasörü henüz boşken bile sıfır `require` / bundler hatası.
3. **3×6 Dikdörtgen Jigsaw & Seviye Matematiği Testleri:**
   - `3×6` (18 parça) kenar matrisi: tüm dış sınırlar `0`, tüm 15 yatay + 12 dikey iç kenar birebir zıt (`+1 ↔ -1`), Kübik Bezier dikiş hatası `< 1e-12 px`.
   - `1:2` dikey tahtada `1x` ve `2.5x` zoom + dikey/yatay pan altında `%25` Snap doğrulaması.
   - Seviye ilerleme mantığı: 1. seviye açık başlar, `k` tamamlandığında `k+1` açılır, `100` tamamlandığında sınır taşmaz.

---

## Onay

Güncellenen [GDD.md](file:///Users/berkay/puzzle-shot/docs/GDD.md) tasarımını onaylıyor musunuz? Onayladığınızda **Game Architect** rolüyle `@react-native-async-storage/async-storage` kurulumunu, iki modlu Ana Sayfayı, 100 seviyeli haritayı, `/images` + `src/constants/levelImages.ts` yapısını ve `3×6` dikey Jigsaw motorunu kodlayıp **QA Tester** rolüyle doğrulayacağım.
