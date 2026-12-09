import React, { useMemo, useState } from 'react';
import { Check, Search, ShieldAlert, Tv } from 'lucide-react';
import { TV_MODEL_PROFILES, type TvModelProfile } from '../data/tvModels';

interface TvModelsDirectoryProps {
  selectedModelId: string;
  onSelectModel: (model: TvModelProfile) => void;
  onProceedToApk: () => void;
}

const BRAND_FILTERS = ['All', 'Singer', 'Walton / Vision', 'TCL', 'Xiaomi', 'Hisense'] as const;

export const TvModelsDirectory: React.FC<TvModelsDirectoryProps> = ({
  selectedModelId,
  onSelectModel,
  onProceedToApk,
}) => {
  const [brandFilter, setBrandFilter] = useState<(typeof BRAND_FILTERS)[number]>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredModels = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TV_MODEL_PROFILES.filter((m) => {
      if (brandFilter !== 'All' && m.brand !== brandFilter) return false;
      if (!q) return true;
      return (
        m.modelName.toLowerCase().includes(q) ||
        m.brand.toLowerCase().includes(q) ||
        m.chassis.toLowerCase().includes(q) ||
        m.seriesNote.toLowerCase().includes(q) ||
        m.serviceMenuCode.toLowerCase().includes(q)
      );
    });
  }, [brandFilter, searchQuery]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-800/80 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs text-slate-400">
            Hardware Compatibility &amp; Hidden Menu Guide
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-50 text-balance">
            Singer TV &amp; Compatible Android TV Models
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Select your television board profile to unlock hidden Picture Backlight remote codes and configure ADB &amp; APK hardware hooks automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={onProceedToApk}
          className="px-4 py-2 text-xs font-medium text-[#0B0F17] bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
        >
          Build App for Selected TV
        </button>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-[#121824] border border-slate-800 rounded-lg overflow-x-auto">
          {BRAND_FILTERS.map((brand) => (
            <button
              key={brand}
              type="button"
              onClick={() => setBrandFilter(brand)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                brandFilter === brand
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {brand}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Singer, MediaTek, 1147..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#121824] border border-slate-800 rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {/* Empty Search State */}
      {filteredModels.length === 0 ? (
        <div className="bg-[#121824] border border-slate-800 rounded-xl p-10 text-center space-y-3">
          <Tv className="w-8 h-8 text-slate-500 mx-auto" />
          <div className="text-sm font-medium text-slate-200">
            No matching TV chassis found
          </div>
          <p className="text-xs text-slate-400 max-w-md mx-auto">
            Try clearing your search or select the Singer Sleek MediaTek profile — it shares the standard Android TV Overlay Dimmer &amp; brightness hooks used on most models.
          </p>
          <button
            type="button"
            onClick={() => {
              setBrandFilter('All');
              setSearchQuery('');
            }}
            className="px-4 py-2 text-xs font-medium bg-slate-800 text-slate-100 rounded-lg hover:bg-slate-700"
          >
            Show All Models
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredModels.map((model) => {
            const isSelected = model.id === selectedModelId;
            return (
              <article
                key={model.id}
                className={`bg-[#121824] border rounded-xl p-6 flex flex-col justify-between gap-5 transition-colors ${
                  isSelected ? 'border-amber-400/70' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                        <span className="font-medium text-amber-400">{model.brand}</span>
                        <span aria-hidden="true">·</span>
                        <span>{model.chassis}</span>
                        <span aria-hidden="true">·</span>
                        <span>{model.androidVersions}</span>
                      </div>
                      <h2 className="text-lg font-semibold text-slate-50">
                        {model.modelName}
                      </h2>
                      <p className="text-xs text-slate-400">{model.seriesNote}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectModel(model)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                        isSelected
                          ? 'bg-amber-400 text-[#0B0F17]'
                          : 'bg-[#0B0F17] text-slate-200 border border-slate-700 hover:border-amber-400/60'
                      }`}
                    >
                      {isSelected && <Check className="w-3.5 h-3.5" />}
                      <span>{isSelected ? 'Selected' : 'Select TV'}</span>
                    </button>
                  </div>

                  <p className="text-xs leading-relaxed text-slate-300">
                    {model.whyHidden}
                  </p>

                  {/* Remote Unlock Sequence */}
                  <div className="space-y-2 border-t border-slate-800/80 pt-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-200">
                        Unlock Hidden Backlight Menu
                      </span>
                      <span className="font-mono text-amber-300">
                        {model.serviceMenuCode}
                      </span>
                    </div>
                    <ol className="space-y-1.5 text-xs text-slate-300 list-decimal list-inside">
                      {model.remoteUnlockSteps.map((step, i) => (
                        <li key={i} className="leading-relaxed">
                          {step}
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="space-y-3 border-t border-slate-800/80 pt-4">
                  <div className="flex items-start gap-2 text-xs text-amber-300/90">
                    <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{model.serviceMenuWarning}</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="font-mono truncate max-w-full">
                      Intent: {model.vendorPackage}
                    </span>
                    <span className="font-mono tabular-nums">
                      Default: {model.recommendedBacklightDefault}%
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
