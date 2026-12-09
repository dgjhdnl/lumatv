import JSZip from 'jszip';
import type { TvModelProfile } from '../data/tvModels';

export interface GeneratedFile {
  path: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'markdown' | 'yaml';
  content: string;
}

export interface ApkBuildConfig {
  tvModel: TvModelProfile;
  defaultBacklight: number;
  defaultOverlayDim: number;
  warmTintEnabled: boolean;
  autoApplyOnBoot: boolean;
  versionName: string;
  versionCode: number;
  githubRepo: string;
}

export function generateAndroidTvProjectFiles(config: ApkBuildConfig): GeneratedFile[] {
  const {
    tvModel,
    defaultBacklight,
    defaultOverlayDim,
    warmTintEnabled,
    autoApplyOnBoot,
    versionName,
    versionCode,
    githubRepo,
  } = config;
  const cleanVersionName = versionName.trim().replace(/^v/i, '') || '1.0.0';
  const cleanVersionCode = Math.max(1, Math.floor(versionCode || 1));
  const cleanRepo =
    githubRepo
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/\.git$/i, '')
      .replace(/^\/+|\/+$/g, '') || 'dgjhdnl/luma-tv';
  const defaultSystemByte = Math.round((defaultBacklight / 100) * 255);

  const androidManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:tools="http://schemas.android.com/tools">

    <!-- Required for Android TV hardware backlight / system screen_brightness writes -->
    <uses-permission android:name="android.permission.WRITE_SETTINGS"
        tools:ignore="ProtectedPermissions" />

    <!-- Required for universal overlay dimmer over HDMI, Netflix, YouTube & Live TV -->
    <uses-permission android:name="android.permission.SYSTEM_ALERT_WINDOW" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_SPECIAL_USE" />
    ${autoApplyOnBoot ? '<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />' : ''}

    <!-- Android TV Leanback declarations -->
    <uses-feature
        android:name="android.software.leanback"
        android:required="false" />
    <uses-feature
        android:name="android.hardware.touchscreen"
        android:required="false" />

    <application
        android:allowBackup="true"
        android:banner="@drawable/tv_banner"
        android:icon="@drawable/ic_launcher"
        android:label="@string/app_name"
        android:supportsRtl="true"
        android:theme="@style/Theme.LumaTV">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTask">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
                <category android:name="android.intent.category.LEANBACK_LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".BacklightOverlayService"
            android:enabled="true"
            android:exported="false"
            android:foregroundServiceType="specialUse">
            <property
                android:name="android.app.PROPERTY_SPECIAL_USE_FGS_SUBTYPE"
                android:value="TV screen dimmer overlay" />
        </service>
        ${
          autoApplyOnBoot
            ? `
        <receiver
            android:name=".BootReceiver"
            android:enabled="true"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.BOOT_COMPLETED" />
            </intent-filter>
        </receiver>`
            : ''
        }
    </application>
</manifest>
`;

  const mainActivityKt = `package com.lumatv.backlight

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.KeyEvent
import android.widget.Button
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AppCompatActivity
import kotlin.math.roundToInt

/**
 * LumaTV Backlight Controller for ${tvModel.brand} (${tvModel.chassis} Chassis)
 * Full 10-foot D-Pad navigation for TV remote Up/Down/Left/Right/OK keys.
 */
class MainActivity : AppCompatActivity() {

    private var backlightPercent: Int = ${defaultBacklight}
    private var overlayDimPercent: Int = ${defaultOverlayDim}
    private var warmFilterEnabled: Boolean = ${warmTintEnabled}

    private lateinit var txtBacklightValue: TextView
    private lateinit var txtSystemByte: TextView
    private lateinit var txtOverlayValue: TextView
    private lateinit var txtStatusNote: TextView
    private lateinit var barBacklight: ProgressBar
    private lateinit var barOverlay: ProgressBar

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        txtBacklightValue = findViewById(R.id.txtBacklightValue)
        txtSystemByte = findViewById(R.id.txtSystemByte)
        txtOverlayValue = findViewById(R.id.txtOverlayValue)
        txtStatusNote = findViewById(R.id.txtStatusNote)
        barBacklight = findViewById(R.id.barBacklight)
        barOverlay = findViewById(R.id.barOverlay)

