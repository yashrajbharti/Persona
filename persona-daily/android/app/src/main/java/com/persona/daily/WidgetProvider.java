package com.persona.daily;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.SharedPreferences;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public class WidgetProvider extends AppWidgetProvider {

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    public static void updateWidget(Context context) {
        AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
        int[] appWidgetIds = appWidgetManager.getAppWidgetIds(
                new android.content.ComponentName(context, WidgetProvider.class));
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    private static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_layout);

        // Bind click handler to open app when user clicks widget background
        android.content.Intent launchIntent = new android.content.Intent(context, MainActivity.class);
        android.app.PendingIntent pendingIntent = android.app.PendingIntent.getActivity(
                context,
                0,
                launchIntent,
                android.app.PendingIntent.FLAG_UPDATE_CURRENT | android.app.PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_parent_layout, pendingIntent);

        // 1. Try reading from internal files widget_logs.json (multi-process safe)
        String logsJsonStr = "{}";
        try {
            java.io.File file = new java.io.File(context.getFilesDir(), "widget_logs.json");
            if (file.exists()) {
                java.io.BufferedReader reader = new java.io.BufferedReader(new java.io.FileReader(file));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
                reader.close();
                logsJsonStr = sb.toString();
                android.util.Log.d("WidgetDebug", "updateAppWidget logs read from files widget_logs.json: " + logsJsonStr);
            } else {
                android.util.Log.d("WidgetDebug", "widget_logs.json not found, falling back to SharedPreferences");
                SharedPreferences prefs = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE);
                logsJsonStr = prefs.getString("daily_logs", "{}");
            }
        } catch (Exception e) {
            android.util.Log.e("WidgetDebug", "Error reading widget_logs.json file", e);
            // Fallback to SharedPreferences
            try {
                SharedPreferences prefs = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE);
                logsJsonStr = prefs.getString("daily_logs", "{}");
            } catch (Exception ex) {}
        }

        JSONObject logs = null;
        try {
            logs = new JSONObject(logsJsonStr);
        } catch (Exception e) {
            try {
                logs = new JSONObject();
            } catch (Exception ex) {}
        }

        SimpleDateFormat dayFormat = new SimpleDateFormat("EEE", Locale.US);
        SimpleDateFormat dateFormat = new SimpleDateFormat("d", Locale.US);
        SimpleDateFormat keyFormat = new SimpleDateFormat("yyyy-MM-dd", Locale.US);

        // Render last 7 days ending today
        for (int i = 0; i < 7; i++) {
            Calendar cal = Calendar.getInstance();
            // i = 0 is 6 days ago, i = 6 is today
            cal.add(Calendar.DATE, i - 6);
            Date date = cal.getTime();

            String dayName = dayFormat.format(date); // e.g. "Mon"
            String dateNum = dateFormat.format(date); // e.g. "9"
            String dateKey = keyFormat.format(date); // e.g. "2026-08-09"

            // Resolve layout element IDs dynamically
            int dayLabelId = context.getResources().getIdentifier("widget_day_label_" + i, "id", context.getPackageName());
            int dateLabelId = context.getResources().getIdentifier("widget_date_label_" + i, "id", context.getPackageName());
            int imageId = context.getResources().getIdentifier("widget_sticker_img_" + i, "id", context.getPackageName());

            if (dayLabelId != 0) {
                views.setTextViewText(dayLabelId, dayName.toUpperCase(Locale.US));
            }
            if (dateLabelId != 0) {
                views.setTextViewText(dateLabelId, dateNum);
            }

            if (imageId != 0) {
                JSONObject entry = logs != null ? logs.optJSONObject(dateKey) : null;
                if (entry != null) {
                    String emotion = entry.optString("emotion");
                    int resId = getDrawableId(context, emotion);
                    views.setImageViewResource(imageId, resId);
                    views.setInt(imageId, "setImageAlpha", 255); // Make fully solid (opaque)
                } else {
                    // Empty slot: render default smile with lower opacity (dashed container fallback)
                    int resId = getDrawableId(context, "Smile");
                    views.setImageViewResource(imageId, resId);
                    views.setInt(imageId, "setImageAlpha", 38); // Faint overlay (15% opacity)
                }
            }
        }

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }

    private static int getDrawableId(Context context, String emotion) {
        if (emotion == null || emotion.trim().isEmpty()) {
            return R.drawable.smile;
        }
        String resName = emotion.toLowerCase().trim().replace(" ", "_");
        int resId = context.getResources().getIdentifier(resName, "drawable", context.getPackageName());
        if (resId == 0) {
            return R.drawable.smile; // Fallback to default smile image
        }
        return resId;
    }
}
