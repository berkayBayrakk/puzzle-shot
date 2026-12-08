import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type {
  BoardMetrics,
  GridSize,
  PuzzlePiece,
  PuzzleSource,
} from '../types/puzzle';
import {
  clampBoardScale,
  clampBoardTranslation,
} from '../utils/puzzleLogic';
import { PuzzleTileContent } from './PuzzleTileContent';

interface PuzzleBoardProps {
  boardSize: number;
  gridSize: GridSize;
  source: PuzzleSource;
  placedPieces: readonly PuzzlePiece[];
  lastSnappedId: string | null;
  showPreview: boolean;
  boardScale: SharedValue<number>;
  boardTranslateX: SharedValue<number>;
  boardTranslateY: SharedValue<number>;
  onBoardMetricsChange: (metrics: BoardMetrics) => void;
  onScaleDisplayChange: (scale: number) => void;
}

interface PlacedPieceCellProps {
  piece: PuzzlePiece;
  source: PuzzleSource;
  gridSize: GridSize;
  tileSize: number;
  isHighlighted: boolean;
}

const PlacedPieceCell = React.memo<PlacedPieceCellProps>(
  ({ piece, source, gridSize, tileSize, isHighlighted }) => {
    return (
      <View
        style={[
          styles.placedPiece,
          {
            width: tileSize,
            height: tileSize,
            left: piece.col * tileSize,
            top: piece.row * tileSize,
          },
          isHighlighted && styles.highlightedPiece,
        ]}
      >
        <PuzzleTileContent
          source={source}
          row={piece.row}
          col={piece.col}
          gridSize={gridSize}
          tileSize={tileSize}
        />
      </View>
    );
  }
);

const ProceduralFullPreview = React.memo<{
  gridSize: GridSize;
  boardSize: number;
}>(({ gridSize, boardSize }) => {
  const tileSize = boardSize / gridSize;
  const cells = useMemo(() => {
    const items: { key: string; row: number; col: number }[] = [];
    for (let row = 0; row < gridSize; row += 1) {
      for (let col = 0; col < gridSize; col += 1) {
        items.push({ key: `${row}-${col}`, row, col });
      }
    }
    return items;
  }, [gridSize]);

  return (
    <View style={[styles.previewGrid, { width: boardSize, height: boardSize }]}>
      {cells.map((cell) => (
        <PuzzleTileContent
          key={cell.key}
          source={{ kind: 'procedural' }}
          row={cell.row}
          col={cell.col}
          gridSize={gridSize}
          tileSize={tileSize}
        />
      ))}
    </View>
  );
});