        // Restore persisted values
        val prefs = getSharedPreferences("lumatv_prefs", MODE_PRIVATE)
        backlightPercent = prefs.getInt("backlight_pct", ${defaultBacklight})
        overlayDimPercent = prefs.getInt("overlay_dim", ${defaultOverlayDim})
        warmFilterEnabled = prefs.getBoolean("warm_filter", ${warmTintEnabled})

        findViewById<Button>(R.id.btnBacklightDown).setOnClickListener { adjustBacklight(-5) }
        findViewById<Button>(R.id.btnBacklightUp).setOnClickListener { adjustBacklight(+5) }
        findViewById<Button>(R.id.btnDimDown).setOnClickListener { adjustOverlayDim(-5) }
        findViewById<Button>(R.id.btnDimUp).setOnClickListener { adjustOverlayDim(+5) }

        findViewById<Button>(R.id.btnPresetNight).setOnClickListener {
            applyPreset(backlight = 25, overlayDim = 42, warm = true)
        }
        findViewById<Button>(R.id.btnPresetCinema).setOnClickListener {
            applyPreset(backlight = 55, overlayDim = 15, warm = true)
        }
        findViewById<Button>(R.id.btnPresetDay).setOnClickListener {
            applyPreset(backlight = 100, overlayDim = 0, warm = false)
        }

        findViewById<Button>(R.id.btnToggleWarm).setOnClickListener {
            warmFilterEnabled = !warmFilterEnabled
            saveAndApply()
        }

        findViewById<Button>(R.id.btnVendorMenu).setOnClickListener {
            val opened = TvVendorBridge.openVendorPictureMenu(this)
            if (!opened) {
                Toast.makeText(
                    this,
                    "Vendor menu hidden. Try remote code: ${tvModel.serviceMenuCode}",
                    Toast.LENGTH_LONG
                ).show()
            }
        }

        findViewById<Button>(R.id.btnGrantPermissions).setOnClickListener {
            requestRequiredPermissions()
        }

        // Default D-Pad focus on Backlight Down/Up
        findViewById<Button>(R.id.btnBacklightUp).requestFocus()
        renderState()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        // Quick TV remote shortcut: Page/Channel Up-Down adjusts backlight from anywhere in app
        return when (keyCode) {
            KeyEvent.KEYCODE_CHANNEL_UP -> {
                adjustBacklight(+5)
                true
            }
            KeyEvent.KEYCODE_CHANNEL_DOWN -> {
                adjustBacklight(-5)
                true
            }
            else -> super.onKeyDown(keyCode, event)
        }
    }

    private fun adjustBacklight(delta: Int) {
        backlightPercent = (backlightPercent + delta).coerceIn(5, 100)
        saveAndApply()
    }

    private fun adjustOverlayDim(delta: Int) {
        overlayDimPercent = (overlayDimPercent + delta).coerceIn(0, 85)
        saveAndApply()
    }

    private fun applyPreset(backlight: Int, overlayDim: Int, warm: Boolean) {
        backlightPercent = backlight
        overlayDimPercent = overlayDim
        warmFilterEnabled = warm
        saveAndApply()
    }

    private fun saveAndApply() {
        getSharedPreferences("lumatv_prefs", MODE_PRIVATE).edit()
            .putInt("backlight_pct", backlightPercent)
            .putInt("overlay_dim", overlayDimPercent)
            .putBoolean("warm_filter", warmFilterEnabled)
            .apply()

        val sysResult = TvVendorBridge.setSystemBacklight(this, backlightPercent)
        if (Settings.canDrawOverlays(this)) {
            BacklightOverlayService.startOrUpdate(this, overlayDimPercent, warmFilterEnabled)
        }

        txtStatusNote.text = when {
            sysResult && Settings.canDrawOverlays(this) ->
                "Hardware Brightness + Overlay Dimmer active"
            sysResult ->
                "System Brightness updated (Overlay permission optional)"
            Settings.canDrawOverlays(this) ->
                "Universal Overlay Dimmer active (Hardware register locked by OEM)"
            else ->
                "Grant Permissions or run ADB command to enable background control"
        }

        renderState()
    }

    private fun requestRequiredPermissions() {
        if (!Settings.System.canWrite(this)) {
            try {
                startActivity(
                    Intent(Settings.ACTION_MANAGE_WRITE_SETTINGS).apply {
                        data = Uri.parse("package:$packageName")
                    }
                )
            } catch (_: Exception) {
                Toast.makeText(
                    this,
                    "Use ADB: adb shell appops set $packageName WRITE_SETTINGS allow",
                    Toast.LENGTH_LONG
                ).show()
            }
        }
        if (!Settings.canDrawOverlays(this)) {
            try {
                startActivity(
                    Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION).apply {
                        data = Uri.parse("package:$packageName")
                    }
                )
            } catch (_: Exception) {
                Toast.makeText(
                    this,
                    "Use ADB: adb shell appops set $packageName SYSTEM_ALERT_WINDOW allow",
                    Toast.LENGTH_LONG
                ).show()
            }
        }
    }

    private fun renderState() {
        val sysByte = ((backlightPercent / 100f) * 255f).roundToInt().coerceIn(5, 255)
        val tintNote = if (warmFilterEnabled) " · Warm Night Tint" else ""
        txtBacklightValue.text = "$backlightPercent%"
        txtSystemByte.text = "Android SCREEN_BRIGHTNESS: $sysByte / 255"
        txtOverlayValue.text = "Screen Dimmer: $overlayDimPercent%$tintNote"
        barBacklight.progress = backlightPercent
        barOverlay.progress = overlayDimPercent
    }
}
`;

  const overlayServiceKt = `package com.lumatv.backlight

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.os.Build
import android.os.IBinder
import android.view.View
import android.view.WindowManager

