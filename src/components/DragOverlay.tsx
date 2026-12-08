import type { SkImage } from '@shopify/react-native-skia';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import type { GridSize, PuzzlePiece, PuzzleSource } from '../types/puzzle';
import { getPaddedPieceCanvasMetrics } from '../utils/jigsawPath';
import { JigsawPieceView } from './JigsawPieceView';

interface DragOverlayProps {
  piece: PuzzlePiece | null;
  source: PuzzleSource;
  skImage: SkImage | null;
  gridSize: GridSize;
  tileSize: number;
  dragX: SharedValue<number>;
  dragY: SharedValue<number>;
  isDragging: SharedValue<boolean>;
  boardScale: SharedValue<number>;
}

const BASE_DRAG_TILE_SIZE = 68;
const DRAG_METRICS = getPaddedPieceCanvasMetrics(BASE_DRAG_TILE_SIZE);
const BASE_DRAG_CANVAS_SIZE = DRAG_METRICS.canvasSize; // 102pt (temel hücre merkezi daima 51, 51)

const DragOverlayComponent: React.FC<DragOverlayProps> = ({
  piece,
  source,
  skImage,
  gridSize,
  tileSize,
  dragX,
  dragY,
  isDragging,
  boardScale,
}) => {
  const animatedStyle = useAnimatedStyle(() => {
    if (!isDragging.value) {
      return {
        opacity: 0,
        transform: [{ translateX: -9999 }, { translateY: -9999 }],
      };
    }

    // Temel ızgara karesini tahtanın mevcut zoom ölçeğindeki hedef hücre boyutuna eşle.
    // JigsawPieceView simetrik %25 çıkıntı dolgusu kullandığından temel hücre merkezi
    // çıkıntılardan bağımsız olarak her zaman (dragX, dragY) koordinatında kalır.
    const targetBaseTileVisualSize = Math.max(36, tileSize * boardScale.value);
    const visualScale = targetBaseTileVisualSize / BASE_DRAG_TILE_SIZE;

    return {
      opacity: 1,
      transform: [
        { translateX: dragX.value - BASE_DRAG_CANVAS_SIZE / 2 },
        { translateY: dragY.value - BASE_DRAG_CANVAS_SIZE / 2 },
        { scale: visualScale },
      ],
    };
  }, [tileSize]);

  if (!piece) {
    return null;
  }

  return (
    <View pointerEvents="none" style={styles.overlayRoot}>
      <Animated.View style={[styles.floatingTile, animatedStyle]}>
        <JigsawPieceView
          piece={piece}
          source={source}
          skImage={skImage}
          gridSize={gridSize}
          baseTileSize={BASE_DRAG_TILE_SIZE}
          elevated
          highlighted
        />
      </Animated.View>
    </View>
  );
};

export const DragOverlay = React.memo(DragOverlayComponent);

const styles = StyleSheet.create({
  overlayRoot: {
    ...StyleSheet.absoluteFill,
    zIndex: 100,
    elevation: 20,
  },
  floatingTile: {
    position: 'absolute',
    width: BASE_DRAG_CANVAS_SIZE,
    height: BASE_DRAG_CANVAS_SIZE,
  },
});
