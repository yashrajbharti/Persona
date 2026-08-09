package com.persona.daily;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "WidgetData")
public class WidgetDataPlugin extends Plugin {
    @PluginMethod
    public void saveWidgetData(PluginCall call) {
        String data = call.getString("logs");
        if (data == null) {
            call.reject("Logs data cannot be null");
            return;
        }

        Context context = getContext();
        android.util.Log.d("WidgetDebug", "saveWidgetData called with JSON: " + data);
        
        // 1. Write to SharedPreferences
        SharedPreferences prefs = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE);
        prefs.edit().putString("daily_logs", data).apply();

        // 2. Write to physical file in internal storage for multi-process safety
        try {
            java.io.File file = new java.io.File(context.getFilesDir(), "widget_logs.json");
            java.io.FileWriter writer = new java.io.FileWriter(file);
            writer.write(data);
            writer.close();
            android.util.Log.d("WidgetDebug", "Successfully wrote widget_logs.json: " + data);
        } catch (Exception e) {
            android.util.Log.e("WidgetDebug", "Failed to write widget_logs.json", e);
        }

        // Synchronously trigger widget updates on the home screen immediately
        WidgetProvider.updateWidget(context);

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }
}
