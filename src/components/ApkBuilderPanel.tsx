import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FolderArchive,
  GitBranch,
  Minus,
  Plus,
} from 'lucide-react';
import type { TvModelProfile } from '../data/tvModels';
import {
  downloadAndroidTvProjectZip,
  generateAndroidTvProjectFiles,
} from '../utils/androidTvProject';

interface ApkBuilderPanelProps {
  tvModel: TvModelProfile;
  backlight: number;
  overlayDim: number;
  warmthKelvin: number;
  versionName: string;
  setVersionName: React.Dispatch<React.SetStateAction<string>>;
  versionCode: number;
  setVersionCode: React.Dispatch<React.SetStateAction<number>>;
  githubRepo: string;
  setGithubRepo: React.Dispatch<React.SetStateAction<string>>;
}

function bumpSemver(current: string, part: 'minor' | 'patch'): string {
  const cleaned = current.trim().replace(/^v/i, '');
  const parts = cleaned.split('.').map((n) => Number.parseInt(n, 10));
  const major = Number.isFinite(parts[0]) ? parts[0] : 1;
  const minor = Number.isFinite(parts[1]) ? parts[1] : 0;
  const patch = Number.isFinite(parts[2]) ? parts[2] : 0;
  if (part === 'minor') {
    return `${major}.${minor + 1}.0`;
  }
  return `${major}.${minor}.${patch + 1}`;
}

