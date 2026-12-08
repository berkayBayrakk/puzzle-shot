import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from 'react-native-reanimated';
import type { GridSize, PuzzlePiece, PuzzleSource } from '../types/puzzle';
import { PuzzleTileContent } from './PuzzleTileContent';

interface DragOverlayProps {
  piece: PuzzlePiece | null;
  source: PuzzleSource;
  gridSize: GridSize;
  tileSize: number;
  dragX: SharedValue<number>;
  dragY: SharedValue<number>;
  isDragging: SharedValue<boolean>;
  boardScale: SharedValue<number>;
}

const BASE_DRAG_TILE_SIZE = 72;

const DragOverlayComponent: React.FC<DragOverlayProps> = ({
  piece,
  source,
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

    // Parçayı tahtanın mevcut zoom ölçeğindeki gerçek hücre boyutuna ölçekle
    // (10x10 modda 1x'te çok küçülmemesi için min 38pt alt sınırı uygulanır).
    const targetVisualSize = Math.max(38, tileSize * boardScale.value);
    const visualScale = targetVisualSize / BASE_DRAG_TILE_SIZE;

    return {
      opacity: 1,
      transform: [
        { translateX: dragX.value - BASE_DRAG_TILE_SIZE / 2 },
        { translateY: dragY.value - BASE_DRAG_TILE_SIZE / 2 },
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
        <PuzzleTileContent
          source={source}
          row={piece.row}
          col={piece.col}
          gridSize={gridSize}
          tileSize={BASE_DRAG_TILE_SIZE}
          showBorder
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
    width: BASE_DRAG_TILE_SIZE,
    height: BASE_DRAG_TILE_SIZE,
    borderRadius: 6,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#38BDF8',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 16,
  },
});
