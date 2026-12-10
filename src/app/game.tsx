import { Ionicons } from '@expo/vector-icons';
import { useImage } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSharedValue, withSpring } from 'react-native-reanimated';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { DragOverlay } from '../components/DragOverlay';
import { GAME_BANNER_HEIGHT, GameAdBanner } from '../components/GameAdBanner';
import { GameHud } from '../components/GameHud';
import { PieceTray } from '../components/PieceTray';
import { PuzzleBoard } from '../components/PuzzleBoard';
import { VictoryModal } from '../components/VictoryModal';
import { IN_LEVEL_AD_INTERVAL_MS } from '../constants/adConfig';
import {
  getCampaignThemeById,
  getThemeLevelCount,
} from '../constants/levelConfig';
import {
  preloadFullScreenAd,
  showFullScreenAd,
} from '../services/adMob';
import {
  clearFallbackNotice,
  restartCurrentSession,
  startCampaignLevel,
  useGameSession,
} from '../state/gameStore';
import { recordLevelCompletion } from '../state/levelProgressStore';
import { useSubscription } from '../state/subscriptionStore';
import { useTheme } from '../state/themeStore';
import type { BoardCluster, BoardMetrics, PuzzlePiece } from '../types/puzzle';
import {
  computePuzzleProgressCount,
  createClusterAtLocalPoint,
  resolveClusterDrop,
} from '../utils/clusterLogic';
import {
  computeResponsiveBoardSize,
  createPuzzlePieces,
  screenToBoardLocal,
  shufflePieces,
} from '../utils/puzzleLogic';

