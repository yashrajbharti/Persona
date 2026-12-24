package com.persona.daily;

import android.content.Context;
import android.content.SharedPreferences;
import android.util.Log;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileWriter;

@CapacitorPlugin(name = "WidgetData")
public class WidgetDataPlugin extends Plugin {
    private static final String TAG = "PersonaWidget";

    @PluginMethod
    public void saveWidgetData(PluginCall call) {
        String data = call.getString("logs");
        if (data == null) {
            call.reject("Logs data cannot be null");
            return;
        }

        String title = call.getString("title", "Mood Trend");
        String subtitle = call.getString("subtitle", "Persona");

        Context context = getContext();

        // 1. Write to SharedPreferences
        SharedPreferences prefs = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE);
        prefs.edit()
                .putString("daily_logs", data)
                .putString("widget_title", title)
                .putString("widget_subtitle", subtitle)
                .apply();

        // 2. Write to physical file in internal storage for multi-process safety
        try {
            File file = new File(context.getFilesDir(), "widget_logs.json");
            FileWriter writer = new FileWriter(file);
            writer.write(data);
            writer.close();
        } catch (Exception e) {
            Log.e(TAG, "Failed to write widget_logs.json", e);
        }

        // 3. Synchronously refresh widget and ensure next 12:00 AM local alarm is scheduled
        WidgetProvider.updateWidget(context);
        WidgetProvider.scheduleMidnightUpdate(context);

        JSObject ret = new JSObject();
        ret.put("success", true);
        call.resolve(ret);
    }
}