export const ApkBuilderPanel: React.FC<ApkBuilderPanelProps> = ({
  tvModel,
  backlight,
  overlayDim,
  warmthKelvin,
  versionName,
  setVersionName,
  versionCode,
  setVersionCode,
  githubRepo,
  setGithubRepo,
}) => {
  const [autoApplyOnBoot, setAutoApplyOnBoot] = useState(true);
  const [warmTintDefault, setWarmTintDefault] = useState(warmthKelvin < 6000);
  const [selectedFileIndex, setSelectedFileIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copiedGit, setCopiedGit] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);

  const cleanVersion = versionName.trim().replace(/^v/i, '') || '1.0.0';
  const cleanRepo =
    githubRepo
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/^\/+|\/+$/g, '') || 'dgjhdnl/luma-tv';
  const releaseTag = `v${cleanVersion}`;
  const githubReleaseUrl = `https://github.com/${cleanRepo}/releases/tag/${releaseTag}`;
  const directApkUrl = `https://github.com/${cleanRepo}/releases/latest/download/app-debug.apk`;

  const gitReleaseCommands = [
    `git init`,
    `git add .`,
    `git commit -m "LumaTV ${releaseTag} for ${tvModel.brand}"`,
    `git branch -M main`,
    `git remote add origin https://github.com/${cleanRepo}.git`,
    `git push -u origin main`,
    `git tag ${releaseTag}`,
    `git push origin ${releaseTag}`,
  ].join('\n');

  const files = useMemo(
    () =>
      generateAndroidTvProjectFiles({
        tvModel,
        defaultBacklight: backlight,
        defaultOverlayDim: overlayDim,
        warmTintEnabled: warmTintDefault,
        autoApplyOnBoot,
        versionName: cleanVersion,
        versionCode,
        githubRepo: cleanRepo,
      }),
    [
      tvModel,
      backlight,
      overlayDim,
      warmTintDefault,
      autoApplyOnBoot,
      cleanVersion,
      versionCode,
      cleanRepo,
    ]
  );

  const activeFile = files[selectedFileIndex] ?? files[0];

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCopyGit = async () => {
    try {
      await navigator.clipboard.writeText(gitReleaseCommands);
      setCopiedGit(true);
      setTimeout(() => setCopiedGit(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleBumpVersion = (part: 'minor' | 'patch') => {
    setVersionName((prev) => bumpSemver(prev, part));
    setVersionCode((prev) => Math.max(1, prev + 1));
  };

  const handleDownloadZip = async () => {
    setIsDownloading(true);
    try {
      await downloadAndroidTvProjectZip({
        tvModel,
        defaultBacklight: backlight,
        defaultOverlayDim: overlayDim,
        warmTintEnabled: warmTintDefault,
        autoApplyOnBoot,
        versionName: cleanVersion,
        versionCode,
        githubRepo: cleanRepo,
      });
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800/80 pb-6">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Kotlin · Android TV Leanback</span>
            <span aria-hidden="true">·</span>
            <span>{tvModel.brand} ({tvModel.chassis})</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-amber-300">
              {releaseTag} (Build {versionCode})
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 text-balance">
            Installable Android TV App &amp; GitHub Release Builder
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Configure your APK version, download the complete Android TV project, or push to your GitHub LumaTV repository so GitHub Actions compiles and publishes <span className="font-mono text-slate-300">LumaTV-{releaseTag}.apk</span> automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadZip}
          disabled={isDownloading}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-[#0B0F17] bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          <Download className="w-4 h-4" />
          <span>
            {isDownloading
              ? 'Bundling Project...'
              : `Download LumaTV ${releaseTag} (.zip)`}
          </span>
        </button>
      </div>

      {/* APK Version & GitHub LumaTV Page Configuration */}
      <div className="bg-[#121824] border border-slate-800 rounded-xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-amber-400" />
            <h2 className="text-sm font-semibold text-slate-100">
              APK Version &amp; GitHub LumaTV Release Page
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleBumpVersion('patch')}
              className="px-3 py-1.5 text-xs font-medium bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-200 hover:border-amber-400/60 transition-colors whitespace-nowrap shrink-0"
            >
              + Patch ({bumpSemver(cleanVersion, 'patch')})
            </button>
            <button
              type="button"
              onClick={() => handleBumpVersion('minor')}
              className="px-3 py-1.5 text-xs font-medium bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-200 hover:border-amber-400/60 transition-colors whitespace-nowrap shrink-0"
            >
              + Minor ({bumpSemver(cleanVersion, 'minor')})
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2">
            <label
              htmlFor="apk-version-name"
              className="block text-xs font-medium text-slate-200"
            >
              APK Version Name (<span className="font-mono text-slate-400">versionName</span>)
            </label>
            <input
              id="apk-version-name"
              type="text"
              value={versionName}
              onChange={(e) => setVersionName(e.target.value)}
              placeholder="1.0.0"
              className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-amber-400"
            />
            <p className="text-[11px] text-slate-400">
              GitHub Release Tag: <span className="font-mono text-amber-300">{releaseTag}</span>
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="apk-version-code"
              className="block text-xs font-medium text-slate-200"
            >
              Android Build Code (<span className="font-mono text-slate-400">versionCode</span>)
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Decrease version code"
                onClick={() => setVersionCode((c) => Math.max(1, c - 1))}
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-200 hover:border-amber-400/60 shrink-0"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <input
                id="apk-version-code"
                type="number"
                min={1}
                value={versionCode}
                onChange={(e) =>
                  setVersionCode(Math.max(1, Number.parseInt(e.target.value, 10) || 1))
                }
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums text-center bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                aria-label="Increase version code"
                onClick={() => setVersionCode((c) => c + 1)}
                className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-[#0B0F17] border border-slate-800 text-slate-200 hover:border-amber-400/60 shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Increment when upgrading an existing APK on TV
            </p>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="github-repo-input"
              className="block text-xs font-medium text-slate-200"
            >
              GitHub LumaTV Repository (<span className="font-mono text-slate-400">owner/repo</span>)
            </label>
            <input
              id="github-repo-input"
              type="text"
              value={githubRepo}
              onChange={(e) => setGithubRepo(e.target.value)}
              placeholder="dgjhdnl/luma-tv"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-[#0B0F17] border border-slate-800 rounded-lg text-slate-100 focus:outline-none focus:border-amber-400"
            />
            <p className="text-[11px] text-slate-400 truncate">
              Release URL: <span className="font-mono text-slate-300">{githubReleaseUrl}</span>
            </p>
          </div>
        </div>

        <div className="border-t border-slate-800/80 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-slate-300">
              Direct Latest APK Download URL (available after GitHub Actions release finishes)
            </div>
            <div className="text-xs font-mono text-amber-300 truncate mt-0.5">
              {directApkUrl}
            </div>
          </div>
          <a
            href={directApkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-200 hover:border-amber-400/60 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Open Release APK</span>
          </a>
        </div>

        {/* Git Publish Command Strip */}
        <div className="border-t border-slate-800/80 pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-300">
              Push with tag <span className="font-mono text-amber-300">{releaseTag}</span> to trigger <span className="font-mono text-slate-200">.github/workflows/build-apk.yml</span> and publish <span className="font-mono text-slate-200">LumaTV-{releaseTag}.apk</span> on GitHub Releases:
            </div>
            <button
              type="button"
              onClick={handleCopyGit}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0B0F17] border border-slate-700 rounded-lg text-slate-200 hover:border-amber-400/60 transition-colors shrink-0"
            >
              {copiedGit ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Git Commands</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-4 rounded-lg bg-[#0B0F17] border border-slate-800/80 text-xs font-mono text-sky-200/95 overflow-x-auto leading-relaxed">
            {gitReleaseCommands}
          </pre>
        </div>
      </div>

      {/* App Build Options */}
      <div className="bg-[#121824] border border-slate-800 rounded-xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-1">
          <div className="text-xs font-medium text-slate-400">Target TV Profile</div>
          <div className="text-sm font-semibold text-slate-100">{tvModel.modelName}</div>
          <div className="text-xs font-mono tabular-nums text-slate-400">
            Default: {backlight}% · Dimmer: {overlayDim}%
          </div>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-slate-200">
              Restore Dimmer on TV Power-On
            </div>
            <div className="text-[11px] text-slate-400">
              Includes <span className="font-mono">BootReceiver.kt</span>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={autoApplyOnBoot}
            onClick={() => setAutoApplyOnBoot((v) => !v)}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              autoApplyOnBoot
                ? 'bg-amber-500 border-amber-400'
                : 'bg-slate-800 border-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-[#0B0F17] transition-transform ${
                autoApplyOnBoot ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-slate-200">
              Default Warm Night Tint
            </div>
            <div className="text-[11px] text-slate-400">
              Reduces blue glare in dark rooms
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={warmTintDefault}
            onClick={() => setWarmTintDefault((v) => !v)}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              warmTintDefault
                ? 'bg-amber-500 border-amber-400'
                : 'bg-slate-800 border-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-[#0B0F17] transition-transform ${
                warmTintDefault ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Source Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* File Tree */}
        <div className="lg:col-span-4 bg-[#121824] border border-slate-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center gap-2 px-2 py-1.5 text-xs font-semibold text-slate-300 border-b border-slate-800/80">
            <FolderArchive className="w-4 h-4 text-amber-400" />
            <span>Project Files ({files.length})</span>
          </div>
          <div className="space-y-1 max-h-[480px] overflow-y-auto pr-1">
            {files.map((file, idx) => {
              const shortName = file.path.split('/').pop() ?? file.path;
              const isSelected = idx === selectedFileIndex;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setSelectedFileIndex(idx)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    isSelected
                      ? 'bg-amber-500/15 text-amber-200 border border-amber-400/40'
                      : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
                  }`}
                >
                  <FileCode2 className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium truncate">{shortName}</div>
                    <div className="text-[10px] font-mono text-slate-500 truncate">
                      {file.path}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Code Viewer */}
        <div className="lg:col-span-8 bg-[#121824] border border-slate-800 rounded-xl flex flex-col overflow-hidden">
          <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-slate-800 bg-[#0E131D]">
            <span className="text-xs font-mono text-slate-300 truncate">
              {activeFile.path}
            </span>
            <button
              type="button"
              onClick={handleCopyFile}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#121824] border border-slate-700 rounded-lg text-slate-200 hover:border-amber-400/60 transition-colors shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy File</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-5 text-xs font-mono text-slate-200 overflow-auto max-h-[480px] leading-relaxed bg-[#0B0F17] flex-1">
            {activeFile.content}
          </pre>
        </div>
      </div>
    </div>
  );
};
