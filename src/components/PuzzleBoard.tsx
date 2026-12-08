import {
  Canvas,
  Image as SkiaImage,
  Path,
  Rect,
  type SkImage,
  type SkPath,
} from '@shopify/react-native-skia';
import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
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
import {
  createSkiaBoardGuidePath,
  createSkiaPiecePath,
} from '../utils/skiaJigsawPath';
import {
  SkiaJigsawPieceNode,
  SkiaProceduralArtwork,
} from './SkiaJigsawArtwork';

interface PuzzleBoardProps {
  boardSize: number;
  gridSize: GridSize;
  source: PuzzleSource;
  skImage: SkImage | null;
  allPieces: readonly PuzzlePiece[];
  placedPieces: readonly PuzzlePiece[];
  lastSnappedId: string | null;
  showPreview: boolean;
  boardScale: SharedValue<number>;
  boardTranslateX: SharedValue<number>;
  boardTranslateY: SharedValue<number>;
  onBoardMetricsChange: (metrics: BoardMetrics) => void;
  onScaleDisplayChange: (scale: number) => void;
}

const PuzzleBoardComponent: React.FC<PuzzleBoardProps> = ({
  boardSize,
  gridSize,
  source,
  skImage,
  allPieces,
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

  // Tüm tahta parçalarının Skia Path'lerini oturum başına tek seferde önceden hesapla
  const piecePathMap = useMemo(() => {
    const map = new Map<string, SkPath>();
    for (const piece of allPieces) {
      map.set(
        piece.id,
        createSkiaPiecePath(
          piece.edges,
          tileSize,
          piece.col * tileSize,
          piece.row * tileSize
        )
      );
    }
    return map;
  }, [allPieces, tileSize]);

  // Tüm iç birbirine geçmeli yapboz kılavuz hatlarını tek Skia Path olarak oluştur
  const boardGuidePath = useMemo(
    () => createSkiaBoardGuidePath(allPieces, gridSize, tileSize),
    [allPieces, gridSize, tileSize]
  );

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

  const boardNumberFontSize = Math.max(
    8,
    Math.min(18, Math.floor(tileSize * (gridSize === 10 ? 0.3 : 0.32)))
  );

  const labelsToRender =
    source.kind === 'procedural'
      ? showPreview
        ? allPieces
        : placedPieces
      : [];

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
          {/* Tek Skia Canvas: 100 parçalı modda dahi tek GPU bağlamı ile yüksek FPS */}
          <Canvas style={{ width: boardSize, height: boardSize }}>
            <Rect
              x={0}
              y={0}
              width={boardSize}
              height={boardSize}
              color="#0F172A"
            />

            {/* Boş yapboz yuvalarının birbirine geçmeli kılavuz çizgisi */}
            <Path
              path={boardGuidePath}
              style="stroke"
              strokeWidth={Math.max(0.75, tileSize * 0.018)}
              color="rgba(148, 163, 184, 0.28)"
              strokeJoin="round"
              strokeCap="round"
            />

            {/* Yerleşip kilitlenmiş klasik yapboz parçaları */}
            {!showPreview &&
              placedPieces.map((piece) => {
                const path = piecePathMap.get(piece.id);
                if (!path) return null;
                return (
                  <SkiaJigsawPieceNode
                    key={piece.id}
                    path={path}
                    source={source}
                    skImage={skImage}
                    row={piece.row}
                    col={piece.col}
                    gridSize={gridSize}
                    tileSize={tileSize}
                    originX={piece.col * tileSize}
                    originY={piece.row * tileSize}
                    highlighted={piece.id === lastSnappedId}
                  />
                );
              })}

            {/* Önizleme katmanı (Orijinal resim + yapboz kesim çizgileri) */}
            {showPreview && (
              <>
                {source.kind === 'image' && skImage ? (
                  <SkiaImage
                    image={skImage}
                    x={0}
                    y={0}
                    width={boardSize}
                    height={boardSize}
                    fit="cover"
                  />
                ) : (
                  <SkiaProceduralArtwork x={0} y={0} size={boardSize} />
                )}
                <Path
                  path={boardGuidePath}
                  style="stroke"
                  strokeWidth={Math.max(0.7, tileSize * 0.016)}
                  color="rgba(15, 23, 42, 0.35)"
                />
              </>
            )}
          </Canvas>

          {/* Prosedürel mod numara etiketleri (temel ızgara hücre merkezinde) */}
          {labelsToRender.length > 0 && (
            <View pointerEvents="none" style={StyleSheet.absoluteFill}>
              {labelsToRender.map((piece) => (
                <View
                  key={piece.id}
                  style={[
                    styles.cellNumberBox,
                    {
                      width: tileSize,
                      height: tileSize,
                      left: piece.col * tileSize,
                      top: piece.row * tileSize,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.cellNumberText,
                      { fontSize: boardNumberFontSize },
                    ]}
                    numberOfLines={1}
                  >
                    {piece.index + 1}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {showPreview && (
            <View pointerEvents="none" style={styles.previewBadge}>
              <Text style={styles.previewBadgeText}>ÖNİZLEME</Text>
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
  cellNumberBox: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellNumberText: {
    color: '#FFFFFF',
    fontWeight: '800',
    textShadowColor: 'rgba(15, 23, 42, 0.85)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  previewBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    backgroundColor: 'rgba(15, 23, 42, 0.82)',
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
