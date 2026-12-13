package com.ardani.gamealesha;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // plugin lokal: pembaruan in-app dari GitHub Releases
        registerPlugin(InstallApkPlugin.class);
    }
}
