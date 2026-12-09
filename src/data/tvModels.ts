export type ChassisFamily =
  | 'MediaTek'
  | 'MStar'
  | 'Realtek'
  | 'Amlogic'
  | 'Google TV Reference';

export type ControlMethod =
  | 'System Brightness API'
  | 'Overlay Dimmer'
  | 'Vendor Picture Menu'
  | 'ADB Wi-Fi';

export interface TvModelProfile {
  id: string;
  brand: 'Singer' | 'TCL' | 'Hisense' | 'Xiaomi' | 'Walton / Vision' | 'Sony';
  modelName: string;
  seriesNote: string;
  chassis: ChassisFamily;
  androidVersions: string;
  whyHidden: string;
  remoteUnlockSteps: string[];
  serviceMenuCode: string;
  serviceMenuWarning: string;
  vendorPackage: string;
  vendorActivity: string;
  supportedMethods: ControlMethod[];
  recommendedBacklightDefault: number;
  supportsSystemBrightnessWrite: boolean;
}

export const TV_MODEL_PROFILES: TvModelProfile[] = [
  {
    id: 'singer-sleek-mtk',
    brand: 'Singer',
    modelName: 'Singer Sleek & Frameless Android TV (32" – 55")',
    seriesNote: 'SLE / SLED / Frameless FHD & 4K Android 9 / 11 Series',
    chassis: 'MediaTek',
    androidVersions: 'Android TV 9.0 / 11',
    whyHidden:
      'Android TV Settings hides panel LED PWM backlight. On MediaTek Singer boards, Backlight is separated inside the TV Picture HAL menu rather than Android DisplaySettings.',
    remoteUnlockSteps: [
      'Press the Settings (gear) or Menu button on the Singer remote while watching HDMI or Live TV (do not open from Android Home first).',
      'Navigate to Picture > Picture Mode > set to User or Standard.',
      'Scroll past Contrast/Brightness to Backlight or Energy Saving -> Backlight.',
      'If Backlight is still absent, press Menu then quickly dial 1147 on the numeric keypad to open the Factory Picture menu -> Panel Backlight.'
    ],
    serviceMenuCode: 'Menu -> 1147 (or Source -> 2580)',
    serviceMenuWarning:
      'Only adjust Backlight / PWM Duty or Picture Curve inside the service menu. Never modify LVDS Map, Panel ID, or VCOM voltage.',
    vendorPackage: 'com.mediatek.wwtv.tvcenter',
    vendorActivity: 'com.mediatek.wwtv.tvcenter.nav.TurnkeyUiMainActivity',
    supportedMethods: [
      'Overlay Dimmer',
      'System Brightness API',
      'Vendor Picture Menu',
      'ADB Wi-Fi',
    ],
    recommendedBacklightDefault: 65,
    supportsSystemBrightnessWrite: true,
  },
  {
    id: 'singer-qled-gtv',
    brand: 'Singer',
    modelName: 'Singer QLED / 4K Google TV (50" / 55" / 65")',
    seriesNote: 'SR50 / SR55 / SR65 Google TV & Android 11–12 UHD Series',
    chassis: 'Realtek',
    androidVersions: 'Android TV 11 / Google TV 12',
    whyHidden:
      'Google TV removes display brightness sliders from the system sidebar. On Realtek RTD2851 chassis, backlight PWM only surfaces inside the Realtek Picture Overlay or via Energy Saving.',
    remoteUnlockSteps: [
      'On the Singer remote, press Quick Settings (gear) while inside any HDMI input or YouTube video.',
      'Select Picture > Advanced Settings > Brightness / Backlight.',
      'If Eco / Energy Saving is set to Auto or High, switch it to Off or Custom so manual Backlight unlocks.',
      'For locked retail units, press Source -> 3138 or Menu -> 1969 to inspect the OEM Backlight PWM cap.'
    ],
    serviceMenuCode: 'Source -> 3138 (alt: Menu -> 1969)',
    serviceMenuWarning:
      'Exit the factory menu using Return/Exit without toggling Shipping Mode or Factory Reset.',
    vendorPackage: 'com.realtek.tv',
    vendorActivity: 'com.realtek.tv.TvMainActivity',
    supportedMethods: [
      'Overlay Dimmer',
      'Vendor Picture Menu',
      'ADB Wi-Fi',
      'System Brightness API',
    ],
    recommendedBacklightDefault: 70,
    supportsSystemBrightnessWrite: true,
  },
  {
    id: 'singer-mstar-hd',
    brand: 'Singer',
    modelName: 'Singer Smart Android TV (24" / 32" / 40" MStar Chassis)',
    seriesNote: 'MSD6683 / MSD6886 / T22 Entry Android TV Series',
    chassis: 'MStar',
    androidVersions: 'Android 9.0 / 10 (AOSP TV)',
    whyHidden:
      'Entry MStar Singer TVs ship with a stripped AOSP Settings APK that omits Display Brightness entirely and sometimes locks Backlight at 100% PWM to boost showroom brightness.',
    remoteUnlockSteps: [
      'Switch input to HDMI 1 or ATV, then press Menu on the Singer remote.',
      'Enter 1147 on the number pad to launch the MStar Factory Menu.',
      'Open Picture Settings (or Non-Linear Curve) -> Backlight and lower the default value from 100 to 60–75.',
      'Alternatively, install the LumaTV Android TV companion app to apply a persistent software dimmer overlay across all apps.'
    ],
    serviceMenuCode: 'Menu -> 1147 (alt: Input -> 2580)',
    serviceMenuWarning:
      'Record your original Backlight value before changing it. Do not change Mirror Mode or Key Test.',
    vendorPackage: 'mstar.factorymenu.ui',
    vendorActivity: 'mstar.factorymenu.ui.FactoryMenuActivity',
    supportedMethods: [
      'Overlay Dimmer',
      'ADB Wi-Fi',
      'Vendor Picture Menu',
      'System Brightness API',
    ],
    recommendedBacklightDefault: 58,
    supportsSystemBrightnessWrite: true,
  },
  {
    id: 'walton-vision-oem',
    brand: 'Walton / Vision',
    modelName: 'Walton / Vision / Skyworth OEM Android TV (32" – 55")',
    seriesNote: 'Compatible South Asian OEM MediaTek & MStar Android TVs',
    chassis: 'MediaTek',
    androidVersions: 'Android TV 9 / 11',
    whyHidden:
      'Shares the same MediaTek/MStar reference board used in many Singer TVs where Android Settings exposes only Resolution and Sound, hiding panel backlight.',
    remoteUnlockSteps: [
      'Press Settings > Device Preferences > Picture (only visible from TV/HDMI inputs on some builds).',
      'If Picture is missing from Device Preferences, press Menu + 1147 or Source + 3195.',
      'Use ADB Wi-Fi or the LumaTV Overlay Dimmer for instant room-adaptive dimming.'
    ],
    serviceMenuCode: 'Menu -> 1147 (alt: Source -> 3195)',
    serviceMenuWarning:
      'Avoid touching Aging Mode or Panel Type inside OEM service menus.',
    vendorPackage: 'com.mstar.tv.tvplayer.ui',
    vendorActivity: 'com.mstar.tv.tvplayer.ui.RootActivity',
    supportedMethods: [
      'Overlay Dimmer',
      'System Brightness API',
      'Vendor Picture Menu',
      'ADB Wi-Fi',
    ],
    recommendedBacklightDefault: 65,
    supportsSystemBrightnessWrite: true,
  },
  {
    id: 'tcl-android-tv',
    brand: 'TCL',
    modelName: 'TCL / iFFALCON Android & Google TV (P-Series / C-Series)',
    seriesNote: 'RT51 / MT9615 / Realtek Google TV',
    chassis: 'Realtek',
    androidVersions: 'Android TV 11 / Google TV 12',
    whyHidden:
      'Android system Settings hides brightness; TCL keeps Backlight nested inside Picture > Brightness Settings rather than Android Display.',
    remoteUnlockSteps: [
      'Press the Settings button on the TCL remote -> Picture -> Brightness Settings -> Brightness (controls LED backlight).',
      'Ensure Dynamic Brightness / Adaptive Brightness is set to Off.',
      'Service menu fallback: Picture -> Contrast -> dial 1950 (or 9735).'
    ],
    serviceMenuCode: 'Picture -> Contrast -> 1950 / 9735',
    serviceMenuWarning:
      'Do not trigger NVM Reset inside TCL service menus.',
    vendorPackage: 'com.tcl.tv',
    vendorActivity: 'com.tcl.tv.MainActivity',
    supportedMethods: [
      'Vendor Picture Menu',
      'Overlay Dimmer',
      'ADB Wi-Fi',
      'System Brightness API',
    ],
    recommendedBacklightDefault: 60,
    supportsSystemBrightnessWrite: false,
  },
  {
    id: 'xiaomi-mi-tv',
    brand: 'Xiaomi',
    modelName: 'Xiaomi Mi TV / Redmi Smart TV (4A / 4X / 5A / X-Series)',
    seriesNote: 'Amlogic T962 / T972 PatchWall & Android TV',
    chassis: 'Amlogic',
    androidVersions: 'Android TV 9 / 11',
    whyHidden:
      'Stock Android TV Settings on Mi TV omits brightness, while Xiaomi places Backlight inside its custom MiTvSettings overlay.',
    remoteUnlockSteps: [
      'Long-press the Mi/PatchWall button or Settings gear during playback -> Picture -> Backlight.',
      'Turn off Adaptive Backlight if brightness fluctuates in dark scenes.',
      'Amlogic builds respond reliably to ADB `settings put system screen_brightness`.'
    ],
    serviceMenuCode: 'Settings -> Picture -> Custom',
    serviceMenuWarning:
      'Keep HDMI CEC enabled if using external soundbars while adjusting Picture.',
    vendorPackage: 'com.xiaomi.mitv.settings',
    vendorActivity: 'com.xiaomi.mitv.settings.MainActivity',
    supportedMethods: [
      'System Brightness API',
      'ADB Wi-Fi',
      'Overlay Dimmer',
      'Vendor Picture Menu',
    ],
    recommendedBacklightDefault: 65,
    supportsSystemBrightnessWrite: true,
  },
  {
    id: 'hisense-android-tv',
    brand: 'Hisense',
    modelName: 'Hisense Android / Google TV (A6 / A7 / U6 Series)',
    seriesNote: 'MediaTek MT9602 / MT9612 Series',
    chassis: 'MediaTek',
    androidVersions: 'Android TV 11 / Google TV 12',
    whyHidden:
      'Backlight is tucked inside Picture -> Backlight Level and disabled whenever Automatic Light Sensor is enabled.',
    remoteUnlockSteps: [
      'Press Menu (three lines) on the Hisense remote -> Picture -> Backlight.',
      'Disable Automatic Light Sensor so the Backlight slider becomes editable.',
      'Service menu fallback: Audio -> Balance -> 1969.'
    ],
    serviceMenuCode: 'Audio -> Balance -> 1969',
    serviceMenuWarning:
      'Do not run Clear Chip / Factory Init inside the service menu.',
    vendorPackage: 'com.hisense.tv.settings',
    vendorActivity: 'com.hisense.tv.settings.MainActivity',
    supportedMethods: [
      'Vendor Picture Menu',
      'Overlay Dimmer',
      'ADB Wi-Fi',
    ],
    recommendedBacklightDefault: 68,
    supportsSystemBrightnessWrite: false,
  },
];

export interface BrightnessPreset {
  id: string;
  label: string;
  description: string;
  backlight: number;
  dimmerOverlay: number;
  warmthKelvin: number;
  gamma: number;
}

export const BRIGHTNESS_PRESETS: BrightnessPreset[] = [
  {
    id: 'night',
    label: 'Late Night',
    description: 'Low glare with warm eye-care tint for dark bedrooms',
    backlight: 25,
    dimmerOverlay: 42,
    warmthKelvin: 4200,
    gamma: 1.12,
  },
  {
    id: 'cinema',
    label: 'Cinema Room',
    description: 'Balanced 5500K contrast preserving shadow detail',
    backlight: 50,
    dimmerOverlay: 18,
    warmthKelvin: 5500,
    gamma: 1.05,
  },
  {
    id: 'living',
    label: 'Living Room',
    description: 'Comfortable everyday luminance with reduced harsh blue',
    backlight: 75,
    dimmerOverlay: 0,
    warmthKelvin: 6500,
    gamma: 1.0,
  },
  {
    id: 'daylight',
    label: 'Bright Daylight',
    description: 'Maximum panel output for sunlit rooms',
    backlight: 100,
    dimmerOverlay: 0,
    warmthKelvin: 7500,
    gamma: 0.94,
  },
];
