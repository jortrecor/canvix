'use client'

import Konva from 'konva'
import type { Background, GradientBlindsBackground } from '@/lib/types'
import { GRADIENT_BLINDS_DEFAULTS } from '@/lib/editor-utils'
import { renderGradientBlindsFrame, type GradientBlindsFrameState } from '@/components/react-bits/GradientBlinds'

/**
 * Shared mutable bridge between the editor store (autosave / export)
 * and the live Konva stage. Set by CanvasStage on mount.
 */
export const canvasBridge: {
  stage: Konva.Stage | null
  layer: Konva.Layer | null
  pageWidth: number
  pageHeight: number
  zoom: number
  pan: { x: number; y: number }
  fitToScreen: (() => void) | null
  refreshTransformer: (() => void) | null
  captureThumbnail: (() => Promise<string | null>) | null
  getBackground: (() => Background | null) | null
  getBgFrameState: (() => GradientBlindsFrameState | null) | null
} = {
  stage: null,
  layer: null,
  pageWidth: 1080,
  pageHeight: 1080,
  zoom: 1,
  pan: { x: 0, y: 0 },
  fitToScreen: null,
  refreshTransformer: null,
  captureThumbnail: null,
  getBackground: null,
  getBgFrameState: null,
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = (err) => reject(err)
    img.src = src
  })
}

async function compositeWithGradientBlinds(
  elementsUrl: string,
  bg: GradientBlindsBackground,
  width: number,
  height: number,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp',
  quality: number,
): Promise<string> {
  const outW = Math.max(1, Math.round(width))
  const outH = Math.max(1, Math.round(height))
  const out = document.createElement('canvas')
  out.width = outW
  out.height = outH
  const ctx = out.getContext('2d')
  if (!ctx) return elementsUrl

  const blindsCanvas = renderGradientBlindsFrame({
    ...GRADIENT_BLINDS_DEFAULTS,
    gradientColors: bg.colors,
    blindCount: bg.blindCount,
    angle: bg.angle,
    width: outW,
    height: outH,
    frame: canvasBridge.getBgFrameState?.() ?? null,
  })
  if (blindsCanvas) {
    ctx.drawImage(blindsCanvas, 0, 0, outW, outH)
    blindsCanvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext()
  } else {
    const rad = (bg.angle * Math.PI) / 180
    const grad = ctx.createLinearGradient(0, 0, Math.cos(rad) * outW, Math.sin(rad) * outH)
    const stops = bg.colors.length >= 2 ? bg.colors : [bg.colors[0] ?? '#7B2FF7', '#2B3BFF']
    stops.forEach((c, i) => grad.addColorStop(i / Math.max(1, stops.length - 1), c))
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, outW, outH)
  }

  const fg = await loadImage(elementsUrl)
  ctx.drawImage(fg, 0, 0, outW, outH)
  return out.toDataURL(mimeType, quality)
}

/**
 * Capture the current stage page as a dataURL, cropped & clipped to the page
 * bounds at the given output scale. Must be called while the desired page is shown.
 *
 * v0.31.4 (issue #128): captures the ELEMENTS layer only — the stage
 * canvas also carries the interaction layer (Transformer handles,
 * selection border, snap guides, marquee), which used to end up in
 * Recent-designs thumbnails and raster exports whenever they were
 * visible at capture time. The grid overlay (a named group inside
 * the elements layer, beneath the artwork) is hidden for the duration of
 * the capture and restored right after.
 *
 * Issue #145: `transparentBackground` skips the page background rect
 * (name="page-bg") for the capture, keeping the alpha channel — the
 * "no white box around my logo" export. Offered only for PNG/WebP,
 * the formats whose encoder keeps alpha (see src/lib/export-options.ts);
 * JPEG callers must not pass it (their encoder flattens to black).
 */
export async function captureStage(opts: {
  pixelScale: number
  mimeType?: 'image/png' | 'image/jpeg' | 'image/webp'
  quality?: number
  transparentBackground?: boolean
}): Promise<string> {
  const { stage, layer, pageWidth, pageHeight, zoom, pan } = canvasBridge
  if (!stage || !layer) throw new Error('Canvas not ready')

  const rect = {
    x: pan.x,
    y: pan.y,
    width: pageWidth * zoom,
    height: pageHeight * zoom,
  }

  const activeBg = canvasBridge.getBackground?.() ?? null
  const compositeBlinds = !opts.transparentBackground && activeBg?.type === 'gradient-blinds'

  // clip the elements layer to the page rect (in stage/screen coords)
  const prevClip = layer.clip()
  layer.clip({ x: rect.x, y: rect.y, width: rect.width, height: rect.height })

  // hide the grid for the capture (restored below, whatever happens)
  const grid = layer.findOne('.grid')
  const gridWasVisible = grid ? grid.visible() : false
  if (grid && gridWasVisible) grid.visible(false)
  // issue #145: skip the page background rect — the alpha channel
  // survives for PNG/WebP exports (restored in the same finally)
  const pageBg = layer.findOne('.page-bg')
  const bgWasVisible = pageBg ? pageBg.visible() : false
  if (pageBg && (opts.transparentBackground || compositeBlinds)) pageBg.visible(false)
  layer.batchDraw()
  try {
    await nextFrame()

    const url = layer.toDataURL({
      x: rect.x,
      y: rect.y,
      width: rect.width,
      height: rect.height,
      pixelRatio: opts.pixelScale / zoom,
      mimeType: compositeBlinds ? 'image/png' : (opts.mimeType ?? 'image/png'),
      quality: opts.quality ?? 0.92,
    })

    if (compositeBlinds && activeBg?.type === 'gradient-blinds') {
      return await compositeWithGradientBlinds(
        url,
        activeBg,
        pageWidth * opts.pixelScale,
        pageHeight * opts.pixelScale,
        opts.mimeType ?? 'image/png',
        opts.quality ?? 0.92,
      )
    }

    return url
  } finally {
    // restore clip + grid + page-background state
    if (prevClip) layer.clip(prevClip)
    else layer.clip(null)
    if (grid && gridWasVisible) grid.visible(true)
    if (pageBg && bgWasVisible) pageBg.visible(true)
    layer.batchDraw()
  }
}

/** Small thumbnail capture (max ~360px wide). */
export async function captureThumbnail(): Promise<string | null> {
  const { pageWidth } = canvasBridge
  if (!canvasBridge.stage) return null
  const scale = Math.min(360 / pageWidth, 1)
  try {
    return await captureStage({ pixelScale: scale, mimeType: 'image/jpeg', quality: 0.8 })
  } catch {
    return null
  }
}
