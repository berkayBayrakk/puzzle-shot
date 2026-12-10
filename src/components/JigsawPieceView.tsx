import { Canvas, type SkImage } from '@shopify/react-native-skia';
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { PuzzlePiece, PuzzleSource } from '../types/puzzle';
import { getPaddedPieceCanvasMetrics } from '../utils/jigsawPath';
import { createSkiaPiecePath } from '../utils/skiaJigsawPath';
import { SkiaJigsawPieceNode } from './SkiaJigsawArtwork';

export interface JigsawPieceViewProps {
  piece: PuzzlePiece;
  source: PuzzleSource;
  skImage: SkImage | null;
  cols: number;
  rows: number;
  baseTileSize: number;
  elevated?: boolean;
  highlighted?: boolean;
}

/**
 * Tek bir klasik yapboz parçasını çıkıntı payıyla (+%25 her yönde) birlikte çizer.
 * Temel ızgara hücresinin merkezi daima bu bileşenin tam ortasındadır (canvasSize / 2).
 */
const JigsawPieceViewComponent: React.FC<JigsawPieceViewProps> = ({
  piece,
  source,
  skImage,
  cols,
  rows,
  baseTileSize,
  elevated = true,
  highlighted = false,
}) => {
  const { pad, canvasSize } = useMemo(
    () => getPaddedPieceCanvasMetrics(baseTileSize),
    [baseTileSize]
  );

  const piecePath = useMemo(
    () => createSkiaPiecePath(piece.edges, baseTileSize, pad, pad),
    [piece.edges, baseTileSize, pad]
  );

  const labelFontSize = Math.max(
    10,
    Math.min(18, Math.floor(baseTileSize * 0.28))
  );

  return (
    <View style={[styles.root, { width: canvasSize, height: canvasSize }]}>
      <Canvas style={{ width: canvasSize, height: canvasSize }}>
        <SkiaJigsawPieceNode
          path={piecePath}
          source={source}
          skImage={skImage}
          row={piece.row}
          col={piece.col}
          cols={cols}
          rows={rows}
          tileSize={baseTileSize}
          originX={pad}
          originY={pad}
          elevated={elevated}
          highlighted={highlighted}
        />
      </Canvas>

      {/* Prosedürel modda harici font dosyası olmadan okunaklı numara etiketi */}
      {source.kind === 'procedural' && (
        <View pointerEvents="none" style={styles.labelCenter}>
          <View style={styles.labelPill}>
            <Text style={[styles.labelText, { fontSize: labelFontSize }]}>
              {piece.index + 1}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

export const JigsawPieceView = React.memo(JigsawPieceViewComponent);

const styles = StyleSheet.create({
  root: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelCenter: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelPill: {
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 999,
  },
  labelText: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: -0.2,
  },
});
