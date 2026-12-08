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
import type { GridSize, PuzzleSource } from '../types/puzzle';

interface SkiaProceduralArtworkProps {
  x: number;
  y: number;
  size: number;
}

/**
 * Hızlı Test modu için harici asset gerektirmeyen, tüm ızgara boyunca kesintisiz
 * akan 2D renk geçişli ve geometrik desenli Skia tabanlı arka plan çizimi.
 * Parça çıkıntıları (+1) komşu alana taştığında desen kesintisiz devam eder.
 */
export const SkiaProceduralArtwork: React.FC<SkiaProceduralArtworkProps> =
  React.memo(({ x, y, size }) => {
    const cx = x + size / 2;
    const cy = y + size / 2;

    return (
      <Group>
        {/* Yatay gökkuşağı renk geçişi */}
        <Rect x={x} y={y} width={size} height={size}>
          <LinearGradient
            start={vec(x, y)}
            end={vec(x + size, y + size * 0.35)}
            colors={['#F43F5E', '#F59E0B', '#10B981', '#0EA5E9', '#8B5CF6']}
          />
        </Rect>

        {/* Dikey derinlik/ışık geçişi (2D renk haritası) */}
        <Rect x={x} y={y} width={size} height={size}>
          <LinearGradient
            start={vec(x, y)}
            end={vec(x, y + size)}
            colors={[
              'rgba(15, 23, 42, 0.34)',
              'rgba(255, 255, 255, 0.05)',
              'rgba(255, 255, 255, 0.28)',
            ]}
          />
        </Rect>

        {/* Merkezi geometrik halkalar */}
        <Circle
          cx={cx}
          cy={cy}
          r={size * 0.42}
          style="stroke"
          strokeWidth={Math.max(2, size * 0.022)}
          color="rgba(255, 255, 255, 0.30)"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={size * 0.26}
          style="stroke"
          strokeWidth={Math.max(2, size * 0.026)}
          color="rgba(15, 23, 42, 0.26)"
        />
        <Circle
          cx={cx}
          cy={cy}
          r={size * 0.11}
          color="rgba(255, 255, 255, 0.34)"
        />

        {/* Çapraz geometrik yön çizgileri */}
        <Line
          p1={vec(x, y)}
          p2={vec(x + size, y + size)}
          strokeWidth={Math.max(1.5, size * 0.015)}
          color="rgba(255, 255, 255, 0.24)"
        />
        <Line
          p1={vec(x + size, y)}
          p2={vec(x, y + size)}
          strokeWidth={Math.max(1.5, size * 0.015)}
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
  gridSize: GridSize;
  tileSize: number;
  originX: number;
  originY: number;
  highlighted?: boolean;
  elevated?: boolean;
}

/**
 * Tek bir klasik yapboz parçasını Skia Canvas içinde:
 * 1) Kübik Bezier Skia Path ile kırparak (clip) fotoğrafı veya prosedürel deseni çizer,
 * 2) Parça derinliği için ince iç gölge (inner shadow) ve kenar vurgusu (stroke) ekler.
 */
export const SkiaJigsawPieceNode: React.FC<SkiaJigsawPieceNodeProps> =
  React.memo(
    ({
      path,
      source,
      skImage,
      row,
      col,
      gridSize,
      tileSize,
      originX,
      originY,
      highlighted = false,
      elevated = false,
    }) => {
      const fullSize = tileSize * gridSize;
      const artX = originX - col * tileSize;
      const artY = originY - row * tileSize;
      const strokeWidth = Math.max(0.85, Math.min(2, tileSize * 0.026));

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
            {source.kind === 'image' && skImage ? (
              <SkiaImage
                image={skImage}
                x={artX}
                y={artY}
                width={fullSize}
                height={fullSize}
                fit="cover"
              />
            ) : (
              <SkiaProceduralArtwork x={artX} y={artY} size={fullSize} />
            )}

            {/* Klasik karton/ahşap yapboz derinliği için ince iç gölge ve üst ışık */}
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
