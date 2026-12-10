import type { SkImage } from '@shopify/react-native-skia';
import React, { useCallback } from 'react';
import { StyleSheet, Text, View, type ListRenderItem } from 'react-native';
import {
  FlatList,
  GestureDetector,
  usePanGesture,
} from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '../state/themeStore';
import type { PuzzlePiece, PuzzleSource } from '../types/puzzle';
import { getPaddedPieceCanvasMetrics } from '../utils/jigsawPath';
import { JigsawPieceView } from './JigsawPieceView';

/** Havuzdaki her yapboz parçasının temel ızgara boyutu (+%25 çıkıntı payı eklenir). */
export const TRAY_BASE_TILE_SIZE = 54;
const TRAY_METRICS = getPaddedPieceCanvasMetrics(TRAY_BASE_TILE_SIZE);
export const TRAY_CANVAS_SIZE = TRAY_METRICS.canvasSize; // 81pt
const TRAY_ITEM_GAP = 6;
const TRAY_ITEM_STRIDE = TRAY_CANVAS_SIZE + TRAY_ITEM_GAP;

/** Sürüklenen parçanın parmak altında gizlenmemesi için dikey kaldırma ofseti. */
export const DRAG_FINGER_OFFSET_Y = 36;

interface PieceTrayProps {
  pieces: readonly PuzzlePiece[];
  source: PuzzleSource;
  skImage: SkImage | null;
  cols: number;
  rows: number;
  draggingPieceId: string | null;
  dragX: SharedValue<number>;
  dragY: SharedValue<number>;
  isDragging: SharedValue<boolean>;
  onDragStart: (piece: PuzzlePiece) => void;
  onDragEnd: (
    piece: PuzzlePiece,
    dropX: number,
    dropY: number,
    canceled: boolean
  ) => void;
}

interface TrayPieceItemProps {
  piece: PuzzlePiece;
  source: PuzzleSource;
  skImage: SkImage | null;
  cols: number;
  rows: number;
  isHidden: boolean;
  dragX: SharedValue<number>;
  dragY: SharedValue<number>;
  isDragging: SharedValue<boolean>;
  onDragStart: (piece: PuzzlePiece) => void;
  onDragEnd: (
    piece: PuzzlePiece,
    dropX: number,
    dropY: number,
    canceled: boolean
  ) => void;
}

const TrayPieceItem = React.memo<TrayPieceItemProps>(
  ({
    piece,
    source,
    skImage,
    cols,
    rows,
    isHidden,
    dragX,
    dragY,
    isDragging,
    onDragStart,
    onDragEnd,
  }) => {
    const panGesture = usePanGesture({
      activeOffsetY: [-10, 10],
      failOffsetX: [-16, 16],
      onActivate: (event) => {
        'worklet';
        dragX.value = event.absoluteX;
        dragY.value = event.absoluteY - DRAG_FINGER_OFFSET_Y;
        isDragging.value = true;
        scheduleOnRN(onDragStart, piece);
      },
      onUpdate: (event) => {
        'worklet';
        dragX.value = event.absoluteX;
        dragY.value = event.absoluteY - DRAG_FINGER_OFFSET_Y;
      },
      onFinalize: (event) => {
        'worklet';
        if (!isDragging.value) {
          return;
        }
        const finalX = dragX.value;
        const finalY = dragY.value;
        isDragging.value = false;
        scheduleOnRN(onDragEnd, piece, finalX, finalY, event.canceled);
      },
    });

    return (
      <GestureDetector gesture={panGesture}>
        <View style={[styles.pieceSlot, isHidden && styles.pieceSlotHidden]}>
          <JigsawPieceView
            piece={piece}
            source={source}
            skImage={skImage}
            cols={cols}
            rows={rows}
            baseTileSize={TRAY_BASE_TILE_SIZE}
            elevated
          />
        </View>
      </GestureDetector>
    );
  }
);

const PieceTrayComponent: React.FC<PieceTrayProps> = ({
  pieces,
  source,
  skImage,
  cols,
  rows,
  draggingPieceId,
  dragX,
  dragY,
  isDragging,
  onDragStart,
  onDragEnd,
}) => {
  const { colors } = useTheme();
  const renderItem = useCallback<ListRenderItem<PuzzlePiece>>(
    ({ item }) => (
      <TrayPieceItem
        piece={item}
        source={source}
        skImage={skImage}
        cols={cols}
        rows={rows}
        isHidden={item.id === draggingPieceId}
        dragX={dragX}
        dragY={dragY}
        isDragging={isDragging}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
      />
    ),
    [
      source,
      skImage,
      cols,
      rows,
      draggingPieceId,
      dragX,
      dragY,
      isDragging,
      onDragStart,
      onDragEnd,
    ]
  );

  const keyExtractor = useCallback((item: PuzzlePiece) => item.id, []);

  const getItemLayout = useCallback(
    (_: ArrayLike<PuzzlePiece> | null | undefined, index: number) => ({
      length: TRAY_ITEM_STRIDE,
      offset: TRAY_ITEM_STRIDE * index,
      index,
    }),
    []
  );

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.borderStrong,
        },
      ]}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: colors.textPrimary }]}>
          Parça Havuzu ({pieces.length})
        </Text>
      </View>

      {pieces.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={[styles.emptyText, { color: colors.success }]}>
            Tüm parçalar tahtada!
          </Text>
        </View>
      ) : (
        <FlatList
          horizontal
          data={pieces}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          getItemLayout={getItemLayout}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          initialNumToRender={7}
          maxToRenderPerBatch={5}
          windowSize={3}
        />
      )}
    </View>
  );
};

export const PieceTray = React.memo(PieceTrayComponent);

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#1E293B',
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 10,
    paddingBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 6,
  },
  headerTitle: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  pieceSlot: {
    width: TRAY_ITEM_STRIDE,
    height: TRAY_CANVAS_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieceSlotHidden: {
    opacity: 0.2,
  },
  emptyBox: {
    height: TRAY_CANVAS_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#34D399',
    fontSize: 14,
    fontWeight: '700',
  },
});
