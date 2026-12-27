'use client'

import { Plus, RotateCcw, X } from 'lucide-react'
import { useEditorStore } from '@/store/editor-store'
import { GRADIENT_PRESETS, SOLID_SWATCHES, VISUAL_WIRE_GRADIENT_BLINDS } from '@/lib/editor-utils'
import type { GradientBlindsBackground } from '@/lib/types'
import { ColorPicker } from './color-picker'

export function BackgroundPanel() {
  const page = useEditorStore((s) => s.pages[s.currentPage])
  const setBackground = useEditorStore((s) => s.setPageBackground)
  const setBackgroundLive = useEditorStore((s) => s.setPageBackgroundLive)
  const bg = page?.background

  const applySolid = (color: string) => {
    if (bg?.type === 'solid' && bg.color === color) return
    setBackground({ type: 'solid', color })
  }

  const applyGradient = (from: string, to: string, angle: number) => {
    if (bg?.type === 'gradient' && bg.from === from && bg.to === to && bg.angle === angle) return
    setBackground({ type: 'gradient', from, to, angle })
  }

  const applyBlindsPreset = () => {
    setBackground({
      type: 'gradient-blinds',
      colors: [...VISUAL_WIRE_GRADIENT_BLINDS.colors],
      blindCount: VISUAL_WIRE_GRADIENT_BLINDS.blindCount,
      angle: VISUAL_WIRE_GRADIENT_BLINDS.angle,
    })
  }

  const updateBlinds = (patch: Partial<Omit<GradientBlindsBackground, 'type'>>, commit = true) => {
    if (bg?.type !== 'gradient-blinds') return
    const next: GradientBlindsBackground = { ...bg, ...patch }
    if (commit) setBackground(next)
    else setBackgroundLive(next)
  }

  const blinds = bg?.type === 'gradient-blinds' ? bg : null

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4 pb-3 border-b border-white/[0.07]">
        <h3 className="font-bold text-sm">Background</h3>
        <p className="text-xs text-white/50 mt-0.5">Applies to the current page. White works great for print.</p>
      </div>
      <div className="flex-1 overflow-y-auto cv-scroll-dark p-4">
        <h4 className="text-xs font-semibold text-white/50 mb-2">Solid colors</h4>
        <div className="grid grid-cols-8 gap-1.5">
          {SOLID_SWATCHES.map((c) => (
            <button
              key={c}
              onClick={() => applySolid(c)}
              className={`h-7 w-7 rounded-md border border-white/15 hover:scale-110 transition-transform ${
                bg?.type === 'solid' && bg.color === c ? 'ring-2 ring-[#02C0CC] ring-offset-1 ring-offset-[#16181D]' : ''
              }`}
              style={{ background: c }}
              aria-label={`Background ${c}`}
            />
          ))}
        </div>

        <div className="mt-4 flex items-center gap-3">
          <span className="text-xs font-semibold text-white/50">Custom</span>
          <ColorPicker
            value={bg?.type === 'solid' ? bg.color : '#FFFFFF'}
            onChange={(color) => applySolid(color)}
            label="Custom background color"
          />
        </div>

        <h4 className="text-xs font-semibold text-white/50 mt-6 mb-2">Gradients</h4>
        <div className="grid grid-cols-4 gap-2">
          {GRADIENT_PRESETS.map((g, i) => (
            <button
              key={i}
              onClick={() => applyGradient(g.from, g.to, g.angle)}
              className={`h-16 rounded-lg border border-white/15 hover:scale-[1.03] transition-transform ${
                bg?.type === 'gradient' && bg.from === g.from && bg.to === g.to ? 'ring-2 ring-[#02C0CC] ring-offset-1 ring-offset-[#16181D]' : ''
              }`}
              style={{ background: `linear-gradient(${g.angle}deg, ${g.from}, ${g.to})` }}
              aria-label={`Gradient ${g.from} to ${g.to}`}
            />
          ))}
        </div>

        <h4 className="text-xs font-semibold text-white/50 mt-6 mb-2">Animated</h4>
        <button
          type="button"
          onClick={applyBlindsPreset}
          className={`w-full h-20 rounded-lg border border-white/15 hover:scale-[1.01] transition-transform relative overflow-hidden text-left ${
            blinds ? 'ring-2 ring-[#02C0CC] ring-offset-1 ring-offset-[#16181D]' : ''
          }`}
          style={{
            backgroundImage: [
              'radial-gradient(circle at 92% 10%, rgba(255,255,255,0.65) 0%, rgba(232,79,224,0.2) 32%, transparent 65%)',
              'repeating-linear-gradient(110deg, rgba(0,0,0,0.52) 0px, rgba(0,0,0,0.08) 12px, rgba(255,255,255,0.16) 13px, rgba(0,0,0,0.52) 26px)',
              `linear-gradient(110deg, ${VISUAL_WIRE_GRADIENT_BLINDS.colors.join(', ')})`,
            ].join(', '),
          }}
          aria-label="Gradient Blinds animated background"
        >
          <div className="absolute inset-x-0 bottom-0 px-2.5 py-1.5 bg-gradient-to-t from-black/75 to-transparent flex items-center justify-between">
            <span className="text-xs font-semibold text-white">Gradient Blinds</span>
            <span className="text-[10px] text-white/75">React Bits</span>
          </div>
        </button>

        {blinds && (
          <div className="mt-4 space-y-4 rounded-lg border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white/80">Gradient Blinds</span>
              <button
                type="button"
                onClick={applyBlindsPreset}
                className="inline-flex items-center gap-1 text-[11px] text-white/60 hover:text-white transition-colors"
                title="Reset to Visual Wire preset"
              >
                <RotateCcw size={12} /> Reset
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-[11px] font-medium text-white/60">Colors ({blinds.colors.length}/8)</span>
                {blinds.colors.length < 8 && (
                  <button
                    type="button"
                    onClick={() =>
                      updateBlinds({ colors: [...blinds.colors, blinds.colors[blinds.colors.length - 1] ?? '#2B3BFF'] })
                    }
                    className="inline-flex items-center gap-0.5 text-[11px] text-[#02C0CC] hover:text-[#4ADCE6]"
                  >
                    <Plus size={12} /> Add
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {blinds.colors.map((color, idx) => (
                  <div key={idx} className="relative group">
                    <ColorPicker
                      value={color}
                      label={`Blind color ${idx + 1}`}
                      onChange={(next, committed) => {
                        const colors = blinds.colors.slice()
                        colors[idx] = next
                        updateBlinds({ colors }, committed)
                      }}
                    />
                    {blinds.colors.length > 2 && (
                      <button
                        type="button"
                        onClick={() => updateBlinds({ colors: blinds.colors.filter((_, i) => i !== idx) })}
                        className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-[#16181D] border border-white/25 text-white/80 flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                        aria-label={`Remove color ${idx + 1}`}
                      >
                        <X size={9} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="blinds-count" className="text-[11px] font-medium text-white/60">
                  Bands
                </label>
                <span className="text-[11px] font-mono text-white/80">{blinds.blindCount}</span>
              </div>
              <input
                id="blinds-count"
                type="range"
                min={2}
                max={24}
                step={1}
                value={blinds.blindCount}
                onChange={(e) => updateBlinds({ blindCount: Number(e.target.value) }, false)}
                onPointerUp={(e) => updateBlinds({ blindCount: Number((e.target as HTMLInputElement).value) }, true)}
                onKeyUp={(e) => updateBlinds({ blindCount: Number((e.target as HTMLInputElement).value) }, true)}
                className="w-full accent-[#7630D7] cursor-pointer"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="blinds-angle" className="text-[11px] font-medium text-white/60">
                  Angle
                </label>
                <span className="text-[11px] font-mono text-white/80">{Math.round(blinds.angle)}°</span>
              </div>
              <input
                id="blinds-angle"
                type="range"
                min={-90}
                max={90}
                step={1}
                value={blinds.angle}
                onChange={(e) => updateBlinds({ angle: Number(e.target.value) }, false)}
                onPointerUp={(e) => updateBlinds({ angle: Number((e.target as HTMLInputElement).value) }, true)}
                onKeyUp={(e) => updateBlinds({ angle: Number((e.target as HTMLInputElement).value) }, true)}
                className="w-full accent-[#7630D7] cursor-pointer"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