const PuzzleBoardComponent: React.FC<PuzzleBoardProps> = ({
  boardSize,
  gridSize,
  source,
  placedPieces,
  lastSnappedId,
  showPreview,
  boardScale,
  boardTranslateX,
  boardTranslateY,
  onBoardMetricsChange,
  onScaleDisplayChange,
}) => {
  const frameRef = useRef<React.ComponentRef<typeof View>>(null);
  const tileSize = boardSize / gridSize;

  const savedScale = useSharedValue(1);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const measureBoard = useCallback(() => {
    frameRef.current?.measureInWindow((x, y, width) => {
      if (width > 0) {
        onBoardMetricsChange({
          boardSize,
          tileSize: boardSize / gridSize,
          pageX: x,
          pageY: y,
        });
      }
    });
  }, [boardSize, gridSize, onBoardMetricsChange]);

  useEffect(() => {
    const timer = setTimeout(measureBoard, 60);
    return () => clearTimeout(timer);
  }, [measureBoard]);

  const pinchGesture = usePinchGesture({
    onActivate: () => {
      'worklet';
      savedScale.value = boardScale.value;
    },
    onUpdate: (event) => {
      'worklet';
      const nextScale = clampBoardScale(savedScale.value * event.scale);
      boardScale.value = nextScale;
      boardTranslateX.value = clampBoardTranslation(
        boardTranslateX.value,
        nextScale,
        boardSize
      );
      boardTranslateY.value = clampBoardTranslation(
        boardTranslateY.value,
        nextScale,
        boardSize
      );
    },
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(onScaleDisplayChange, boardScale.value);
    },
  });

  const panGesture = usePanGesture({
    minDistance: 4,
    onActivate: () => {
      'worklet';
      savedTranslateX.value = boardTranslateX.value;
      savedTranslateY.value = boardTranslateY.value;
    },
    onUpdate: (event) => {
      'worklet';
      if (boardScale.value <= 1.01) {
        return;
      }
      boardTranslateX.value = clampBoardTranslation(
        savedTranslateX.value + event.translationX,
        boardScale.value,
        boardSize
      );
      boardTranslateY.value = clampBoardTranslation(
        savedTranslateY.value + event.translationY,
        boardScale.value,
        boardSize
      );
    },
  });

  const doubleTapGesture = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      'worklet';
      boardScale.value = withSpring(1, { damping: 20, stiffness: 220 });
      boardTranslateX.value = withSpring(0, { damping: 20, stiffness: 220 });
      boardTranslateY.value = withSpring(0, { damping: 20, stiffness: 220 });
      scheduleOnRN(onScaleDisplayChange, 1);
    },
  });

  const composedGesture = useSimultaneousGestures(
    pinchGesture,
    panGesture,
    doubleTapGesture
  );

  const animatedBoardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: boardTranslateX.value },
      { translateY: boardTranslateY.value },
      { scale: boardScale.value },
    ],
  }));

  // 10x10 modda 100 yerine sadece 18 ince çizgi çizerek hafif performans sağlar.
  const gridLineIndices = useMemo(() => {
    const indices: number[] = [];
    for (let i = 1; i < gridSize; i += 1) {
      indices.push(i);
    }
    return indices;
  }, [gridSize]);

  return (
    <View
      ref={frameRef}
      onLayout={measureBoard}
      style={[
        styles.boardViewport,
        { width: boardSize, height: boardSize },
      ]}
    >
      <GestureDetector gesture={composedGesture}>
        <Animated.View
          style={[
            styles.boardSurface,
            { width: boardSize, height: boardSize },
            animatedBoardStyle,
          ]}
        >
          {/* Kılavuz ızgara çizgileri */}
          <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            {gridLineIndices.map((i) => (
              <React.Fragment key={i}>
                <View
                  style={[
                    styles.verticalLine,
                    { left: i * tileSize, height: boardSize },
                  ]}
                />
                <View
                  style={[
                    styles.horizontalLine,
                    { top: i * tileSize, width: boardSize },
                  ]}
                />
              </React.Fragment>
            ))}
          </View>

          {/* Kilitlenmiş (Snap edilmiş) parçalar */}
          {placedPieces.map((piece) => (
            <PlacedPieceCell
              key={piece.id}
              piece={piece}
              source={source}
              gridSize={gridSize}
              tileSize={tileSize}
              isHighlighted={piece.id === lastSnappedId}
            />
          ))}

          {/* Önizleme katmanı (Orijinal Resmi Göster) */}
          {showPreview && (
            <View pointerEvents="none" style={styles.previewOverlay}>
              {source.kind === 'image' ? (
                <Image
                  source={{ uri: source.uri }}
                  resizeMode="cover"
                  style={{ width: boardSize, height: boardSize }}
                />
              ) : (
                <ProceduralFullPreview
                  gridSize={gridSize}
                  boardSize={boardSize}
                />
              )}
              <View style={styles.previewBadge}>
                <Text style={styles.previewBadgeText}>ÖNİZLEME</Text>
              </View>
            </View>
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  );
};

export const PuzzleBoard = React.memo(PuzzleBoardComponent);

const styles = StyleSheet.create({
  boardViewport: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1E293B',
    borderWidth: 2,
    borderColor: '#334155',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 8,
  },
  boardSurface: {
    backgroundColor: '#0F172A',
    position: 'relative',
  },
  verticalLine: {
    position: 'absolute',
    top: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(148, 163, 184, 0.24)',
  },
  horizontalLine: {
    position: 'absolute',
    left: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(148, 163, 184, 0.24)',
  },
  placedPiece: {
    position: 'absolute',
  },
  highlightedPiece: {
    borderWidth: 1.5,
    borderColor: '#34D399',
  },
  previewOverlay: {
    ...StyleSheet.absoluteFill,
    opacity: 0.92,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  previewBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  previewBadgeText: {
    color: '#F8FAFC',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
});