/**
 * Persistent click-through overlay dimmer for Android TVs where the hardware
 * LED PWM backlight is hidden or locked in firmware.
 * Works across HDMI inputs, YouTube, Netflix, and Live TV.
 */
class BacklightOverlayService : Service() {

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        ensureForegroundNotification()
        val dimPercent = intent?.getIntExtra(EXTRA_DIM_PERCENT, 0) ?: 0
        val warmTint = intent?.getBooleanExtra(EXTRA_WARM_TINT, false) ?: false

        if (dimPercent <= 0 && !warmTint) {
            removeOverlay()
            stopSelf()
            return START_NOT_STICKY
        }

        ensureOverlayView()
        applyFilterColor(dimPercent, warmTint)
        return START_STICKY
    }

    private fun ensureOverlayView() {
        if (overlayView != null) return
        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager

        val layoutFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_SYSTEM_OVERLAY
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.MATCH_PARENT,
            layoutFlag,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN or
                WindowManager.LayoutParams.FLAG_LAYOUT_NO_LIMITS,
            PixelFormat.TRANSLUCENT
        )

        overlayView = View(this)
        windowManager?.addView(overlayView, params)
    }

    private fun applyFilterColor(dimPercent: Int, warmTint: Boolean) {
        val alpha = ((dimPercent.coerceIn(0, 85) / 100f) * 215f).toInt()
        val color = if (warmTint) {
            // Subtle amber eye-care warmth combined with black attenuation
            Color.argb(alpha.coerceAtLeast(28), 28, 12, 0)
        } else {
            Color.argb(alpha, 0, 0, 0)
        }
        overlayView?.setBackgroundColor(color)
    }

    private fun removeOverlay() {
        overlayView?.let { view ->
            windowManager?.removeViewImmediate(view)
            overlayView = null
        }
    }

    private fun ensureForegroundNotification() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channelId = "lumatv_dimmer"
            val manager = getSystemService(NotificationManager::class.java)
            manager.createNotificationChannel(
                NotificationChannel(channelId, "LumaTV Dimmer", NotificationManager.IMPORTANCE_MIN)
            )
            val notification = Notification.Builder(this, channelId)
                .setContentTitle("LumaTV Backlight Dimmer")
                .setContentText("Active screen brightness control")
                .setSmallIcon(android.R.drawable.ic_menu_view)
                .build()
            startForeground(101, notification)
        }
    }

    override fun onDestroy() {
        removeOverlay()
        super.onDestroy()
    }

    override fun onBind(intent: Intent?): IBinder? = null

    companion object {
        const val EXTRA_DIM_PERCENT = "extra_dim_percent"
        const val EXTRA_WARM_TINT = "extra_warm_tint"

        fun startOrUpdate(context: Context, dimPercent: Int, warmTint: Boolean) {
            val intent = Intent(context, BacklightOverlayService::class.java).apply {
                putExtra(EXTRA_DIM_PERCENT, dimPercent)
                putExtra(EXTRA_WARM_TINT, warmTint)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }
    }
}
`;

  const vendorBridgeKt = `package com.lumatv.backlight

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import kotlin.math.roundToInt

