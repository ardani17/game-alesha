package com.ardani.gamealesha;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;
import java.io.File;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // build lama mendaftarkan service worker di WebView; hapus sebelum
        // WebView hidup agar APK baru tidak menyajikan aset versi lama
        clearStaleServiceWorker();
        // plugin lokal harus terdaftar SEBELUM bridge dibuat oleh super.onCreate()
        registerPlugin(InstallApkPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }

    /** Hanya data service worker + cache storage WebView; localStorage tidak disentuh. */
    private void clearStaleServiceWorker() {
        File webViewDir = new File(getDataDir(), "app_webview");
        String[] stale = {
            "Default/Service Worker",
            "Service Worker",
            "Default/CacheStorage",
            "CacheStorage",
        };
        for (String path : stale) {
            deleteRecursively(new File(webViewDir, path));
        }
    }

    private static void deleteRecursively(File target) {
        File[] children = target.listFiles();
        if (children != null) {
            for (File child : children) {
                deleteRecursively(child);
            }
        }
        //noinspection ResultOfMethodCallIgnored
        target.delete();
    }
}
