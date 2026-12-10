import {
  Canvas,
  Group,
  Image as SkiaImage,
  Path,
  Rect,
  type SkImage,
  type SkPath,
} from '@shopify/react-native-skia';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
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
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '../state/themeStore';
import type {
  BoardCluster,
  BoardMetrics,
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

interface UnlockedClusterHitBox {
  id: string;
  offsetX: number;
  offsetY: number;
  cells: { x: number; y: number }[];
}

interface PuzzleBoardProps {
  workspaceWidth: number;
  workspaceHeight: number;
  boardWidth: number;
  boardHeight: number;
  cols: number;
  rows: number;
  source: PuzzleSource;
  skImage: SkImage | null;
  allPieces: readonly PuzzlePiece[];
  clusters: readonly BoardCluster[];
  draggingClusterId: string | null;
  highlightedPieceIds: readonly string[];
  showPreview: boolean;
  boardScale: SharedValue<number>;
  boardTranslateX: SharedValue<number>;
  boardTranslateY: SharedValue<number>;
  onBoardMetricsChange: (metrics: BoardMetrics) => void;
  onScaleDisplayChange: (scale: number) => void;
  onClusterDragStart: (clusterId: string) => void;
  onClusterDragEnd: (clusterId: string, deltaX: number, deltaY: number) => void;
}

const PuzzleBoardComponent: React.FC<PuzzleBoardProps> = ({
  workspaceWidth,
  workspaceHeight,
  boardWidth,
  boardHeight,
  cols,
  rows,
  source,
  skImage,
  allPieces,
  clusters,
  draggingClusterId,
  highlightedPieceIds,
  showPreview,
  boardScale,
  boardTranslateX,
  boardTranslateY,
  onBoardMetricsChange,
  onScaleDisplayChange,
  onClusterDragStart,
  onClusterDragEnd,
}) => {
  const frameRef = useRef<React.ComponentRef<typeof View>>(null);
  const { colors } = useTheme();
  const tileSize = boardWidth / cols;
  const frameOriginX = (workspaceWidth - boardWidth) / 2;
  const frameOriginY = (workspaceHeight - boardHeight) / 2;

  const savedScale = useSharedValue(1);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  // 0 = boşta, 1 = tahta üzerindeki serbest parça/grup sürükleniyor, 2 = yakınlaştırılmış tahta kaydırılıyor
  const panMode = useSharedValue(0);
  const activeClusterIdSV = useSharedValue('');
  const activeClusterBaseX = useSharedValue(0);
  const activeClusterBaseY = useSharedValue(0);
  const clusterDragX = useSharedValue(0);
  const clusterDragY = useSharedValue(0);
  const showPreviewSV = useSharedValue(showPreview);
  const unlockedHitBoxes = useSharedValue<UnlockedClusterHitBox[]>([]);

  const measureBoard = useCallback(() => {
    frameRef.current?.measureInWindow((x, y, width) => {
      if (width > 0) {
        onBoardMetricsChange({
          workspaceWidth,
          workspaceHeight,
          boardWidth,
          boardHeight,
          frameOriginX,
          frameOriginY,
          tileSize: boardWidth / cols,
          pageX: x,
          pageY: y,
        });
      }
    });
  }, [
    workspaceWidth,
    workspaceHeight,
    boardWidth,
    boardHeight,
    frameOriginX,
    frameOriginY,
    cols,
    onBoardMetricsChange,
  ]);

  useEffect(() => {
    const timer = setTimeout(measureBoard, 60);
    return () => clearTimeout(timer);
  }, [measureBoard]);

  useEffect(() => {
    showPreviewSV.value = showPreview;
  }, [showPreview, showPreviewSV]);

  // Serbest (kilitli olmayan) grupların UI-thread hit-test kutularını en üstten en alta sırala
  useEffect(() => {
    const boxes: UnlockedClusterHitBox[] = clusters
      .filter((c) => !c.isLocked)
      .sort((a, b) => b.zOrder - a.zOrder)
      .map((cluster) => ({
        id: cluster.id,
        offsetX: cluster.offsetX,
        offsetY: cluster.offsetY,
        cells: cluster.pieces.map((p) => ({
          x: cluster.offsetX + p.col * tileSize,
          y: cluster.offsetY + p.row * tileSize,
        })),
      }));
    unlockedHitBoxes.value = boxes;
  }, [clusters, tileSize, unlockedHitBoxes]);

  // React yeni küme ofsetlerini işledikten hemen sonra sürükleme ofsetini sıfırla (0-frame titreşimsiz)
  useLayoutEffect(() => {
    if (draggingClusterId === null) {
      activeClusterIdSV.value = '';
      clusterDragX.value = 0;
      clusterDragY.value = 0;
    }
  }, [draggingClusterId, clusters, activeClusterIdSV, clusterDragX, clusterDragY]);

  // Her parça için (0,0) lokal eksende Skia Path'leri oturum başına tek seferde önceden hesapla
  const localPiecePathMap = useMemo(() => {
    const map = new Map<string, SkPath>();
    for (const piece of allPieces) {
      map.set(piece.id, createSkiaPiecePath(piece.edges, tileSize, 0, 0));
    }
    return map;
  }, [allPieces, tileSize]);

  // Tüm iç birbirine geçmeli yapboz kılavuz hatlarını tek Skia Path olarak oluştur
  const boardGuidePath = useMemo(
    () => createSkiaBoardGuidePath(allPieces, cols, rows, tileSize),
    [allPieces, cols, rows, tileSize]
  );

  const highlightedIdSet = useMemo(
    () => new Set(highlightedPieceIds),
    [highlightedPieceIds]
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
        workspaceWidth
      );
      boardTranslateY.value = clampBoardTranslation(
        boardTranslateY.value,
        nextScale,
        workspaceHeight
      );
    },
    onDeactivate: () => {
      'worklet';
      scheduleOnRN(onScaleDisplayChange, boardScale.value);
    },
  });

  const panGesture = usePanGesture({
    minDistance: 3,
    maxPointers: 1,
    onBegin: (event) => {
      'worklet';
      if (showPreviewSV.value) {
        panMode.value = 2;
        savedTranslateX.value = boardTranslateX.value;
        savedTranslateY.value = boardTranslateY.value;
        return;
      }

      const scale = boardScale.value > 0 ? boardScale.value : 1;
      const localX =
        (event.x - workspaceWidth / 2 - boardTranslateX.value) / scale +
        boardWidth / 2;
      const localY =
        (event.y - workspaceHeight / 2 - boardTranslateY.value) / scale +
        boardHeight / 2;

      const hitPad = tileSize * 0.14;
      const boxes = unlockedHitBoxes.value;
      let hitBox: UnlockedClusterHitBox | null = null;

      for (let i = 0; i < boxes.length; i += 1) {
        const box = boxes[i];
        const cells = box.cells;
        for (let j = 0; j < cells.length; j += 1) {
          const cell = cells[j];
          if (
            localX >= cell.x - hitPad &&
            localX <= cell.x + tileSize + hitPad &&
            localY >= cell.y - hitPad &&
            localY <= cell.y + tileSize + hitPad
          ) {
            hitBox = box;
            break;
          }
        }
        if (hitBox !== null) {
          break;
        }
      }

      if (hitBox !== null) {
        panMode.value = 1;
        activeClusterIdSV.value = hitBox.id;
        activeClusterBaseX.value = hitBox.offsetX;
        activeClusterBaseY.value = hitBox.offsetY;
        clusterDragX.value = 0;
        clusterDragY.value = 0;
        scheduleOnRN(onClusterDragStart, hitBox.id);
      } else {
        panMode.value = 2;
        savedTranslateX.value = boardTranslateX.value;
        savedTranslateY.value = boardTranslateY.value;
      }
    },
    onUpdate: (event) => {
      'worklet';
      if (panMode.value === 1) {
        const scale = boardScale.value > 0 ? boardScale.value : 1;
        clusterDragX.value = event.translationX / scale;
        clusterDragY.value = event.translationY / scale;
        return;
      }

      if (panMode.value === 2 && boardScale.value > 1.01) {
        boardTranslateX.value = clampBoardTranslation(
          savedTranslateX.value + event.translationX,
          boardScale.value,
          workspaceWidth
        );
        boardTranslateY.value = clampBoardTranslation(
          savedTranslateY.value + event.translationY,
          boardScale.value,
          workspaceHeight
        );
      }
    },
    onFinalize: () => {
      'worklet';
      if (panMode.value === 1) {
        const cid = activeClusterIdSV.value;
        const dx = clusterDragX.value;
        const dy = clusterDragY.value;
        panMode.value = 0;
        if (cid !== '') {
          scheduleOnRN(onClusterDragEnd, cid, dx, dy);
        }
      } else {
        panMode.value = 0;
      }
    },
  });

  const doubleTapGesture = useTapGesture({
    numberOfTaps: 2,
    onActivate: () => {
      'worklet';
      if (panMode.value === 1) return;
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

  // Sürüklenen parça grubunu UI thread üzerinde 60fps+ taşıyan Skia dönüşümü
  const activeClusterTransform = useDerivedValue(() => [
    { translateX: activeClusterBaseX.value + clusterDragX.value },
    { translateY: activeClusterBaseY.value + clusterDragY.value },
  ]);

  const activeClusterLabelStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: clusterDragX.value },
      { translateY: clusterDragY.value },
    ],
  }));

  // Çizim sırası: 1) Kilitli gruplar, 2) Serbest gruplar (zOrder artan), 3) Aktif sürüklenen grup (en üstte)
  const orderedClusters = useMemo(() => {
    return [...clusters].sort((a, b) => {
      const aDrag = a.id === draggingClusterId ? 1 : 0;
      const bDrag = b.id === draggingClusterId ? 1 : 0;
      if (aDrag !== bDrag) return aDrag - bDrag;
      if (a.isLocked !== b.isLocked) return a.isLocked ? -1 : 1;
      return a.zOrder - b.zOrder;
    });
  }, [clusters, draggingClusterId]);

  const maxGridDim = Math.max(cols, rows);
  const boardNumberFontSize = Math.max(
    8,
    Math.min(18, Math.floor(tileSize * (maxGridDim >= 10 ? 0.3 : 0.32)))
  );

  const useBitmapPreview =
    (source.kind === 'image' || source.kind === 'asset') && skImage !== null;

  return (
    <View
      ref={frameRef}
      onLayout={measureBoard}
      style={[
        styles.boardViewport,
        {
          width: workspaceWidth,
          height: workspaceHeight,
          backgroundColor: colors.workspaceBg,
          borderColor: colors.borderStrong,
        },
      ]}
    >
      <GestureDetector gesture={composedGesture}>
        <View style={{ width: workspaceWidth, height: workspaceHeight }}>
          <Animated.View
            style={[
              styles.boardSurface,
              {
                width: workspaceWidth,
                height: workspaceHeight,
                backgroundColor: colors.workspaceBg,
              },
              animatedBoardStyle,
            ]}
          >
            {/* Tek Skia Canvas: geniş masaüstü çalışma alanı + ortalanmış hedef tahta */}
            <Canvas style={{ width: workspaceWidth, height: workspaceHeight }}>
              <Rect
                x={0}
                y={0}
                width={workspaceWidth}
                height={workspaceHeight}
                color={colors.workspaceBg}
              />

              <Group
                transform={[
                  { translateX: frameOriginX },
                  { translateY: frameOriginY },
                ]}
              >
                {/* Hedef yapboz çerçevesi */}
                <Rect
                  x={0}
                  y={0}
                  width={boardWidth}
                  height={boardHeight}
                  color={colors.boardBg}
                />
                <Rect
                  x={0}
                  y={0}
                  width={boardWidth}
                  height={boardHeight}
                  style="stroke"
                  strokeWidth={1.5}
                  color={colors.boardFrameStroke}
                />

                {/* Hedef yapboz yuvalarının birbirine geçmeli kılavuz çizgisi */}
                <Path
                  path={boardGuidePath}
                  style="stroke"
                  strokeWidth={Math.max(0.75, tileSize * 0.018)}
                  color={colors.boardGuideStroke}
                  strokeJoin="round"
                  strokeCap="round"
                />

                {/* Kilitli ve serbest parça grupları (bağlı gruplar tek bütün gibi taşınır) */}
                {!showPreview &&
                  orderedClusters.map((cluster) => {
                    const isActivelyDragged = cluster.id === draggingClusterId;
                    return (
                      <Group
                        key={cluster.id}
                        transform={
                          isActivelyDragged
                            ? activeClusterTransform
                            : [
                                { translateX: cluster.offsetX },
                                { translateY: cluster.offsetY },
                              ]
                        }
                      >
                        {cluster.pieces.map((piece) => {
                          const localPath = localPiecePathMap.get(piece.id);
                          if (!localPath) return null;
                          return (
                            <Group
                              key={piece.id}
                              transform={[
                                { translateX: piece.col * tileSize },
                                { translateY: piece.row * tileSize },
                              ]}
                            >
                              <SkiaJigsawPieceNode
                                path={localPath}
                                source={source}
                                skImage={skImage}
                                row={piece.row}
                                col={piece.col}
                                cols={cols}
                                rows={rows}
                                tileSize={tileSize}
                                originX={0}
                                originY={0}
                                highlighted={
                                  isActivelyDragged ||
                                  highlightedIdSet.has(piece.id)
                                }
                                elevated={!cluster.isLocked}
                              />
                            </Group>
                          );
                        })}
                      </Group>
                    );
                  })}

                {/* Önizleme katmanı (Orijinal görsel + yapboz kesim çizgileri) */}
                {showPreview && (
                  <>
                    {useBitmapPreview ? (
                      <SkiaImage
                        image={skImage}
                        x={0}
                        y={0}
                        width={boardWidth}
                        height={boardHeight}
                        fit="cover"
                      />
                    ) : (
                      <SkiaProceduralArtwork
                        x={0}
                        y={0}
                        width={boardWidth}
                        height={boardHeight}
                        seed={source.kind === 'procedural' ? source.seed : 0}
                      />
                    )}
                    <Path
                      path={boardGuidePath}
                      style="stroke"
                      strokeWidth={Math.max(0.7, tileSize * 0.016)}
                      color="rgba(15, 23, 42, 0.35)"
                    />
                  </>
                )}
              </Group>
            </Canvas>

            {/* Prosedürel mod numara etiketleri (gruplarla birlikte taşınır) */}
            {source.kind === 'procedural' && (
              <View pointerEvents="none" style={StyleSheet.absoluteFill}>
                {showPreview
                  ? allPieces.map((piece) => (
                      <View
                        key={piece.id}
                        style={[
                          styles.cellNumberBox,
                          {
                            width: tileSize,
                            height: tileSize,
                            left: frameOriginX + piece.col * tileSize,
                            top: frameOriginY + piece.row * tileSize,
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
                    ))
                  : orderedClusters.map((cluster) => {
                      const isActivelyDragged =
                        cluster.id === draggingClusterId;
                      const pieceLabels = cluster.pieces.map((piece) => (
                        <View
                          key={piece.id}
                          style={[
                            styles.cellNumberBox,
                            {
                              width: tileSize,
                              height: tileSize,
                              left:
                                frameOriginX +
                                cluster.offsetX +
                                piece.col * tileSize,
                              top:
                                frameOriginY +
                                cluster.offsetY +
                                piece.row * tileSize,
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
                      ));

                      if (isActivelyDragged) {
                        return (
                          <Animated.View
                            key={cluster.id}
                            style={[
                              StyleSheet.absoluteFill,
                              activeClusterLabelStyle,
                            ]}
                          >
                            {pieceLabels}
                          </Animated.View>
                        );
                      }

                      return (
                        <View key={cluster.id} style={StyleSheet.absoluteFill}>
                          {pieceLabels}
                        </View>
                      );
                    })}
              </View>
            )}

            {showPreview && (
              <View pointerEvents="none" style={styles.previewBadge}>
                <Text style={styles.previewBadgeText}>ÖNİZLEME</Text>
              </View>
            )}
          </Animated.View>
        </View>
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