/**
 * Hardware & OEM Picture Menu bridge tailored for:
 * ${tvModel.brand} — ${tvModel.modelName} (${tvModel.chassis})
 */
object TvVendorBridge {

    fun setSystemBacklight(context: Context, percent: Int): Boolean {
        if (!Settings.System.canWrite(context)) return false
        return try {
            val resolver = context.contentResolver
            // Disable adaptive/auto brightness so manual value holds
            Settings.System.putInt(
                resolver,
                Settings.System.SCREEN_BRIGHTNESS_MODE,
                Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL
            )
            val byteValue = ((percent.coerceIn(5, 100) / 100f) * 255f).roundToInt()
            Settings.System.putInt(resolver, Settings.System.SCREEN_BRIGHTNESS, byteValue)
            true
        } catch (_: Exception) {
            false
        }
    }

    fun openVendorPictureMenu(context: Context): Boolean {
        val candidates = listOf(
            ComponentName("${tvModel.vendorPackage}", "${tvModel.vendorActivity}"),
            ComponentName("com.mediatek.wwtv.tvcenter", "com.mediatek.wwtv.tvcenter.nav.TurnkeyUiMainActivity"),
            ComponentName("com.mstar.tv.tvplayer.ui", "com.mstar.tv.tvplayer.ui.RootActivity"),
            ComponentName("com.realtek.tv", "com.realtek.tv.TvMainActivity")
        )

        for (component in candidates) {
            try {
                val intent = Intent().apply {
                    this.component = component
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
                return true
            } catch (_: Exception) {
                // Try next OEM activity
            }
        }

        return try {
            context.startActivity(
                Intent(Settings.ACTION_DISPLAY_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            )
            true
        } catch (_: Exception) {
            false
        }
    }
}
`;

  const bootReceiverKt = `package com.lumatv.backlight

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.provider.Settings

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action == Intent.ACTION_BOOT_COMPLETED) {
            val prefs = context.getSharedPreferences("lumatv_prefs", Context.MODE_PRIVATE)
            val pct = prefs.getInt("backlight_pct", ${defaultBacklight})
            val dim = prefs.getInt("overlay_dim", ${defaultOverlayDim})
            val warm = prefs.getBoolean("warm_filter", ${warmTintEnabled})
            TvVendorBridge.setSystemBacklight(context, pct)
            if (Settings.canDrawOverlays(context) && (dim > 0 || warm)) {
                BacklightOverlayService.startOrUpdate(context, dim, warm)
            }
        }
    }
}
`;

  const activityMainXml = `<?xml version="1.0" encoding="utf-8"?>
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="#0B0F17"
    android:gravity="center"
    android:orientation="vertical"
    android:padding="40dp">

    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="LumaTV Backlight · ${tvModel.brand} (${tvModel.chassis})"
        android:textColor="#F59E0B"
        android:textSize="16sp"
        android:textStyle="bold" />

    <TextView
        android:id="@+id/txtBacklightValue"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="12dp"
        android:text="${defaultBacklight}%"
        android:textColor="#F8FAFC"
        android:textSize="54sp"
        android:textStyle="bold" />

    <TextView
        android:id="@+id/txtSystemByte"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="Android SCREEN_BRIGHTNESS: ${defaultSystemByte} / 255"
        android:textColor="#94A3B8"
        android:textSize="14sp" />

    <ProgressBar
        android:id="@+id/barBacklight"
        style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="520dp"
        android:layout_height="12dp"
        android:layout_marginTop="16dp"
        android:max="100"
        android:progress="${defaultBacklight}"
        android:progressTint="#F59E0B" />

    <LinearLayout
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="20dp"
        android:orientation="horizontal">

        <Button
            android:id="@+id/btnBacklightDown"
            android:layout_width="180dp"
            android:layout_height="52dp"
            android:layout_marginEnd="16dp"
            android:focusable="true"
            android:text="Backlight −5%" />

        <Button
            android:id="@+id/btnBacklightUp"
            android:layout_width="180dp"
            android:layout_height="52dp"
            android:focusable="true"
            android:text="Backlight +5%" />
    </LinearLayout>

    <TextView
        android:id="@+id/txtOverlayValue"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="28dp"
        android:text="Screen Dimmer: ${defaultOverlayDim}%"
        android:textColor="#E2E8F0"
        android:textSize="16sp" />

    <ProgressBar
        android:id="@+id/barOverlay"
        style="?android:attr/progressBarStyleHorizontal"
        android:layout_width="520dp"
        android:layout_height="10dp"
        android:layout_marginTop="8dp"
        android:max="85"
        android:progress="${defaultOverlayDim}"
        android:progressTint="#38BDF8" />

    <LinearLayout
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="14dp"
        android:orientation="horizontal">

        <Button
            android:id="@+id/btnDimDown"
            android:layout_width="160dp"
            android:layout_height="48dp"
            android:layout_marginEnd="12dp"
            android:focusable="true"
            android:text="Dimmer −5%" />

        <Button
            android:id="@+id/btnDimUp"
            android:layout_width="160dp"
            android:layout_height="48dp"
            android:layout_marginEnd="12dp"
            android:focusable="true"
            android:text="Dimmer +5%" />

        <Button
            android:id="@+id/btnToggleWarm"
            android:layout_width="180dp"
            android:layout_height="48dp"
            android:focusable="true"
            android:text="Night Tint" />
    </LinearLayout>

    <LinearLayout
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="22dp"
        android:orientation="horizontal">

        <Button
            android:id="@+id/btnPresetNight"
            android:layout_width="wrap_content"
            android:layout_height="46dp"
            android:layout_marginEnd="10dp"
            android:focusable="true"
            android:text="Late Night" />

        <Button
            android:id="@+id/btnPresetCinema"
            android:layout_width="wrap_content"
            android:layout_height="46dp"
            android:layout_marginEnd="10dp"
            android:focusable="true"
            android:text="Cinema" />

        <Button
            android:id="@+id/btnPresetDay"
            android:layout_width="wrap_content"
            android:layout_height="46dp"
            android:layout_marginEnd="10dp"
            android:focusable="true"
            android:text="Daylight" />

        <Button
            android:id="@+id/btnVendorMenu"
            android:layout_width="wrap_content"
            android:layout_height="46dp"
            android:layout_marginEnd="10dp"
            android:focusable="true"
            android:text="TV Picture Menu" />

        <Button
            android:id="@+id/btnGrantPermissions"
            android:layout_width="wrap_content"
            android:layout_height="46dp"
            android:focusable="true"
            android:text="Permissions" />
    </LinearLayout>

    <TextView
        android:id="@+id/txtStatusNote"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="20dp"
        android:text="Use TV remote D-Pad arrows and OK to adjust"
        android:textColor="#94A3B8"
        android:textSize="13sp" />
