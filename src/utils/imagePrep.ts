import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

const MAX_SQUARE_DIMENSION = 1024;

export type ImagePickOutcome =
  | { status: 'success'; uri: string }
  | { status: 'canceled' }
  | { status: 'permission-denied'; message: string }
  | { status: 'error'; message: string };

/**
 * Seçilen fotoğrafı 1:1 kare oranında merkezden kırpar ve performans için
 * en fazla 1024x1024 çözünürlüğüne ölçekler.
 */
export async function prepareSquareImage(
  uri: string,
  width: number,
  height: number
): Promise<string> {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  const side = Math.min(safeWidth, safeHeight);
  const originX = Math.floor((safeWidth - side) / 2);
  const originY = Math.floor((safeHeight - side) / 2);

  const context = ImageManipulator.manipulate(uri);

  if (safeWidth !== safeHeight) {
    context.crop({
      originX,
      originY,
      width: side,
      height: side,
    });
  }

  if (side > MAX_SQUARE_DIMENSION) {
    context.resize({
      width: MAX_SQUARE_DIMENSION,
      height: MAX_SQUARE_DIMENSION,
    });
  }

  const rendered = await context.renderAsync();
  try {
    const saved = await rendered.saveAsync({
      compress: 0.85,
      format: SaveFormat.JPEG,
    });
    return saved.uri;
  } finally {
    rendered.release();
    context.release();
  }
}

/**
 * Kullanıcının fotoğraf galerisinden görsel seçmesini sağlar.
 * İzin reddedilirse üst katmanın Hızlı Test moduna geçmesi için permission-denied döner.
 */
export async function pickImageFromGallery(): Promise<ImagePickOutcome> {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return {
        status: 'permission-denied',
        message:
          'Galeri izni verilmediği için Hızlı Test (Hazır Renkli Izgara) ile başlatıldı.',
      };
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { status: 'canceled' };
    }

    const asset = result.assets[0];
    const squareUri = await prepareSquareImage(
      asset.uri,
      asset.width ?? MAX_SQUARE_DIMENSION,
      asset.height ?? MAX_SQUARE_DIMENSION
    );
    return { status: 'success', uri: squareUri };
  } catch {
    return {
      status: 'error',
      message:
        'Fotoğraf seçilirken bir sorun oluştu; Hızlı Test ızgarasıyla başlatıldı.',
    };
  }
}

/**
 * Kullanıcının kamerayla fotoğraf çekmesini sağlar.
 * İzin reddedilirse (veya simülatörde kamera yoksa) Hızlı Test fallback mesajı döner.
 */
export async function captureImageWithCamera(): Promise<ImagePickOutcome> {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return {
        status: 'permission-denied',
        message:
          'Kamera izni verilmediği için Hızlı Test (Hazır Renkli Izgara) ile başlatıldı.',
      };
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });

    if (result.canceled || !result.assets || result.assets.length === 0) {
      return { status: 'canceled' };
    }

    const asset = result.assets[0];
    const squareUri = await prepareSquareImage(
      asset.uri,
      asset.width ?? MAX_SQUARE_DIMENSION,
      asset.height ?? MAX_SQUARE_DIMENSION
    );
    return { status: 'success', uri: squareUri };
  } catch {
    return {
      status: 'error',
      message:
        'Kamera bu cihazda açılamadı; Hızlı Test ızgarasıyla başlatıldı.',
    };
  }
}
