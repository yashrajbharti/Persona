package com.persona.daily;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(WidgetDataPlugin.class);
        super.onCreate(savedInstanceState);
        // Ensure midnight widget refresh is armed whenever app starts
        WidgetProvider.scheduleMidnightUpdate(getApplicationContext());
    }
}