</LinearLayout>
`;

  const appBuildGradle = `plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "com.lumatv.backlight"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.lumatv.backlight"
        minSdk = 26
        targetSdk = 34
        versionCode = ${cleanVersionCode}
        versionName = "${cleanVersionName}"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.appcompat:appcompat:1.7.0")
}
`;

  const rootBuildGradle = `plugins {
    id("com.android.application") version "8.5.2" apply false
    id("org.jetbrains.kotlin.android") version "1.9.24" apply false
}
`;

  const settingsGradle = `pluginManagement {
    repositories {
        google()
        mavenCentral()
        gradlePluginPortal()
    }
}
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}
rootProject.name = "LumaTVBacklight"
include(":app")
`;

  const stringsXml = `<resources>
    <string name="app_name">LumaTV Backlight</string>
</resources>
`;

  const stylesXml = `<resources>
    <style name="Theme.LumaTV" parent="Theme.AppCompat.NoActionBar">
        <item name="android:windowBackground">#0B0F17</item>
        <item name="colorAccent">#F59E0B</item>
    </style>
</resources>
`;

  const icLauncherXml = `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="108"
    android:viewportHeight="108">
    <path
        android:fillColor="#0B0F17"
        android:pathData="M0,0h108v108h-108z" />
    <path
        android:fillColor="#F59E0B"
        android:pathData="M54,28a26,26 0 1,0 0,52a26,26 0 1,0 0,-52z" />
    <path
        android:fillColor="#0B0F17"
        android:pathData="M54,38a16,16 0 1,0 0,32a16,16 0 1,0 0,-32z" />
