import {
  Circle,
  Group,
  Image as SkiaImage,
  Line,
  LinearGradient,
  Path,
  Rect,
  Shadow,
  vec,
  type SkImage,
  type SkPath,
} from '@shopify/react-native-skia';
import React from 'react';
import type { PuzzleSource } from '../types/puzzle';

const PROCEDURAL_PALETTES: readonly (readonly [string, string, string, string])[] = [
  ['#F43F5E', '#F59E0B', '#10B981', '#6366F1'],
  ['#0EA5E9', '#38BDF8', '#34D399', '#10B981'],
  ['#8B5CF6', '#EC4899', '#F43F5E', '#FB923C'],
  ['#F59E0B', '#EF4444', '#8B5CF6', '#3B82F6'],
  ['#14B8A6', '#06B6D4', '#6366F1', '#A855F7'],
  ['#EC4899', '#F97316', '#EAB308', '#22C55E'],
  ['#2563EB', '#7C3AED', '#DB2777', '#F43F5E'],
  ['#059669', '#0D9488', '#0284C7', '#4F46E5'],
];

interface SkiaProceduralArtworkProps {
  x: number;
  y: number;
  width: number;
  height: number;
  seed?: number;
}

/**
 * Harici asset olmadan (Hızlı Test veya görseli henüz yüklenmemiş seviyeler için)
 * dikdörtgen (3×6) ve kare (N×N) tahta boyunca kesintisiz akan 2D renk geçişli
 * ve geometrik halkalı Skia arka plan çizimi.
 */
export const SkiaProceduralArtwork: React.FC<SkiaProceduralArtworkProps> =
  React.memo(({ x, y, width, height, seed = 0 }) => {
    const safeSeed = Math.max(0, Math.floor(seed));
    const palette =
      PROCEDURAL_PALETTES[safeSeed % PROCEDURAL_PALETTES.length];
    const minDim = Math.min(width, height);
    const ringShiftY = ((safeSeed % 5) - 2) * height * 0.08;
    const cx = x + width / 2;
    const cy = y + height / 2 + ringShiftY;

    return (
      <Group>
        {/* Ana çapraz çok renkli geçiş */}
        <Rect x={x} y={y} width={width} height={height}>
          <LinearGradient
            start={vec(x, y)}
            end={vec(x + width, y + height)}
            colors={[...palette]}
          />
        </Rect>

        {/* Dikey ışık/derinlik katmanı */}
        <Rect x={x} y={y} width={width} height={height}>
          <LinearGradient
            start={vec(x, y)}
            end={vec(x, y + height)}
            colors={[
              'rgba(15, 23, 42, 0.30)',
              'rgba(255, 255, 255, 0.06)',
              'rgba(15, 23, 42, 0.24)',
            ]}
          />
        </Rect>

        {/* Merkezi geometrik halkalar */}
        <Circle
          cx={cx}
          cy={cy}
          r={minDim * 0.44}
          style="stroke"
          strokeWidth={Math.max(2, minDim * 0.025)}
          color="rgba(255, 255, 255, 0.30)"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={minDim * 0.27}
          style="stroke"
          strokeWidth={Math.max(2, minDim * 0.028)}
          color="rgba(15, 23, 42, 0.26)"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={minDim * 0.12}
          color="rgba(255, 255, 255, 0.34)"
        />

        {/* Çapraz geometrik yön çizgileri */}
        <Line
          p1={vec(x, y)}
          p2={vec(x + width, y + height)}
          strokeWidth={Math.max(1.5, minDim * 0.016)}
          color="rgba(255, 255, 255, 0.24)"
        />
        <Line
          p1={vec(x + width, y)}
          p2={vec(x, y + height)}
          strokeWidth={Math.max(1.5, minDim * 0.016)}
          color="rgba(15, 23, 42, 0.20)"
        />
      </Group>
    );
  });

interface SkiaJigsawPieceNodeProps {
  path: SkPath;
  source: PuzzleSource;
  skImage: SkImage | null;
  row: number;
  col: number;
  cols: number;
  rows: number;
  tileSize: number;
  originX: number;
  originY: number;
  highlighted?: boolean;
  elevated?: boolean;
}

/**
 * Tek bir klasik yapboz parçasını Skia Canvas içinde:
 * 1) Kübik Bezier Skia Path ile kırparak (clip) görseli (fotoğraf/level asset veya prosedürel desen) çizer,
 * 2) Parça derinliği için ince iç gölge (inner shadow) ve net kenar çizgisi (stroke) ekler.
 */
export const SkiaJigsawPieceNode: React.FC<SkiaJigsawPieceNodeProps> =
  React.memo(
    ({
      path,
      source,
      skImage,
      row,
      col,
      cols,
      rows,
      tileSize,
      originX,
      originY,
      highlighted = false,
      elevated = false,
    }) => {
      const fullWidth = tileSize * cols;
      const fullHeight = tileSize * rows;
      const artX = originX - col * tileSize;
      const artY = originY - row * tileSize;
      const strokeWidth = Math.max(0.85, Math.min(2, tileSize * 0.026));
      const useBitmap =
        (source.kind === 'image' || source.kind === 'asset') && skImage !== null;

      return (
        <Group>
          {/* Havuzda veya sürüklenirken parçanın altında yumuşak dış gölge */}
          {elevated && (
            <Path path={path} color="rgba(0, 0, 0, 0.35)">
              <Shadow
                dx={0}
                dy={3}
                blur={5}
                color="rgba(0, 0, 0, 0.48)"
                shadowOnly
              />
            </Path>
          )}

          {/* Kilitli Skia Path maskesi (clipPath) */}
          <Group clip={path}>
            {useBitmap ? (
              <SkiaImage
                image={skImage}
                x={artX}
                y={artY}
                width={fullWidth}
                height={fullHeight}
                fit="cover"
              />
            ) : (
              <SkiaProceduralArtwork
                x={artX}
                y={artY}
                width={fullWidth}
                height={fullHeight}
                seed={source.kind === 'procedural' ? source.seed : 0}
              />
            )}

            {/* Klasik yapboz derinliği için ince iç gölge ve üst ışık */}
            <Path path={path} color="#000000">
              <Shadow
                dx={1.2}
                dy={1.2}
                blur={2.2}
                color="rgba(0, 0, 0, 0.45)"
                inner
                shadowOnly
              />
            </Path>
            <Path path={path} color="#FFFFFF">
              <Shadow
                dx={-0.9}
                dy={-0.9}
                blur={1.5}
                color="rgba(255, 255, 255, 0.32)"
                inner
                shadowOnly
              />
            </Path>
          </Group>

          {/* Kenar hatlarını belirginleştiren net kontur çizgisi */}
          <Path
            path={path}
            style="stroke"
            strokeWidth={highlighted ? strokeWidth * 1.9 : strokeWidth}
            color={highlighted ? '#34D399' : 'rgba(15, 23, 42, 0.72)'}
            strokeJoin="round"
            strokeCap="round"
          />
          {!highlighted && (
            <Path
              path={path}
              style="stroke"
              strokeWidth={strokeWidth * 0.45}
              color="rgba(255, 255, 255, 0.24)"
              strokeJoin="round"
              strokeCap="round"
            />
          )}
        </Group>
      );
    }
  );