export default function GameScreen() {
  const session = useGameSession();
  const { colors } = useTheme();
  const { isPro } = useSubscription();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const totalPieces = session.cols * session.rows;

  // Fotoğrafı veya Metro seviye görselini GPU'ya tek seferde yükle ve tüm bileşenlerde paylaş
  const imageSource =
    session.source.kind === 'image'
      ? session.source.uri
      : session.source.kind === 'asset'
        ? session.source.asset
        : null;
  const skImage = useImage(imageSource);

  // Sola ve sağa doğru genişletilmiş tam enli çalışma alanı + ortalanmış yapboz tahtası
  const { workspaceWidth, workspaceHeight, boardWidth, boardHeight, tileSize } =
    useMemo(() => {
      const wsWidth = Math.floor(Math.max(260, width - 12));
      const bannerReserve = isPro ? 0 : GAME_BANNER_HEIGHT;
      const availableHeight = Math.floor(
        Math.max(220, height - insets.top - insets.bottom - 224 - bannerReserve)
      );
      const board = computeResponsiveBoardSize(
        session.cols,
        session.rows,
        Math.min(wsWidth - 8, 520),
        Math.min(availableHeight - 8, 580)
      );
      return {
        workspaceWidth: wsWidth,
        workspaceHeight: Math.max(board.boardHeight, availableHeight),
        boardWidth: board.boardWidth,
        boardHeight: board.boardHeight,
        tileSize: board.tileSize,
      };
    }, [
      session.cols,
      session.rows,
      width,
      height,
      insets.top,
      insets.bottom,
      isPro,
    ]);

  const frameOriginX = (workspaceWidth - boardWidth) / 2;
  const frameOriginY = (workspaceHeight - boardHeight) / 2;

  const [allPieces, setAllPieces] = useState<PuzzlePiece[]>(() =>
    createPuzzlePieces(session.cols, session.rows)
  );
  const [trayPieces, setTrayPieces] = useState<PuzzlePiece[]>(() =>
    shufflePieces(allPieces)
  );
  const [clusters, setClusters] = useState<BoardCluster[]>([]);
  const [draggingTrayPiece, setDraggingTrayPiece] =
    useState<PuzzlePiece | null>(null);
  const [draggingClusterId, setDraggingClusterId] = useState<string | null>(
    null
  );
  const [highlightedPieceIds, setHighlightedPieceIds] = useState<string[]>([]);
  const [showPreview, setShowPreview] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [attempts, setAttempts] = useState(0);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [showVictoryModal, setShowVictoryModal] = useState(false);

  const boardMetricsRef = useRef<BoardMetrics | null>(null);
  const recordedCompletionSessionRef = useRef<number | null>(null);
  const completionAdSessionRef = useRef<number | null>(null);
  const zOrderCounterRef = useRef(1);

  // UI-thread Reanimated SharedValue'ları (60fps+ sürükleme ve pinch/pan)
  const boardScale = useSharedValue(1);
  const boardTranslateX = useSharedValue(0);
  const boardTranslateY = useSharedValue(0);

  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const isDragging = useSharedValue(false);

  const progressCount = useMemo(
    () => computePuzzleProgressCount(clusters, totalPieces),
    [clusters, totalPieces]
  );

  const isCompleted =
    totalPieces > 0 &&
    clusters.length === 1 &&
    clusters[0].pieces.length === totalPieces;

  // Yeni oturum, "Sonraki Seviye" veya "Tekrar Oyna" tetiklendiğinde oyunu sıfırla
  const initializedSessionRef = useRef(session.sessionId);
  useEffect(() => {
    if (initializedSessionRef.current === session.sessionId) {
      return;
    }
    initializedSessionRef.current = session.sessionId;

    const freshPieces = createPuzzlePieces(session.cols, session.rows);
    setAllPieces(freshPieces);
    setTrayPieces(shufflePieces(freshPieces));
    setClusters([]);
    setDraggingTrayPiece(null);
    setDraggingClusterId(null);
    setHighlightedPieceIds([]);
    setShowPreview(false);
    setZoomLevel(1);
    setAttempts(0);
    setEarnedPoints(0);
    setShowVictoryModal(false);
    zOrderCounterRef.current = 1;

    boardScale.value = 1;
    boardTranslateX.value = 0;
    boardTranslateY.value = 0;
    isDragging.value = false;
  }, [
    session.sessionId,
    session.cols,
    session.rows,
    boardScale,
    boardTranslateX,
    boardTranslateY,
    isDragging,
  ]);

  // Level ekranına girildiğinde tam ekran reklamı önceden yükle
  useEffect(() => {
    preloadFullScreenAd();
  }, [session.sessionId]);

  // Level içindeyken her 5 dakikada bir tam ekran reklam göster (Pro abonelerde kapalı)
  useEffect(() => {
    if (isCompleted || isPro) return;
    const interval = setInterval(() => {
      showFullScreenAd();
    }, IN_LEVEL_AD_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [isCompleted, isPro, session.sessionId]);

  // Level bittiğinde tam ekran reklam göster, kapandığında VictoryModal'ı aç
  useEffect(() => {
    if (!isCompleted) return;
    if (completionAdSessionRef.current === session.sessionId) return;

    completionAdSessionRef.current = session.sessionId;
    showFullScreenAd(() => {
      setShowVictoryModal(true);
    });
  }, [isCompleted, session.sessionId]);

  // Seviye Modunda oyun tamamlandığında ilerlemeyi AsyncStorage'a kalıcı kaydet ve sonraki seviyeyi aç
  useEffect(() => {
    if (!isCompleted) return;
    if (
      session.mode !== 'campaign' ||
      session.themeId === undefined ||
      session.levelId === undefined
    ) {
      return;
    }
    if (recordedCompletionSessionRef.current === session.sessionId) return;

    recordedCompletionSessionRef.current = session.sessionId;
    const earned = recordLevelCompletion(session.themeId, session.levelId);
    setEarnedPoints(earned);
  }, [
    isCompleted,
    session.mode,
    session.themeId,
    session.levelId,
    session.sessionId,
  ]);

  // Son birleşen/oturan parçaların vurgu çerçevesini kısa süre sonra temizle
  useEffect(() => {
    if (highlightedPieceIds.length === 0) return;
    const timer = setTimeout(() => setHighlightedPieceIds([]), 650);
    return () => clearTimeout(timer);
  }, [highlightedPieceIds]);

  const handleBoardMetricsChange = useCallback((metrics: BoardMetrics) => {
    boardMetricsRef.current = metrics;
  }, []);

  const handleScaleDisplayChange = useCallback((scale: number) => {
    setZoomLevel(scale);
  }, []);

  const handleResetZoom = useCallback(() => {
    boardScale.value = withSpring(1, { damping: 20, stiffness: 220 });
    boardTranslateX.value = withSpring(0, { damping: 20, stiffness: 220 });
    boardTranslateY.value = withSpring(0, { damping: 20, stiffness: 220 });
    setZoomLevel(1);
  }, [boardScale, boardTranslateX, boardTranslateY]);

  const handleTogglePreview = useCallback(() => {
    setShowPreview((prev) => !prev);
  }, []);

  /**
   * İpucu butonu: havuzdaki veya tahtada serbest duran rastgele bir parçayı
   * doğrudan doğru hedef konumuna (0, 0) kilitleyerek birleştirir.
   */
  const handleHint = useCallback(() => {
    if (isCompleted) return;

    const currentMetrics = boardMetricsRef.current;
    const activeTileSize = currentMetrics?.tileSize ?? tileSize;
    const activeBoardW = currentMetrics?.boardWidth ?? boardWidth;
    const activeBoardH = currentMetrics?.boardHeight ?? boardHeight;
    const activeOriginX = currentMetrics?.frameOriginX ?? frameOriginX;
    const activeOriginY = currentMetrics?.frameOriginY ?? frameOriginY;

    setShowPreview(false);
    setAttempts((prev) => prev + 1);

    // 1) Havuzda parça varsa rastgele birini alıp doğrudan tahtaya kilitle
    if (trayPieces.length > 0) {
      const candidates = draggingTrayPiece
        ? trayPieces.filter((item) => item.id !== draggingTrayPiece.id)
        : trayPieces;
      const pool = candidates.length > 0 ? candidates : trayPieces;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      if (!picked) return;

      if (draggingTrayPiece?.id === picked.id) {
        setDraggingTrayPiece(null);
        isDragging.value = false;
      }

      setTrayPieces((prev) => prev.filter((item) => item.id !== picked.id));
      setClusters((prevClusters) => {
        const lockedPieceCluster: BoardCluster = {
          id: `hint-${picked.id}-${++zOrderCounterRef.current}`,
          pieces: [picked],
          offsetX: 0,
          offsetY: 0,
          isLocked: true,
          zOrder: 0,
        };
        const outcome = resolveClusterDrop({
          existingClusters: prevClusters,
          droppedCluster: lockedPieceCluster,
          tileSize: activeTileSize,
          boardWidth: activeBoardW,
          boardHeight: activeBoardH,
          frameOriginX: activeOriginX,
          frameOriginY: activeOriginY,
          totalPieces,
          nextZOrder: ++zOrderCounterRef.current,
        });
        setHighlightedPieceIds([picked.id]);
        if (outcome.isCompleted) {
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => {});
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
            () => {}
          );
        }
        return outcome.clusters;
      });
      return;
    }

    // 2) Havuz boşsa tahtadaki kilitlenmemiş serbest parçalardan birini yerine kilitle
    setClusters((prevClusters) => {
      const unlockedClusters = prevClusters.filter((c) => !c.isLocked);
      if (unlockedClusters.length === 0) return prevClusters;

      const sourceCluster =
        unlockedClusters[Math.floor(Math.random() * unlockedClusters.length)];
      const picked =
        sourceCluster.pieces[
          Math.floor(Math.random() * sourceCluster.pieces.length)
        ];
      if (!picked) return prevClusters;

      const updatedOthers: BoardCluster[] = [];
      for (const c of prevClusters) {
        if (c.id !== sourceCluster.id) {
          updatedOthers.push(c);
        } else {
          const remaining = c.pieces.filter((p) => p.id !== picked.id);
          if (remaining.length > 0) {
            updatedOthers.push({ ...c, pieces: remaining });
          }
        }
      }

      const lockedPieceCluster: BoardCluster = {
        id: `hint-${picked.id}-${++zOrderCounterRef.current}`,
        pieces: [picked],
        offsetX: 0,
        offsetY: 0,
        isLocked: true,
        zOrder: 0,
      };

      const outcome = resolveClusterDrop({
        existingClusters: updatedOthers,
        droppedCluster: lockedPieceCluster,
        tileSize: activeTileSize,
        boardWidth: activeBoardW,
        boardHeight: activeBoardH,
        frameOriginX: activeOriginX,
        frameOriginY: activeOriginY,
        totalPieces,
        nextZOrder: ++zOrderCounterRef.current,
      });

      setDraggingClusterId(null);
      setHighlightedPieceIds([picked.id]);
      if (outcome.isCompleted) {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success
        ).catch(() => {});
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      }
      return outcome.clusters;
    });
  }, [
    isCompleted,
    trayPieces,
    draggingTrayPiece,
    isDragging,
    tileSize,
    boardWidth,
    boardHeight,
    frameOriginX,
    frameOriginY,
    totalPieces,
  ]);

  // Havuzdan parça sürükleme başlangıcı
  const handleTrayDragStart = useCallback((piece: PuzzlePiece) => {
    setDraggingTrayPiece(piece);
    Haptics.selectionAsync().catch(() => {});
  }, []);

  // Havuzdan bırakılan parça tahta üzerindeyse orada kalır ve komşularıyla birleşebilir
  const handleTrayDragEnd = useCallback(
    (
      piece: PuzzlePiece,
      dropX: number,
      dropY: number,
      canceled: boolean
    ) => {
      setDraggingTrayPiece(null);
      if (canceled) return;

      const metrics = boardMetricsRef.current;
      if (!metrics) return;

      // Parça havuz bölgesinin içine geri bırakıldıysa havuzda kalsın
      const boardBottomBoundary = metrics.pageY + metrics.workspaceHeight + 24;
      if (dropY > boardBottomBoundary) {
        return;
      }

      setAttempts((prev) => prev + 1);

      const { localX, localY } = screenToBoardLocal(dropX, dropY, metrics, {
        scale: boardScale.value,
        translateX: boardTranslateX.value,
        translateY: boardTranslateY.value,
      });

      const nextZ = ++zOrderCounterRef.current;
      const droppedCluster = createClusterAtLocalPoint({
        piece,
        localX,
        localY,
        tileSize: metrics.tileSize,
        zOrder: nextZ,
      });

      setTrayPieces((prev) => prev.filter((item) => item.id !== piece.id));
      setClusters((prevClusters) => {
        // Aynı parça zaten tahtadaysa tekrar ekleme
        if (
          prevClusters.some((c) => c.pieces.some((p) => p.id === piece.id))
        ) {
          return prevClusters;
        }

        const outcome = resolveClusterDrop({
          existingClusters: prevClusters,
          droppedCluster,
          tileSize: metrics.tileSize,
          boardWidth: metrics.boardWidth,
          boardHeight: metrics.boardHeight,
          frameOriginX: metrics.frameOriginX,
          frameOriginY: metrics.frameOriginY,
          totalPieces,
          nextZOrder: nextZ,
        });

        if (outcome.isCompleted) {
          setHighlightedPieceIds(outcome.mergedPieceIds as string[]);
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => {});
        } else if (outcome.didSnapToNeighbor || outcome.didLockToBoard) {
          setHighlightedPieceIds(outcome.mergedPieceIds as string[]);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
            () => {}
          );
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
            () => {}
          );
        }

        return outcome.clusters;
      });
    },
    [boardScale, boardTranslateX, boardTranslateY, totalPieces]
  );

  // Tahtadaki serbest parça/grup sürüklenmeye başladığında en üste al
  const handleClusterDragStart = useCallback((clusterId: string) => {
    const nextZ = ++zOrderCounterRef.current;
    setDraggingClusterId(clusterId);
    setClusters((prev) =>
      prev.map((c) => (c.id === clusterId ? { ...c, zOrder: nextZ } : c))
    );
    Haptics.selectionAsync().catch(() => {});
  }, []);

  // Tahtadaki serbest parça/grup bırakıldığında yeni konumda kalır ve komşularıyla kenetlenir
  const handleClusterDragEnd = useCallback(
    (clusterId: string, deltaX: number, deltaY: number) => {
      setDraggingClusterId(null);

      if (Math.hypot(deltaX, deltaY) < 0.5) {
        return;
      }

      const metrics = boardMetricsRef.current;
      const activeTileSize = metrics?.tileSize ?? tileSize;
      const activeBoardW = metrics?.boardWidth ?? boardWidth;
      const activeBoardH = metrics?.boardHeight ?? boardHeight;
      const activeOriginX = metrics?.frameOriginX ?? frameOriginX;
      const activeOriginY = metrics?.frameOriginY ?? frameOriginY;

      setAttempts((prev) => prev + 1);

      setClusters((prevClusters) => {
        const target = prevClusters.find((c) => c.id === clusterId);
        if (!target || target.isLocked) {
          return prevClusters;
        }

        const nextZ = ++zOrderCounterRef.current;
        const movedCluster: BoardCluster = {
          ...target,
          offsetX: target.offsetX + deltaX,
          offsetY: target.offsetY + deltaY,
          zOrder: nextZ,
        };

        const outcome = resolveClusterDrop({
          existingClusters: prevClusters,
          droppedCluster: movedCluster,
          tileSize: activeTileSize,
          boardWidth: activeBoardW,
          boardHeight: activeBoardH,
          frameOriginX: activeOriginX,
          frameOriginY: activeOriginY,
          totalPieces,
          nextZOrder: nextZ,
        });

        if (outcome.isCompleted) {
          setHighlightedPieceIds(outcome.mergedPieceIds as string[]);
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success
          ).catch(() => {});
        } else if (outcome.didSnapToNeighbor || outcome.didLockToBoard) {
          setHighlightedPieceIds(outcome.mergedPieceIds as string[]);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
            () => {}
          );
        } else {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(
            () => {}
          );
        }

        return outcome.clusters;
      });
    },
    [
      tileSize,
      boardWidth,
      boardHeight,
      frameOriginX,
      frameOriginY,
      totalPieces,
    ]
  );

  const themeLevelCount =
    session.themeId !== undefined ? getThemeLevelCount(session.themeId) : 0;

  const hasNextLevel =
    session.mode === 'campaign' &&
    session.themeId !== undefined &&
    session.levelId !== undefined &&
    session.levelId < themeLevelCount;

  const handleNextLevel = useCallback(() => {
    if (
      session.themeId === undefined ||
      session.levelId === undefined ||
      session.levelId >= themeLevelCount
    ) {
      return;
    }
    startCampaignLevel(session.themeId, session.levelId + 1);
  }, [session.themeId, session.levelId, themeLevelCount]);

  const handlePlayAgain = useCallback(() => {
    restartCurrentSession();
  }, []);

  const handleBackStep = useCallback(() => {
    router.back();
  }, []);

  const handleGoHome = useCallback(() => {
    if (router.canDismiss()) {
      router.dismissAll();
    } else {
      router.replace('/');
    }
  }, []);

  const themeTitle =
    session.themeId !== undefined
      ? getCampaignThemeById(session.themeId)?.title
      : undefined;

  const hudTitleBadge =
    session.mode === 'campaign' &&
    session.themeId !== undefined &&
    session.levelId !== undefined
      ? `T${session.themeId} · Sv. ${session.levelId}`
      : `${session.cols}×${session.rows}`;

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: colors.background }]}
      edges={['top', 'bottom']}
    >
      <GameHud
        titleBadge={hudTitleBadge}
        placedCount={progressCount}
        totalCount={totalPieces}
        showPreview={showPreview}
        zoomLevel={zoomLevel}
        onBack={handleBackStep}
        onHint={handleHint}
        onTogglePreview={handleTogglePreview}
        onResetZoom={handleResetZoom}
      />

      {session.fallbackNotice ? (
        <View
          style={[
            styles.noticeBanner,
            {
              backgroundColor: colors.warningSoftBg,
              borderColor: colors.warningSoftBorder,
            },
          ]}
        >
          <Ionicons
            name="information-circle"
            size={16}
            color={colors.warning}
          />
          <Text
            style={[styles.noticeText, { color: colors.warningText }]}
            numberOfLines={2}
          >
            {session.fallbackNotice}
          </Text>
          <Pressable
            onPress={clearFallbackNotice}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Bildirimi kapat"
          >
            <Ionicons name="close" size={16} color={colors.textSecondary} />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.boardArea}>
        <PuzzleBoard
          workspaceWidth={workspaceWidth}
          workspaceHeight={workspaceHeight}
          boardWidth={boardWidth}
          boardHeight={boardHeight}
          cols={session.cols}
          rows={session.rows}
          source={session.source}
          skImage={skImage}
          allPieces={allPieces}
          clusters={clusters}
          draggingClusterId={draggingClusterId}
          highlightedPieceIds={highlightedPieceIds}
          showPreview={showPreview}
          boardScale={boardScale}
          boardTranslateX={boardTranslateX}
          boardTranslateY={boardTranslateY}
          onBoardMetricsChange={handleBoardMetricsChange}
          onScaleDisplayChange={handleScaleDisplayChange}
          onClusterDragStart={handleClusterDragStart}
          onClusterDragEnd={handleClusterDragEnd}
        />
      </View>

      <PieceTray
        pieces={trayPieces}
        source={session.source}
        skImage={skImage}
        cols={session.cols}
        rows={session.rows}
        draggingPieceId={draggingTrayPiece?.id ?? null}
        dragX={dragX}
        dragY={dragY}
        isDragging={isDragging}
        onDragStart={handleTrayDragStart}
        onDragEnd={handleTrayDragEnd}
      />

      {/* Level içi sayfa altında sabit duran AdMob Banner */}
      <GameAdBanner />

      <DragOverlay
        piece={draggingTrayPiece}
        source={session.source}
        skImage={skImage}
        cols={session.cols}
        rows={session.rows}
        tileSize={tileSize}
        dragX={dragX}
        dragY={dragY}
        isDragging={isDragging}
        boardScale={boardScale}
      />

      <VictoryModal
        visible={isCompleted && showVictoryModal}
        mode={session.mode}
        themeTitle={themeTitle}
        levelId={session.levelId}
        cols={session.cols}
        rows={session.rows}
        source={session.source}
        attempts={attempts}
        earnedPoints={earnedPoints}
        hasNextLevel={hasNextLevel}
        onNextLevel={handleNextLevel}
        onPlayAgain={handlePlayAgain}
        onBackHome={handleGoHome}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
  },
  noticeText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  boardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
});
