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
import { GameHud } from '../components/GameHud';
import { PieceTray } from '../components/PieceTray';
import { PuzzleBoard } from '../components/PuzzleBoard';
import { VictoryModal } from '../components/VictoryModal';
import {
  clearFallbackNotice,
  restartCurrentSession,
  useGameSession,
} from '../state/gameStore';
import type { BoardMetrics, PuzzlePiece } from '../types/puzzle';
import {
  createPuzzlePieces,
  evaluateSnap,
  shufflePieces,
} from '../utils/puzzleLogic';

export default function GameScreen() {
  const session = useGameSession();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const totalPieces = session.gridSize * session.gridSize;

  // Fotoğrafı GPU'ya tek seferde yükle ve Board + Tray + DragOverlay arasında paylaş
  const imageUri = session.source.kind === 'image' ? session.source.uri : null;
  const skImage = useImage(imageUri);

  // Responsive 1:1 tahta boyutu (tüm telefon ve tablet ekranlarında taşma olmadan)
  const boardSize = useMemo(() => {
    const maxByWidth = width - 32;
    const maxByHeight = height - insets.top - insets.bottom - 282;
    return Math.floor(Math.max(220, Math.min(maxByWidth, maxByHeight, 440)));
  }, [width, height, insets.top, insets.bottom]);

  const tileSize = boardSize / session.gridSize;

  const [allPieces, setAllPieces] = useState<PuzzlePiece[]>(() =>
    createPuzzlePieces(session.gridSize)
  );
  const [trayPieces, setTrayPieces] = useState<PuzzlePiece[]>(() =>
    shufflePieces(allPieces)
  );
  const [placedPieces, setPlacedPieces] = useState<PuzzlePiece[]>([]);
  const [draggingPiece, setDraggingPiece] = useState<PuzzlePiece | null>(null);
  const [lastSnappedId, setLastSnappedId] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [attempts, setAttempts] = useState(0);

  const boardMetricsRef = useRef<BoardMetrics | null>(null);

  // UI-thread Reanimated SharedValue'ları (60fps+ sürükleme ve pinch/pan)
  const boardScale = useSharedValue(1);
  const boardTranslateX = useSharedValue(0);
  const boardTranslateY = useSharedValue(0);

  const dragX = useSharedValue(0);
  const dragY = useSharedValue(0);
  const isDragging = useSharedValue(false);

  const isCompleted =
    placedPieces.length === totalPieces && totalPieces > 0;

  // Yeni oturum veya "Tekrar Oyna" tetiklendiğinde yeni kenar matrisiyle oyunu sıfırla
  const initializedSessionRef = useRef(session.sessionId);
  useEffect(() => {
    if (initializedSessionRef.current === session.sessionId) {
      return;
    }
    initializedSessionRef.current = session.sessionId;

    const freshPieces = createPuzzlePieces(session.gridSize);
    setAllPieces(freshPieces);
    setTrayPieces(shufflePieces(freshPieces));
    setPlacedPieces([]);
    setDraggingPiece(null);
    setLastSnappedId(null);
    setShowPreview(false);
    setZoomLevel(1);
    setElapsedSeconds(0);
    setAttempts(0);

    boardScale.value = 1;
    boardTranslateX.value = 0;
    boardTranslateY.value = 0;
    isDragging.value = false;
  }, [
    session.sessionId,
    session.gridSize,
    boardScale,
    boardTranslateX,
    boardTranslateY,
    isDragging,
  ]);

  // Canlı kronometre (tamamlandığında otomatik durur)
  useEffect(() => {
    if (isCompleted) return;
    const interval = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isCompleted, session.sessionId]);

  // Son oturan parçanın vurgu çerçevesini kısa süre sonra temizle
  useEffect(() => {
    if (!lastSnappedId) return;
    const timer = setTimeout(() => setLastSnappedId(null), 650);
    return () => clearTimeout(timer);
  }, [lastSnappedId]);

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

  const handleDragStart = useCallback((piece: PuzzlePiece) => {
    setDraggingPiece(piece);
    Haptics.selectionAsync().catch(() => {});
  }, []);

  const handleDragEnd = useCallback(
    (
      piece: PuzzlePiece,
      dropX: number,
      dropY: number,
      canceled: boolean
    ) => {
      setDraggingPiece(null);
      if (canceled) return;

      const metrics = boardMetricsRef.current;
      if (!metrics) return;

      setAttempts((prev) => prev + 1);

      // dropX, dropY parçanın çıkıntılarına göre değil, temel ızgara hücresinin merkezidir
      const snapResult = evaluateSnap(piece, dropX, dropY, metrics, {
        scale: boardScale.value,
        translateX: boardTranslateX.value,
        translateY: boardTranslateY.value,
      });

      if (snapResult.snapped) {
        setTrayPieces((prev) => prev.filter((item) => item.id !== piece.id));
        setPlacedPieces((prev) => {
          if (prev.some((item) => item.id === piece.id)) {
            return prev;
          }
          const next = [...prev, piece];
          if (next.length === totalPieces) {
            Haptics.notificationAsync(
              Haptics.NotificationFeedbackType.Success
            ).catch(() => {});
          } else {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(
              () => {}
            );
          }
          return next;
        });
        setLastSnappedId(piece.id);
      } else {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      }
    },
    [boardScale, boardTranslateX, boardTranslateY, totalPieces]
  );

  const handlePlayAgain = useCallback(() => {
    restartCurrentSession();
  }, []);

  const handleBackHome = useCallback(() => {
    router.back();
  }, []);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <GameHud
        placedCount={placedPieces.length}
        totalCount={totalPieces}
        elapsedSeconds={elapsedSeconds}
        showPreview={showPreview}
        zoomLevel={zoomLevel}
        onBack={handleBackHome}
        onTogglePreview={handleTogglePreview}
        onResetZoom={handleResetZoom}
      />

      {session.fallbackNotice ? (
        <View style={styles.noticeBanner}>
          <Ionicons name="information-circle" size={16} color="#FBBF24" />
          <Text style={styles.noticeText} numberOfLines={2}>
            {session.fallbackNotice}
          </Text>
          <Pressable
            onPress={clearFallbackNotice}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Bildirimi kapat"
          >
            <Ionicons name="close" size={16} color="#94A3B8" />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.boardArea}>
        <PuzzleBoard
          boardSize={boardSize}
          gridSize={session.gridSize}
          source={session.source}
          skImage={skImage}
          allPieces={allPieces}
          placedPieces={placedPieces}
          lastSnappedId={lastSnappedId}
          showPreview={showPreview}
          boardScale={boardScale}
          boardTranslateX={boardTranslateX}
          boardTranslateY={boardTranslateY}
          onBoardMetricsChange={handleBoardMetricsChange}
          onScaleDisplayChange={handleScaleDisplayChange}
        />

        <Text style={styles.gestureTip}>
          {session.gridSize === 10
            ? 'İki parmakla yakınlaştır & kaydır · Çift dokunuş tahtayı sıfırlar'
            : 'İki parmakla yakınlaştırabilir, çift dokunuşla sıfırlayabilirsin'}
        </Text>
      </View>

      <PieceTray
        pieces={trayPieces}
        source={session.source}
        skImage={skImage}
        gridSize={session.gridSize}
        draggingPieceId={draggingPiece?.id ?? null}
        dragX={dragX}
        dragY={dragY}
        isDragging={isDragging}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      />

      <DragOverlay
        piece={draggingPiece}
        source={session.source}
        skImage={skImage}
        gridSize={session.gridSize}
        tileSize={tileSize}
        dragX={dragX}
        dragY={dragY}
        isDragging={isDragging}
        boardScale={boardScale}
      />

      <VictoryModal
        visible={isCompleted}
        gridSize={session.gridSize}
        source={session.source}
        elapsedSeconds={elapsedSeconds}
        attempts={attempts}
        onPlayAgain={handlePlayAgain}
        onBackHome={handleBackHome}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F172A',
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
    backgroundColor: 'rgba(251, 191, 36, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.35)',
  },
  noticeText: {
    flex: 1,
    color: '#FDE68A',
    fontSize: 12,
    fontWeight: '600',
  },
  boardArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    gap: 10,
  },
  gestureTip: {
    color: '#64748B',
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
});
