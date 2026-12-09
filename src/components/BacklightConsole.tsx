import React, { useEffect, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RotateCcw,
  Sun,
  Moon,
  Eye,
  Monitor,
} from 'lucide-react';
import { BRIGHTNESS_PRESETS, type TvModelProfile } from '../data/tvModels';

export type CalibrationPattern = 'cinema' | 'pluge' | 'uniformity' | 'dimmer';

interface BacklightConsoleProps {
  tvModel: TvModelProfile;
  backlight: number;
  setBacklight: React.Dispatch<React.SetStateAction<number>>;
  overlayDim: number;
  setOverlayDim: React.Dispatch<React.SetStateAction<number>>;
  warmthKelvin: number;
  setWarmthKelvin: React.Dispatch<React.SetStateAction<number>>;
  gamma: number;
  setGamma: React.Dispatch<React.SetStateAction<number>>;
  lockAutoBrightness: boolean;
  setLockAutoBrightness: React.Dispatch<React.SetStateAction<boolean>>;
  isFullscreenRequest: boolean;
  onFullscreenHandled: () => void;
  onJumpToAdb: () => void;
  onJumpToApk: () => void;
}

export const BacklightConsole: React.FC<BacklightConsoleProps> = ({
  tvModel,
  backlight,
  setBacklight,
  overlayDim,
  setOverlayDim,
  warmthKelvin,
  setWarmthKelvin,
  gamma,
  setGamma,
  lockAutoBrightness,
  setLockAutoBrightness,
  isFullscreenRequest,
  onFullscreenHandled,
  onJumpToAdb,
  onJumpToApk,
}) => {
  const [pattern, setPattern] = useState<CalibrationPattern>('cinema');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const viewportRef = useRef<HTMLDivElement>(null);

  const systemBrightnessByte = Math.round((backlight / 100) * 255);
  const effectiveLuminance = Math.round(backlight * (1 - overlayDim / 100));

  // Map Kelvin (4000K-9300K) to a subtle CSS sepia/warmth overlay
  const warmthOpacity =
    warmthKelvin < 6500 ? ((6500 - warmthKelvin) / 2500) * 0.28 : 0;
  const coolOpacity =
    warmthKelvin > 6500 ? ((warmthKelvin - 6500) / 2800) * 0.14 : 0;

  const toggleFullscreen = async () => {
    const el = viewportRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback if iframe blocks native fullscreen
      setIsFullscreen((prev) => !prev);
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (isFullscreenRequest) {
      toggleFullscreen();
      onFullscreenHandled();
    }
  }, [isFullscreenRequest, onFullscreenHandled]);

  // TV Remote / Keyboard D-Pad shortcuts when viewport is focused or fullscreen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (e.key === 'ArrowRight' && (isFullscreen || e.shiftKey)) {
        e.preventDefault();
        setBacklight((prev) => Math.min(100, prev + 5));
      } else if (e.key === 'ArrowLeft' && (isFullscreen || e.shiftKey)) {
        e.preventDefault();
        setBacklight((prev) => Math.max(5, prev - 5));
      } else if (e.key === 'ArrowUp' && isFullscreen) {
        e.preventDefault();
        setOverlayDim((prev) => Math.max(0, prev - 5));
      } else if (e.key === 'ArrowDown' && isFullscreen) {
        e.preventDefault();
        setOverlayDim((prev) => Math.min(85, prev + 5));
      } else if (e.key === 'Escape' && isFullscreen && !document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen, setBacklight, setOverlayDim]);

  const applyPreset = (presetId: string) => {
    const found = BRIGHTNESS_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setBacklight(found.backlight);
    setOverlayDim(found.dimmerOverlay);
    setWarmthKelvin(found.warmthKelvin);
    setGamma(found.gamma);
  };

  const resetDefaults = () => {
    setBacklight(tvModel.recommendedBacklightDefault);
    setOverlayDim(0);
    setWarmthKelvin(6500);
    setGamma(1.0);
    setLockAutoBrightness(true);
  };

  // Visual filter applied to the TV screen simulation
  const simulatedBrightness = Math.max(0.12, (backlight / 100) * (1 - overlayDim / 100));
  const simulatedContrast = gamma;

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800/80 pb-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>{tvModel.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{tvModel.chassis} Chassis</span>
            <span aria-hidden="true">·</span>
            <span>{tvModel.androidVersions}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 text-balance">
            Backlight &amp; Screen Brightness Control
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Calibrate target LED backlight output, test software glare attenuation in fullscreen on your TV browser, and sync exact values to ADB or the installable Android TV app.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={resetDefaults}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-300 bg-[#121824] border border-slate-800 rounded-lg hover:bg-slate-800/70 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Profile</span>
          </button>
        </div>
      </div>

      {/* Main Split: Left Hardware Controls / Right Live TV Preview Viewport */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-stretch">
        {/* Controls Column (5 cols) */}
        <div className="xl:col-span-5 bg-[#121824] border border-slate-800 rounded-xl p-6 flex flex-col justify-between gap-6">
          <div className="space-y-6">
            {/* Master Backlight Control */}
            <div className="space-y-3">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <label
                    htmlFor="master-backlight-slider"
                    className="text-sm font-semibold text-slate-100"
                  >
                    Master Backlight Level
                  </label>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Maps to Android register <span className="font-mono tabular-nums text-slate-300">{systemBrightnessByte} / 255</span>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-3xl font-semibold font-mono tabular-nums text-amber-400">
                    {backlight}%
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  aria-label="Decrease backlight by 5 percent"
                  onClick={() => setBacklight((v) => Math.max(5, v - 5))}
                  className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[#0B0F17] border border-slate-700 text-slate-200 hover:border-amber-400/60 hover:text-amber-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shrink-0"
                >
                  <Minus className="w-4 h-4" />
                </button>

                <input
                  id="master-backlight-slider"
                  type="range"
                  min={5}
                  max={100}
                  step={1}
                  value={backlight}
                  onChange={(e) => setBacklight(Number(e.target.value))}
                  className="luma-slider w-full"
                />

                <button
                  type="button"
                  aria-label="Increase backlight by 5 percent"
                  onClick={() => setBacklight((v) => Math.min(100, v + 5))}
                  className="inline-flex items-center justify-center w-11 h-11 rounded-lg bg-[#0B0F17] border border-slate-700 text-slate-200 hover:border-amber-400/60 hover:text-amber-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-5 space-y-5">
              {/* Software Overlay Dimmer */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="overlay-dim-slider" className="font-medium text-slate-200">
                    Overlay Glare Dimmer (For Locked PWM Panels)
                  </label>
                  <span className="font-mono tabular-nums text-sky-400 font-medium">
                    -{overlayDim}%
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    aria-label="Decrease overlay dimmer by 5 percent"
                    onClick={() => setOverlayDim((v) => Math.max(0, v - 5))}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-300 hover:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shrink-0"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <input
                    id="overlay-dim-slider"
                    type="range"
                    min={0}
                    max={85}
                    step={1}
                    value={overlayDim}
                    onChange={(e) => setOverlayDim(Number(e.target.value))}
                    className="luma-slider w-full"
                  />
                  <button
                    type="button"
                    aria-label="Increase overlay dimmer by 5 percent"
                    onClick={() => setOverlayDim((v) => Math.min(85, v + 5))}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-300 hover:border-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Color Temperature */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="warmth-slider" className="font-medium text-slate-200">
                    Color Temperature &amp; Night Filter
                  </label>
                  <span className="font-mono tabular-nums text-slate-300">
                    {warmthKelvin}K
                  </span>
                </div>
                <input
                  id="warmth-slider"
                  type="range"
                  min={4000}
                  max={9300}
                  step={100}
                  value={warmthKelvin}
                  onChange={(e) => setWarmthKelvin(Number(e.target.value))}
                  className="luma-slider w-full"
                />
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>4000K Warm Amber</span>
                  <span>6500K Reference</span>
                  <span>9300K Cool</span>
                </div>
              </div>

              {/* Gamma Compensation */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label htmlFor="gamma-slider" className="font-medium text-slate-200">
                    Shadow Contrast Compensation
                  </label>
                  <span className="font-mono tabular-nums text-slate-300">
                    {gamma.toFixed(2)}
                  </span>
                </div>
                <input
                  id="gamma-slider"
                  type="range"
                  min={0.8}
                  max={1.4}
                  step={0.02}
                  value={gamma}
                  onChange={(e) => setGamma(Number(e.target.value))}
                  className="luma-slider w-full"
                />
              </div>

              {/* Lock Auto-Brightness Toggle */}
              <div className="flex items-center justify-between gap-4 pt-1">
                <div>
                  <div className="text-xs font-medium text-slate-200">
                    Disable Adaptive Eco Dimming
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Forces <span className="font-mono">screen_brightness_mode = 0</span>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={lockAutoBrightness}
                  onClick={() => setLockAutoBrightness((v) => !v)}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    lockAutoBrightness
                      ? 'bg-amber-500 border-amber-400'
                      : 'bg-slate-800 border-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-[#0B0F17] transition-transform ${
                      lockAutoBrightness ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Room Quick Presets */}
            <div className="border-t border-slate-800/80 pt-5 space-y-2.5">
              <div className="text-xs font-medium text-slate-300">Room Environment Presets</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-2">
                {BRIGHTNESS_PRESETS.map((preset) => {
                  const isActive =
                    backlight === preset.backlight && overlayDim === preset.dimmerOverlay;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`px-3 py-2.5 rounded-lg border text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        isActive
                          ? 'bg-amber-500/10 border-amber-400/60 text-amber-200'
                          : 'bg-[#0B0F17] border-slate-800 text-slate-300 hover:border-slate-700 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-semibold whitespace-nowrap truncate">
                        {preset.label}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-400 mt-0.5">
                        {preset.backlight}% · {preset.warmthKelvin}K
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Direct Action Links to Deploy to TV */}
          <div className="border-t border-slate-800/80 pt-4 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-400">
              Effective Output: <strong className="font-mono tabular-nums text-slate-200">{effectiveLuminance}%</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onJumpToAdb}
                className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-[#0B0F17] border border-slate-700 rounded-lg hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                Send via ADB
              </button>
              <button
                type="button"
                onClick={onJumpToApk}
                className="px-3 py-1.5 text-xs font-medium text-[#0B0F17] bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                Get TV App
              </button>
            </div>
          </div>
        </div>

        {/* Live TV Calibration & Preview Viewport (7 cols) */}
        <div className="xl:col-span-7 bg-[#121824] border border-slate-800 rounded-xl p-6 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-[#0B0F17] border border-slate-800 rounded-lg overflow-x-auto">
              {(
                [
                  { id: 'cinema', label: 'Cinema Scene' },
                  { id: 'pluge', label: 'Black Level (PLUGE)' },
                  { id: 'uniformity', label: 'White & Uniformity' },
                  { id: 'dimmer', label: 'Night Dimmer Test' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setPattern(tab.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    pattern === tab.id
                      ? 'bg-slate-800 text-slate-50'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#0B0F17] border border-slate-700 rounded-lg hover:border-amber-400/60 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span>Exit Fullscreen</span>
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Open Fullscreen on TV</span>
                </>
              )}
            </button>
          </div>

          {/* TV Bezel Frame */}
          <div
            ref={viewportRef}
            className={`relative flex-1 min-h-[380px] rounded-xl overflow-hidden border border-slate-800 bg-black flex flex-col justify-between select-none ${
              isFullscreen && !document.fullscreenElement
                ? 'fixed inset-0 z-50 rounded-none border-0'
                : ''
            }`}
          >
            {/* Simulated Panel Output Layer */}
            <div
              className="absolute inset-0 transition-[filter] duration-150"
              style={{
                filter: `brightness(${simulatedBrightness.toFixed(3)}) contrast(${simulatedContrast.toFixed(2)})`,
              }}
            >
              {pattern === 'cinema' && (
                <div className="w-full h-full relative bg-gradient-to-b from-[#0f172a] via-[#131d33] to-[#05080f] flex flex-col justify-between p-8">
                  {/* Architectural Window Light Simulation SVG */}
                  <svg
                    viewBox="0 0 800 420"
                    className="w-full h-full object-contain"
                    aria-label="Luminance calibration gradient scene"
                  >
                    <defs>
                      <radialGradient id="sunGlow" cx="72%" cy="28%" r="48%">
                        <stop offset="0%" stopColor="#fef3c7" stopOpacity="0.92" />
                        <stop offset="35%" stopColor="#f59e0b" stopOpacity="0.35" />
                        <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
                      </radialGradient>
                      <linearGradient id="horizonGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1e293b" />
                        <stop offset="55%" stopColor="#0f172a" />
                        <stop offset="100%" stopColor="#020617" />
                      </linearGradient>
                    </defs>
                    <rect width="800" height="420" fill="url(#horizonGrad)" />
                    <circle cx="575" cy="115" r="190" fill="url(#sunGlow)" />
                    <circle cx="575" cy="115" r="34" fill="#fffbeb" opacity="0.95" />
                    {/* Silhouette mountain planes for shadow separation testing */}
                    <path
                      d="M0 300 L140 220 L290 275 L460 190 L630 260 L800 205 L800 420 L0 420 Z"
                      fill="#111827"
                    />
                    <path
                      d="M0 345 L190 290 L380 330 L560 275 L800 325 L800 420 L0 420 Z"
                      fill="#070b12"
                    />
                    {/* 11-step Grayscale Strip along bottom */}
                    {Array.from({ length: 11 }).map((_, idx) => {
                      const lum = Math.round((idx / 10) * 255);
                      return (
                        <rect
                          key={idx}
                          x={60 + idx * 62}
                          y={368}
                          width={60}
                          height={26}
                          fill={`rgb(${lum},${lum},${lum})`}
                        />
                      );
                    })}
                  </svg>
                </div>
              )}

              {pattern === 'pluge' && (
                <div className="w-full h-full bg-black flex flex-col justify-center items-center p-8 gap-6">
                  <div className="text-center space-y-1">
                    <div className="text-sm font-medium text-slate-300">
                      PLUGE Near-Black Shadow Detail Test
                    </div>
                    <div className="text-xs text-slate-500">
                      Bar 2% and 4% should remain barely distinguishable from 0% reference black
                    </div>
                  </div>
                  <div className="grid grid-cols-6 w-full max-w-2xl h-56 border border-slate-900">
                    {[
                      { label: '0%', rgb: 0 },
                      { label: '2%', rgb: 5 },
                      { label: '4%', rgb: 10 },
                      { label: '8%', rgb: 20 },
                      { label: '16%', rgb: 41 },
                      { label: '32%', rgb: 82 },
                    ].map((bar) => (
                      <div
                        key={bar.label}
                        className="flex flex-col items-center justify-end pb-3"
                        style={{ backgroundColor: `rgb(${bar.rgb},${bar.rgb},${bar.rgb})` }}
                      >
                        <span className="text-xs font-mono tabular-nums text-slate-400">
                          {bar.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pattern === 'uniformity' && (
                <div className="w-full h-full bg-[#18181b] flex flex-col justify-center items-center p-8 gap-6">
                  <div className="text-center space-y-1">
                    <div className="text-sm font-medium text-slate-200">
                      White Clipping &amp; 9-Zone LED Backlight Uniformity
                    </div>
                    <div className="text-xs text-slate-400">
                      Check corners for edge-lit clouding and verify 96%–100% steps stay distinct
                    </div>
                  </div>
                  <div className="grid grid-cols-5 w-full max-w-2xl h-32 border border-slate-700">
                    {[
                      { label: '85%', rgb: 217 },
                      { label: '90%', rgb: 230 },
                      { label: '94%', rgb: 240 },
                      { label: '97%', rgb: 247 },
                      { label: '100%', rgb: 255 },
                    ].map((bar) => (
                      <div
                        key={bar.label}
                        className="flex flex-col items-center justify-end pb-2"
                        style={{ backgroundColor: `rgb(${bar.rgb},${bar.rgb},${bar.rgb})` }}
                      >
                        <span className="text-xs font-mono tabular-nums text-slate-800 font-semibold">
                          {bar.label}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-3 gap-2 w-full max-w-2xl h-28">
                    {Array.from({ length: 9 }).map((_, idx) => (
                      <div
                        key={idx}
                        className="bg-[#4b5563] flex items-center justify-center text-[11px] font-mono tabular-nums text-slate-200"
                      >
                        Zone {idx + 1}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {pattern === 'dimmer' && (
                <div className="w-full h-full bg-[#1e2430] flex flex-col items-center justify-center p-8 text-center gap-3">
                  <Moon className="w-8 h-8 text-amber-300/80" />
                  <div className="text-base font-medium text-slate-100">
                    Fullscreen Glare Attenuation Preview
                  </div>
                  <p className="text-xs text-slate-300 max-w-md">
                    Use Left/Right arrows on your Singer TV remote in fullscreen mode to test comfortable night viewing brightness.
                  </p>
                </div>
              )}
            </div>

            {/* Warm / Cool Color Temperature Overlay */}
            {warmthOpacity > 0 && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ backgroundColor: `rgba(255, 138, 20, ${warmthOpacity.toFixed(3)})` }}
              />
            )}
            {coolOpacity > 0 && (
              <div
                className="absolute inset-0 pointer-events-none"
                style={{ backgroundColor: `rgba(125, 211, 252, ${coolOpacity.toFixed(3)})` }}
              />
            )}

            {/* Subtle Top/Bottom OSD Bar inside TV Frame */}
            <div className="relative z-10 flex items-center justify-between px-5 py-3 bg-gradient-to-b from-black/75 to-transparent text-xs text-slate-300">
              <div className="flex items-center gap-2">
                <Monitor className="w-3.5 h-3.5 text-amber-400" />
                <span className="font-medium text-slate-100">{tvModel.brand} Calibration Frame</span>
              </div>
              <span className="font-mono tabular-nums text-slate-300">
                {backlight}% Backlight · -{overlayDim}% Dimmer · {warmthKelvin}K
              </span>
            </div>

            {isFullscreen && (
              <div className="relative z-10 flex items-center justify-between gap-4 px-6 py-4 bg-black/80 border-t border-slate-800">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setBacklight((v) => Math.max(5, v - 5))}
                    className="px-4 py-2 text-xs font-medium bg-slate-900 border border-slate-700 rounded-lg text-slate-100 hover:border-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    Backlight −5%
                  </button>
                  <button
                    type="button"
                    onClick={() => setBacklight((v) => Math.min(100, v + 5))}
                    className="px-4 py-2 text-xs font-medium bg-slate-900 border border-slate-700 rounded-lg text-slate-100 hover:border-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    Backlight +5%
                  </button>
                </div>
                <div className="text-xs text-slate-400 hidden sm:block">
                  Remote Keys: Left / Right adjust Backlight · Up / Down adjust Dimmer
                </div>
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  className="px-4 py-2 text-xs font-medium bg-amber-400 text-[#0B0F17] rounded-lg hover:bg-amber-300"
                >
                  Exit Fullscreen
                </button>
              </div>
            )}
          </div>

          {/* 3-metric Summary Row below Viewport */}
          <div className="grid grid-cols-3 gap-4 pt-1">
            <div className="p-3 rounded-lg bg-[#0B0F17] border border-slate-800/80">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Android Brightness</span>
              </div>
              <div className="text-base font-semibold font-mono tabular-nums text-slate-100 mt-1">
                {systemBrightnessByte} / 255
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B0F17] border border-slate-800/80">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Eye className="w-3.5 h-3.5 text-sky-400" />
                <span>Effective Luminance</span>
              </div>
              <div className="text-base font-semibold font-mono tabular-nums text-slate-100 mt-1">
                {effectiveLuminance}%
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B0F17] border border-slate-800/80">
              <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                <Monitor className="w-3.5 h-3.5 text-slate-400" />
                <span>Recommended Method</span>
              </div>
              <div className="text-xs font-medium text-slate-100 mt-1.5 truncate">
                {tvModel.supportedMethods[0]}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