</vector>
`;

  const tvBannerXml = `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="320dp"
    android:height="180dp"
    android:viewportWidth="320"
    android:viewportHeight="180">
    <path
        android:fillColor="#0B0F17"
        android:pathData="M0,0h320v180h-320z" />
    <path
        android:fillColor="#1E293B"
        android:pathData="M24,24h272v132h-272z" />
    <path
        android:fillColor="#F59E0B"
        android:pathData="M160,54a36,36 0 1,0 0,72a36,36 0 1,0 0,-72z" />
    <path
        android:fillColor="#0B0F17"
        android:pathData="M160,68a22,22 0 1,0 0,44a22,22 0 1,0 0,-44z" />
</vector>
`;

  const gradleProperties = `org.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8
android.useAndroidX=true
kotlin.code.style=official
android.nonTransitiveRClass=true
`;

  const githubReleaseWorkflow = `name: Build and Release LumaTV APK & AAB

on:
  push:
    branches:
      - main
    tags:
      - 'v*'
  workflow_dispatch:
    inputs:
      release_version:
        description: 'APK Release Version (e.g. ${cleanVersionName})'
        required: false
        default: '${cleanVersionName}'

permissions:
  contents: write

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Set up JDK 17
        uses: actions/setup-java@v4
        with:
          java-version: '17'
          distribution: 'temurin'

      - name: Setup Gradle
        uses: gradle/actions/setup-gradle@v4
        with:
          gradle-version: '8.7'

      - name: Build Debug APK & Release AAB
        run: gradle assembleDebug bundleRelease

      - name: Determine Release Tag
        id: meta
        run: |
          if [[ "\${{ github.ref }}" == refs/tags/v* ]]; then
            VER="\${GITHUB_REF_NAME#v}"
          elif [ -n "\${{ github.event.inputs.release_version }}" ]; then
            VER="\${{ github.event.inputs.release_version }}"
            VER="\${VER#v}"
          else
            VER="${cleanVersionName}"
          fi
          echo "version=$VER" >> "$GITHUB_OUTPUT"
          echo "tag=v$VER" >> "$GITHUB_OUTPUT"

      - name: Package Versioned APK & AAB
        run: |
          mkdir -p release-assets
          cp app/build/outputs/apk/debug/app-debug.apk "release-assets/app-debug.apk"
          cp app/build/outputs/apk/debug/app-debug.apk "release-assets/LumaTV-v\${{ steps.meta.outputs.version }}.apk"
          cp app/build/outputs/bundle/release/app-release.aab "release-assets/LumaTV-v\${{ steps.meta.outputs.version }}.aab"

      - name: Upload APK & AAB Workflow Artifacts
        uses: actions/upload-artifact@v4
        with:
          name: LumaTV-v\${{ steps.meta.outputs.version }}-AndroidTV
          path: release-assets/*

      - name: Publish APK & AAB to GitHub Releases
        uses: softprops/action-gh-release@v2
        with:
          tag_name: \${{ steps.meta.outputs.tag }}
          name: LumaTV Android TV \${{ steps.meta.outputs.tag }}
          generate_release_notes: true
          files: release-assets/*
`;

  const readmeMd = `# LumaTV Backlight — Android TV Companion App (${tvModel.brand})

**Version:** \`v${cleanVersionName}\` (versionCode \`${cleanVersionCode}\`)
**Target TV:** **${tvModel.modelName}** (${tvModel.chassis} chassis · ${tvModel.androidVersions})
**GitHub Releases Page:** \`https://github.com/${cleanRepo}/releases\`

## 1. Publish APK on Your GitHub LumaTV Releases Page
1. Push this project to your GitHub repository (\`${cleanRepo}\`):
\`\`\`bash
git init
git add .
git commit -m "LumaTV v${cleanVersionName} for ${tvModel.brand}"
git branch -M main
git remote add origin https://github.com/${cleanRepo}.git
git push -u origin main
git tag v${cleanVersionName}
git push origin v${cleanVersionName}
\`\`\`
2. GitHub Actions (\`.github/workflows/build-apk.yml\`) will build \`LumaTV-v${cleanVersionName}.apk\` and publish it to \`https://github.com/${cleanRepo}/releases/tag/v${cleanVersionName}\`.

## 2. Build Locally (Optional)
Open this folder in **Android Studio** and click **Build > Build Bundle(s) / APK(s) > Build APK(s)**, or run:
\`\`\`bash
./gradlew assembleDebug
\`\`\`
The APK will be generated at \`app/build/outputs/apk/debug/app-debug.apk\`.

## 3. Sideload onto your Singer Android TV
1. On your TV: **Settings > Device Preferences > About > Build** — press OK 7 times to enable Developer Options.
2. Enable **USB Debugging** (and **Network / ADB Debugging**).
3. Find your TV IP in **Settings > Network & Internet**.
4. From your computer (or Termux on phone), install and grant overlay + brightness permissions:
\`\`\`bash
adb connect <YOUR_TV_IP>:5555
adb install -r LumaTV-v${cleanVersionName}.apk
adb shell appops set com.lumatv.backlight WRITE_SETTINGS allow
adb shell appops set com.lumatv.backlight SYSTEM_ALERT_WINDOW allow
\`\`\`

## 4. Why both System Brightness and Overlay Dimmer are included
On Singer ${tvModel.chassis} Android TVs, Android's \`Settings.System.SCREEN_BRIGHTNESS\` (\`0–255\`) controls panel brightness on many boards, while other firmware builds lock hardware LED PWM inside the factory menu (\`${tvModel.serviceMenuCode}\`). LumaTV applies **both** native \`SCREEN_BRIGHTNESS\` and a click-through \`TYPE_APPLICATION_OVERLAY\` dimmer so dimming works across YouTube, Netflix, Live TV, and HDMI inputs.
`;

  const files: GeneratedFile[] = [
    {
      path: 'app/src/main/java/com/lumatv/backlight/MainActivity.kt',
      language: 'kotlin',
      content: mainActivityKt,
    },
    {
      path: 'app/src/main/java/com/lumatv/backlight/BacklightOverlayService.kt',
      language: 'kotlin',
      content: overlayServiceKt,
    },
    {
      path: 'app/src/main/java/com/lumatv/backlight/TvVendorBridge.kt',
      language: 'kotlin',
      content: vendorBridgeKt,
    },
    {
      path: 'app/src/main/AndroidManifest.xml',
      language: 'xml',
      content: androidManifest,
    },
    {
      path: 'app/src/main/res/layout/activity_main.xml',
      language: 'xml',
      content: activityMainXml,
    },
    {
      path: 'app/src/main/res/drawable/ic_launcher.xml',
      language: 'xml',
      content: icLauncherXml,
    },
    {
      path: 'app/src/main/res/drawable/tv_banner.xml',
      language: 'xml',
      content: tvBannerXml,
    },
    {
      path: 'app/src/main/res/values/strings.xml',
      language: 'xml',
      content: stringsXml,
    },
    {
      path: 'app/src/main/res/values/styles.xml',
      language: 'xml',
      content: stylesXml,
    },
    {
      path: 'app/build.gradle.kts',
      language: 'gradle',
      content: appBuildGradle,
    },
    {
      path: 'build.gradle.kts',
      language: 'gradle',
      content: rootBuildGradle,
    },
    {
      path: 'settings.gradle.kts',
      language: 'gradle',
      content: settingsGradle,
    },
    {
      path: 'gradle.properties',
      language: 'gradle',
      content: gradleProperties,
    },
    {
      path: '.github/workflows/build-apk.yml',
      language: 'yaml',
      content: githubReleaseWorkflow,
    },
    {
      path: 'README_SIDELOAD.md',
      language: 'markdown',
      content: readmeMd,
    },
  ];

  if (autoApplyOnBoot) {
    files.splice(3, 0, {
      path: 'app/src/main/java/com/lumatv/backlight/BootReceiver.kt',
      language: 'kotlin',
      content: bootReceiverKt,
    });
  }

  return files;
}

export async function downloadAndroidTvProjectZip(config: ApkBuildConfig): Promise<void> {
  const zip = new JSZip();
  const files = generateAndroidTvProjectFiles(config);
  const safeVersion = (config.versionName.trim().replace(/^v/i, '') || '1.0.0').replace(
    /[^a-zA-Z0-9._-]/g,
    '-'
  );

  for (const file of files) {
    zip.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `LumaTV-v${safeVersion}-${config.tvModel.id}.zip`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
