import React, { useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { GridSize, PuzzleSource } from '../types/puzzle';
import { getProceduralTileSpec } from '../utils/proceduralTile';

export interface PuzzleTileContentProps {
  source: PuzzleSource;
  row: number;
  col: number;
  gridSize: GridSize;
  tileSize: number;
  showBorder?: boolean;
}

const PuzzleTileContentComponent: React.FC<PuzzleTileContentProps> = ({
  source,
  row,
  col,
  gridSize,
  tileSize,
  showBorder = false,
}) => {
  const proceduralSpec = useMemo(() => {
    if (source.kind !== 'procedural') return null;
    return getProceduralTileSpec(row, col, gridSize);
  }, [source.kind, row, col, gridSize]);

  if (source.kind === 'image') {
    const fullSize = tileSize * gridSize;
    return (
      <View
        style={[
          styles.tileContainer,
          { width: tileSize, height: tileSize },
          showBorder && styles.tileBorder,
        ]}
      >
        <Image
          source={{ uri: source.uri }}
          resizeMode="cover"
          fadeDuration={0}
          style={{
            position: 'absolute',
            width: fullSize,
            height: fullSize,
            left: -col * tileSize,
            top: -row * tileSize,
          }}
        />
      </View>
    );
  }

  const spec = proceduralSpec!;
  const numberFontSize = Math.max(
    9,
    Math.min(22, Math.floor(tileSize * (gridSize === 10 ? 0.34 : 0.36)))
  );
  const showCoordBadge = tileSize >= 46;

  return (
    <View
      style={[
        styles.tileContainer,
        styles.proceduralBase,
        {
          width: tileSize,
          height: tileSize,
          backgroundColor: spec.backgroundColor,
        },
        showBorder && styles.tileBorder,
      ]}
    >
      {spec.isDiagonalAccent && (
        <View
          style={[
            styles.diagonalAccent,
            { backgroundColor: spec.accentColor },
          ]}
        />
      )}
      {spec.isCenterRing && (
        <View
          style={[
            styles.ringAccent,
            {
              width: tileSize * 0.72,
              height: tileSize * 0.72,
              borderRadius: tileSize * 0.36,
              borderColor: spec.accentColor,
              borderWidth: Math.max(2, tileSize * 0.08),
            },
          ]}
        />
      )}
      {showCoordBadge && (
        <Text
          style={[styles.coordText, { color: spec.textColor }]}
          numberOfLines={1}
        >
          {spec.coordLabel}
        </Text>
      )}
      <Text
        style={[
          styles.numberText,
          { fontSize: numberFontSize, color: spec.textColor },
        ]}
        numberOfLines={1}
      >
        {spec.numberLabel}
      </Text>
    </View>
  );
};

export const PuzzleTileContent = React.memo(PuzzleTileContentComponent);

const styles = StyleSheet.create({
  tileContainer: {
    overflow: 'hidden',
    position: 'relative',
  },
  tileBorder: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  proceduralBase: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  diagonalAccent: {
    position: 'absolute',
    width: '140%',
    height: '22%',
    transform: [{ rotate: '-45deg' }],
  },
  ringAccent: {
    position: 'absolute',
  },
  coordText: {
    position: 'absolute',
    top: 3,
    left: 4,
    fontSize: 9,
    fontWeight: '700',
    opacity: 0.75,
  },
  numberText: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },
});
