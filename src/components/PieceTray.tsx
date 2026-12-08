import React, { useCallback } from 'react';
import { StyleSheet, Text, View, type ListRenderItem } from 'react-native';
import {
  FlatList,
  GestureDetector,
  usePanGesture,
} from 'react-native-gesture-handler';
import type { SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { GridSize, PuzzlePiece, PuzzleSource } from '../types/puzzle';
import { PuzzleTileContent } from './PuzzleTileContent';

export const TRAY_TILE_SIZE = 66;
const TRAY_ITEM_GAP = 10;
const TRAY_ITEM_STRIDE = TRAY_TILE_SIZE + TRAY_ITEM_GAP;

/** Sürüklenen parçanın parmak altında gizlenmemesi için dikey kaldırma ofseti. */
export const DRAG_FINGER_OFFSET_Y = 34;

interface PieceTrayProps {
  pieces: readonly PuzzlePiece[];
  source: PuzzleSource;
  gridSize: GridSize;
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
  gridSize: GridSize;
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
    gridSize,
    isHidden,
    dragX,
    dragY,
    isDragging,
    onDragStart,
    onDragEnd,
  }) => {
    const panGesture = usePanGesture({
      // Yatay hareket havuzu kaydırır; dikey hareket parçayı havuzdan koparır.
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
          <View style={styles.pieceCard}>
            <PuzzleTileContent
              source={source}
              row={piece.row}
              col={piece.col}
              gridSize={gridSize}
              tileSize={TRAY_TILE_SIZE}
              showBorder
            />
          </View>
        </View>
      </GestureDetector>
    );
  }
);

const PieceTrayComponent: React.FC<PieceTrayProps> = ({
  pieces,
  source,
  gridSize,
  draggingPieceId,
  dragX,
  dragY,
  isDragging,
  onDragStart,
  onDragEnd,
}) => {
  const renderItem = useCallback<ListRenderItem<PuzzlePiece>>(
    ({ item }) => (
      <TrayPieceItem
        piece={item}
        source={source}
        gridSize={gridSize}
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
      gridSize,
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
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.headerTitle}>
          Parça Havuzu ({pieces.length} kaldı)
        </Text>
        <Text style={styles.headerHint}>
          Yatay kaydır · Yukarı sürükle
        </Text>
      </View>

      {pieces.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>Tüm parçalar yerleştirildi!</Text>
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
          initialNumToRender={10}
          maxToRenderPerBatch={12}
          windowSize={5}
          removeClippedSubviews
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
    paddingBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  headerTitle: {
    color: '#F1F5F9',
    fontSize: 13,
    fontWeight: '700',
  },
  headerHint: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '500',
  },
  listContent: {
    paddingHorizontal: 14,
    alignItems: 'center',
  },
  pieceSlot: {
    width: TRAY_ITEM_STRIDE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pieceSlotHidden: {
    opacity: 0.22,
  },
  pieceCard: {
    width: TRAY_TILE_SIZE,
    height: TRAY_TILE_SIZE,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#0F172A',
    borderWidth: 1.5,
    borderColor: '#475569',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
  },
  emptyBox: {
    height: TRAY_TILE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: '#34D399',
    fontSize: 14,
    fontWeight: '700',
  },
});
