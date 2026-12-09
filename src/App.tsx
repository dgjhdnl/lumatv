/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { Maximize2, Minus, Plus, SlidersHorizontal, Tv } from 'lucide-react';
import { TV_MODEL_PROFILES, type TvModelProfile } from './data/tvModels';
import { BacklightConsole } from './components/BacklightConsole';
import { TvModelsDirectory } from './components/TvModelsDirectory';
import { AdbControlPanel } from './components/AdbControlPanel';
import { ApkBuilderPanel } from './components/ApkBuilderPanel';

type ActiveTab = 'console' | 'models' | 'adb' | 'apk';

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'console', label: 'Backlight Control' },
  { id: 'models', label: 'Singer & TV Models' },
  { id: 'adb', label: 'ADB Wi-Fi Control' },
  { id: 'apk', label: 'Android TV App' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('console');
  const [selectedModelId, setSelectedModelId] = useState<string>(() => {
    try {
      return localStorage.getItem('lumatv_model_id') || TV_MODEL_PROFILES[0].id;
    } catch {
      return TV_MODEL_PROFILES[0].id;
    }
  });

  const tvModel =
    TV_MODEL_PROFILES.find((m) => m.id === selectedModelId) ?? TV_MODEL_PROFILES[0];

  const [backlight, setBacklight] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('lumatv_backlight');
      return saved ? Number(saved) : tvModel.recommendedBacklightDefault;
    } catch {
      return tvModel.recommendedBacklightDefault;
    }
  });

  const [overlayDim, setOverlayDim] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('lumatv_overlay_dim');
      return saved ? Number(saved) : 0;
    } catch {
      return 0;
    }
  });

  const [warmthKelvin, setWarmthKelvin] = useState<number>(6500);
  const [gamma, setGamma] = useState<number>(1.0);
  const [lockAutoBrightness, setLockAutoBrightness] = useState<boolean>(true);
  const [fullscreenRequested, setFullscreenRequested] = useState<boolean>(false);

  const [apkVersionName, setApkVersionName] = useState<string>(() => {
    try {
      return localStorage.getItem('lumatv_apk_version_name') || '1.0.0';
    } catch {
      return '1.0.0';
    }
  });
  const [apkVersionCode, setApkVersionCode] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('lumatv_apk_version_code');
      return saved ? Math.max(1, Number.parseInt(saved, 10) || 1) : 1;
    } catch {
      return 1;
    }
  });
  const [githubRepo, setGithubRepo] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('lumatv_github_repo');
      if (!saved || saved === 'your-username/luma-tv') {
        return 'dgjhdnl/luma-tv';
      }
      return saved;
    } catch {
      return 'dgjhdnl/luma-tv';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('lumatv_model_id', selectedModelId);
      localStorage.setItem('lumatv_backlight', String(backlight));
      localStorage.setItem('lumatv_overlay_dim', String(overlayDim));
      localStorage.setItem('lumatv_apk_version_name', apkVersionName);
      localStorage.setItem('lumatv_apk_version_code', String(apkVersionCode));
      localStorage.setItem('lumatv_github_repo', githubRepo);
    } catch {
      // Ignore storage quota errors
    }
  }, [selectedModelId, backlight, overlayDim, apkVersionName, apkVersionCode, githubRepo]);

  const handleSelectModel = (model: TvModelProfile) => {
    setSelectedModelId(model.id);
    setBacklight(model.recommendedBacklightDefault);
  };

  const handleTriggerFullscreen = () => {
    setActiveTab('console');
    setFullscreenRequested(true);
  };

  return (
    <div className="min-h-screen bg-[#0B0F17] text-slate-100 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="border-b border-slate-800/90 bg-[#0B0F17]">
        <div className="max-w-[1440px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('console')}
            className="text-xl font-bold tracking-tight text-slate-50 font-display whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded"
          >
            LumaTV
          </button>

          {/* Zone 2: 4 Single-line Nav Links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-400"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    active
                      ? 'text-slate-50 border-amber-400'
                      : 'border-transparent hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleTriggerFullscreen}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0B0F17] bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>TV Fullscreen</span>
            </button>
          </div>
        </div>

        {/* Mobile Tab Switcher */}
        <nav
          aria-label="Mobile sections"
          className="flex md:hidden items-center gap-1 px-4 pb-2.5 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-slate-800 text-slate-50'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto px-6 py-8 flex flex-col lg:flex-row gap-8">
        {/* Left Hardware Rail (260px on desktop) */}
        <aside className="hidden lg:flex flex-col w-[260px] shrink-0 gap-6">
          {/* Active TV Profile Summary */}
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
              <Tv className="w-4 h-4 text-amber-400" />
              <span>Active TV Profile</span>
            </div>

            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-100 leading-snug">
                {tvModel.modelName}
              </div>
              <div className="text-xs text-slate-400">
                {tvModel.chassis} · {tvModel.androidVersions}
              </div>
            </div>

            <div className="border-t border-slate-800/80 pt-3 space-y-1">
              <div className="text-[11px] text-slate-400">Hidden Menu Code</div>
              <div className="text-xs font-mono text-amber-300">
                {tvModel.serviceMenuCode}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('models')}
              className="w-full px-3 py-2 text-xs font-medium text-slate-200 bg-[#0B0F17] border border-slate-800 rounded-lg hover:border-slate-600 transition-colors text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              Switch TV Model
            </button>
          </div>

          {/* Quick Remote Backlight Stepper */}
          <div className="bg-[#121824] border border-slate-800 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                <span>Quick Backlight</span>
              </div>
              <span className="text-sm font-mono tabular-nums font-semibold text-amber-400">
                {backlight}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setBacklight((v) => Math.max(5, v - 5))}
                className="inline-flex items-center justify-center gap-1 py-2.5 text-xs font-medium bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-200 hover:border-amber-400/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Minus className="w-3.5 h-3.5" />
                <span>5%</span>
              </button>
              <button
                type="button"
                onClick={() => setBacklight((v) => Math.min(100, v + 5))}
                className="inline-flex items-center justify-center gap-1 py-2.5 text-xs font-medium bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-200 hover:border-amber-400/60 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>5%</span>
              </button>
            </div>

            <div className="text-[11px] text-slate-400 leading-relaxed">
              Tip: Press <span className="font-mono text-slate-300">Shift + Left / Right</span> anytime to step backlight in 5% increments.
            </div>
          </div>
        </aside>

        {/* Main Viewport */}
        <main className="flex-1 min-w-0">
          {activeTab === 'console' && (
            <BacklightConsole
              tvModel={tvModel}
              backlight={backlight}
              setBacklight={setBacklight}
              overlayDim={overlayDim}
              setOverlayDim={setOverlayDim}
              warmthKelvin={warmthKelvin}
              setWarmthKelvin={setWarmthKelvin}
              gamma={gamma}
              setGamma={setGamma}
              lockAutoBrightness={lockAutoBrightness}
              setLockAutoBrightness={setLockAutoBrightness}
              isFullscreenRequest={fullscreenRequested}
              onFullscreenHandled={() => setFullscreenRequested(false)}
              onJumpToAdb={() => setActiveTab('adb')}
              onJumpToApk={() => setActiveTab('apk')}
            />
          )}

          {activeTab === 'models' && (
            <TvModelsDirectory
              selectedModelId={selectedModelId}
              onSelectModel={handleSelectModel}
              onProceedToApk={() => setActiveTab('apk')}
            />
          )}

          {activeTab === 'adb' && (
            <AdbControlPanel
              tvModel={tvModel}
              backlight={backlight}
              setBacklight={setBacklight}
              lockAutoBrightness={lockAutoBrightness}
            />
          )}

          {activeTab === 'apk' && (
            <ApkBuilderPanel
              tvModel={tvModel}
              backlight={backlight}
              overlayDim={overlayDim}
              warmthKelvin={warmthKelvin}
              versionName={apkVersionName}
              setVersionName={setApkVersionName}
              versionCode={apkVersionCode}
              setVersionCode={setApkVersionCode}
              githubRepo={githubRepo}
              setGithubRepo={setGithubRepo}
            />
          )}
        </main>
      </div>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-800/80 py-5 px-6">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>LumaTV — Display Backlight &amp; Calibration Utility for Android TV</span>
          <span>Compatible with Singer, Walton, MediaTek, MStar, Realtek, TCL, Xiaomi &amp; Hisense</span>
        </div>
      </footer>
    </div>
  );
}
