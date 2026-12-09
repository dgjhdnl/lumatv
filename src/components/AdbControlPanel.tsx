import React, { useState } from 'react';
import { Check, Copy, Download, Terminal } from 'lucide-react';
import type { TvModelProfile } from '../data/tvModels';

interface AdbControlPanelProps {
  tvModel: TvModelProfile;
  backlight: number;
  setBacklight: React.Dispatch<React.SetStateAction<number>>;
  lockAutoBrightness: boolean;
}

export const AdbControlPanel: React.FC<AdbControlPanelProps> = ({
  tvModel,
  backlight,
  setBacklight,
  lockAutoBrightness,
}) => {
  const [tvIp, setTvIp] = useState('192.168.1.105');
  const [adbPort, setAdbPort] = useState('5555');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const sanitizedIp = tvIp.trim() || '192.168.1.105';
  const sanitizedPort = adbPort.trim() || '5555';
  const targetEndpoint = `${sanitizedIp}:${sanitizedPort}`;
  const systemByte = Math.round((backlight / 100) * 255);

  const cmdSetBrightness = [
    `adb connect ${targetEndpoint}`,
    ...(lockAutoBrightness
      ? [`adb -s ${targetEndpoint} shell settings put system screen_brightness_mode 0`]
      : []),
    `adb -s ${targetEndpoint} shell settings put system screen_brightness ${systemByte}`,
  ].join('\n');

  const cmdOpenPictureMenu = [
    `adb connect ${targetEndpoint}`,
    `adb -s ${targetEndpoint} shell am start -n ${tvModel.vendorPackage}/${tvModel.vendorActivity}`,
    `# Fallback Android Display Settings:`,
    `adb -s ${targetEndpoint} shell am start -a android.settings.DISPLAY_SETTINGS`,
  ].join('\n');

  const cmdGrantAppPermissions = [
    `adb connect ${targetEndpoint}`,
    `adb -s ${targetEndpoint} shell appops set com.lumatv.backlight WRITE_SETTINGS allow`,
    `adb -s ${targetEndpoint} shell appops set com.lumatv.backlight SYSTEM_ALERT_WINDOW allow`,
  ].join('\n');

  const copyBlock = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Fallback ignored if clipboard denied
    }
  };

  const downloadScript = (platform: 'bat' | 'sh') => {
    const content =
      platform === 'bat'
        ? `@echo off
title LumaTV Singer Android TV Backlight Controller
echo Connecting to ${tvModel.brand} TV at ${targetEndpoint}...
adb connect ${targetEndpoint}
${lockAutoBrightness ? `adb -s ${targetEndpoint} shell settings put system screen_brightness_mode 0\n` : ''}adb -s ${targetEndpoint} shell settings put system screen_brightness ${systemByte}
echo Backlight set to ${backlight}%% (${systemByte}/255).
pause
`
        : `#!/usr/bin/env bash
set -e
echo "Connecting to ${tvModel.brand} TV at ${targetEndpoint}..."
adb connect ${targetEndpoint}
${lockAutoBrightness ? `adb -s ${targetEndpoint} shell settings put system screen_brightness_mode 0\n` : ''}adb -s ${targetEndpoint} shell settings put system screen_brightness ${systemByte}
echo "Backlight set to ${backlight}% (${systemByte}/255)."
`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      platform === 'bat'
        ? `singer_backlight_${backlight}pct.bat`
        : `singer_backlight_${backlight}pct.sh`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800/80 pb-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>{tvModel.brand}</span>
            <span aria-hidden="true">·</span>
            <span>{tvModel.chassis}</span>
            <span aria-hidden="true">·</span>
            <span>ADB Over Wi-Fi</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 text-balance">
            Wireless ADB Backlight Controller
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Even when Android TV hides the brightness slider in Settings, Android&apos;s system brightness register often still responds over Wi-Fi ADB from your PC or Android phone (Termux).
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => downloadScript('bat')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-200 bg-[#121824] border border-slate-800 rounded-lg hover:border-slate-600 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .bat (Windows)</span>
          </button>
          <button
            type="button"
            onClick={() => downloadScript('sh')}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[#0B0F17] bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .sh (Mac/Linux/Termux)</span>
          </button>
        </div>
      </div>

      {/* Configurator Bar */}
      <div className="bg-[#121824] border border-slate-800 rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-2">
          <label htmlFor="tv-ip-input" className="block text-xs font-medium text-slate-200">
            TV Local IP Address
          </label>
          <input
            id="tv-ip-input"
            type="text"
            value={tvIp}
            onChange={(e) => setTvIp(e.target.value)}
            placeholder="192.168.1.105"
            className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-amber-400"
          />
          <p className="text-[11px] text-slate-400">
            Find on TV: Settings &gt; Network &amp; Internet &gt; Status
          </p>
        </div>

        <div className="space-y-2">
          <label htmlFor="adb-port-input" className="block text-xs font-medium text-slate-200">
            ADB TCP Port
          </label>
          <input
            id="adb-port-input"
            type="text"
            value={adbPort}
            onChange={(e) => setAdbPort(e.target.value)}
            placeholder="5555"
            className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-amber-400"
          />
          <p className="text-[11px] text-slate-400">
            Default is <span className="font-mono">5555</span> (Android 11+ Wireless Debugging uses a 5-digit port)
          </p>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="adb-backlight-range" className="font-medium text-slate-200">
              Target Backlight
            </label>
            <span className="font-mono tabular-nums text-amber-400 font-semibold">
              {backlight}% ({systemByte}/255)
            </span>
          </div>
          <input
            id="adb-backlight-range"
            type="range"
            min={5}
            max={100}
            value={backlight}
            onChange={(e) => setBacklight(Number(e.target.value))}
            className="luma-slider w-full mt-2"
          />
          <p className="text-[11px] text-slate-400">
            Synced live with Backlight Control tab
          </p>
        </div>
      </div>

      {/* Command Blocks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#121824] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-slate-100">
                1. Set TV Backlight Brightness
              </h2>
              <p className="text-xs text-slate-400">
                Connects wirelessly and writes {systemByte}/255 to Android Display Settings
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyBlock('brightness', cmdSetBrightness)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-200 hover:border-amber-400/60 transition-colors shrink-0"
            >
              {copiedId === 'brightness' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-4 rounded-lg bg-[#0B0F17] border border-slate-800/80 text-xs font-mono text-amber-200/95 overflow-x-auto leading-relaxed">
            {cmdSetBrightness}
          </pre>
        </div>

        <div className="bg-[#121824] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h2 className="text-base font-semibold text-slate-100">
                2. Open Hidden {tvModel.brand} Picture Menu
              </h2>
              <p className="text-xs text-slate-400">
                Launches the OEM TV picture activity directly without factory remote codes
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyBlock('menu', cmdOpenPictureMenu)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-200 hover:border-amber-400/60 transition-colors shrink-0"
            >
              {copiedId === 'menu' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-4 rounded-lg bg-[#0B0F17] border border-slate-800/80 text-xs font-mono text-sky-200/95 overflow-x-auto leading-relaxed">
            {cmdOpenPictureMenu}
          </pre>
        </div>
      </div>

      {/* Permissions + TV Setup Guide */}
      <div className="bg-[#121824] border border-slate-800 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Terminal className="w-4 h-4 text-amber-400" />
            <span>Enable ADB Debugging on Singer TV</span>
          </div>
          <ol className="space-y-2 text-xs text-slate-300 list-decimal list-inside leading-relaxed">
            <li>Open TV <strong>Settings &gt; Device Preferences &gt; About</strong>.</li>
            <li>Scroll to <strong>Build</strong> and press <strong>OK</strong> 7 times until Developer Options unlocks.</li>
            <li>Go back to <strong>Device Preferences &gt; Developer Options</strong> and enable <strong>USB Debugging</strong> (or <strong>Network / ADB Debugging</strong>).</li>
            <li>Accept the &ldquo;Allow USB Debugging?&rdquo; prompt on your TV screen when running <span className="font-mono text-slate-200">adb connect</span>.</li>
          </ol>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                3. Grant Permissions to Sideloaded LumaTV App
              </h3>
              <p className="text-xs text-slate-400">
                Android TV often hides the &ldquo;Modify System Settings&rdquo; and &ldquo;Display Over Other Apps&rdquo; switches—grant them in one command:
              </p>
            </div>
            <button
              type="button"
              onClick={() => copyBlock('perms', cmdGrantAppPermissions)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-200 hover:border-amber-400/60 transition-colors shrink-0"
            >
              {copiedId === 'perms' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-4 rounded-lg bg-[#0B0F17] border border-slate-800/80 text-xs font-mono text-slate-200 overflow-x-auto leading-relaxed">
            {cmdGrantAppPermissions}
          </pre>
        </div>
      </div>
    </div>
  );
};
