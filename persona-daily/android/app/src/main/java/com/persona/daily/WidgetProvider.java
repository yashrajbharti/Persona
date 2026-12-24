package com.persona.daily;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.util.Log;
import android.widget.RemoteViews;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;

public class WidgetProvider extends AppWidgetProvider {

    public static final String ACTION_MIDNIGHT_UPDATE = "com.persona.daily.ACTION_MIDNIGHT_UPDATE";
    private static final int MIDNIGHT_ALARM_REQUEST_CODE = 12000;
    private static final String TAG = "PersonaWidget";

    @Override
    public void onEnabled(Context context) {
        super.onEnabled(context);
        scheduleMidnightUpdate(context);
        updateWidget(context);
    }

    @Override
    public void onDisabled(Context context) {
        super.onDisabled(context);
        cancelMidnightUpdate(context);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
        scheduleMidnightUpdate(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (intent == null || intent.getAction() == null) {
            return;
        }
        String action = intent.getAction();
        if (ACTION_MIDNIGHT_UPDATE.equals(action)
                || Intent.ACTION_DATE_CHANGED.equals(action)
                || Intent.ACTION_TIME_CHANGED.equals(action)
                || Intent.ACTION_TIMEZONE_CHANGED.equals(action)
                || Intent.ACTION_BOOT_COMPLETED.equals(action)
                || Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            Log.d(TAG, "Refreshing widget on broadcast: " + action);
            updateWidget(context);
            scheduleMidnightUpdate(context);
        }
    }

    /**
     * Schedules a local-time midnight refresh at 12:00:05 AM so the 7-day trend
     * automatically shifts to the new date even when the user has not opened the app.
     */
    public static void scheduleMidnightUpdate(Context context) {
        try {
            AppWidgetManager manager = AppWidgetManager.getInstance(context);
            int[] ids = manager.getAppWidgetIds(new ComponentName(context, WidgetProvider.class));
            if (ids == null || ids.length == 0) {
                cancelMidnightUpdate(context);
                return;
            }

            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarmManager == null) {
                return;
            }

            Calendar nextMidnight = Calendar.getInstance();
            nextMidnight.add(Calendar.DAY_OF_MONTH, 1);
            nextMidnight.set(Calendar.HOUR_OF_DAY, 0);
            nextMidnight.set(Calendar.MINUTE, 0);
            nextMidnight.set(Calendar.SECOND, 5);
            nextMidnight.set(Calendar.MILLISECOND, 0);

            PendingIntent pendingIntent = buildMidnightPendingIntent(context);
            long triggerAt = nextMidnight.getTimeInMillis();

            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (alarmManager.canScheduleExactAlarms()) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC, triggerAt, pendingIntent);
                } else {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC, triggerAt, pendingIntent);
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC, triggerAt, pendingIntent);
            } else {
                alarmManager.setExact(AlarmManager.RTC, triggerAt, pendingIntent);
            }
            Log.d(TAG, "Scheduled next midnight widget update for: " + nextMidnight.getTime());
        } catch (Exception e) {
            Log.e(TAG, "Failed to schedule midnight widget update", e);
        }
    }

    public static void cancelMidnightUpdate(Context context) {
        try {
            AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
            if (alarmManager != null) {
                alarmManager.cancel(buildMidnightPendingIntent(context));
            }
        } catch (Exception e) {
            Log.e(TAG, "Failed to cancel midnight widget update", e);
        }
    }

    private static PendingIntent buildMidnightPendingIntent(Context context) {
        Intent intent = new Intent(context, WidgetProvider.class);
        intent.setAction(ACTION_MIDNIGHT_UPDATE);
        return PendingIntent.getBroadcast(
                context,
                MIDNIGHT_ALARM_REQUEST_CODE,
                intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
    }

    public static void updateWidget(Context context) {
        AppWidgetManager appWidgetManager = AppWidgetManager.getInstance(context);
        int[] appWidgetIds = appWidgetManager.getAppWidgetIds(
                new ComponentName(context, WidgetProvider.class));
        for (int appWidgetId : appWidgetIds) {
            updateAppWidget(context, appWidgetManager, appWidgetId);
        }
    }

    private static void updateAppWidget(Context context, AppWidgetManager appWidgetManager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_layout);

        // Bind click handler to open app when user clicks widget background
        Intent launchIntent = new Intent(context, MainActivity.class);
        PendingIntent pendingIntent = PendingIntent.getActivity(
                context,
                0,
                launchIntent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_parent_layout, pendingIntent);

        // Read social widget title/subtitle metadata (supports displaying own or friend's mood)
        SharedPreferences prefs = context.getSharedPreferences("WidgetPrefs", Context.MODE_PRIVATE);
        String widgetTitle = prefs.getString("widget_title", "Mood Trend");
        String widgetSubtitle = prefs.getString("widget_subtitle", "Persona");
        views.setTextViewText(R.id.widget_header_title, widgetTitle);
        views.setTextViewText(R.id.widget_header_subtitle, widgetSubtitle);

        // 1. Try reading from internal files widget_logs.json (multi-process safe)
        String logsJsonStr = "{}";
        try {
            File file = new File(context.getFilesDir(), "widget_logs.json");
            if (file.exists()) {
                BufferedReader reader = new BufferedReader(new FileReader(file));
                StringBuilder sb = new StringBuilder();
                String line;
                while ((line = reader.readLine()) != null) {
                    sb.append(line);
                }
                reader.close();
                logsJsonStr = sb.toString();
            } else {
                logsJsonStr = prefs.getString("daily_logs", "{}");
            }
        } catch (Exception e) {
            Log.e(TAG, "Error reading widget_logs.json file", e);
            try {
                logsJsonStr = prefs.getString("daily_logs", "{}");
            } catch (Exception ignored) {
            }
        }

        JSONObject logs = new JSONObject();
        try {
            logs = new JSONObject(logsJsonStr);
        } catch (Exception ignored) {
        }

        SimpleDateFormat dayFormat = new SimpleDateFormat("EEE", Locale.US);
        SimpleDateFormat dateFormat = new SimpleDateFormat("d", Locale.US);
        SimpleDateFormat keyFormat = new SimpleDateFormat("yyyy-MM-dd", Locale.US);

        // Render last 7 days ending at current local date
        for (int i = 0; i < 7; i++) {
            Calendar cal = Calendar.getInstance();
            cal.add(Calendar.DATE, i - 6);
            Date date = cal.getTime();

            String dayName = dayFormat.format(date);
            String dateNum = dateFormat.format(date);
            String dateKey = keyFormat.format(date);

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
                JSONObject entry = logs.optJSONObject(dateKey);
                if (entry != null) {
                    String emotion = entry.optString("emotion");
                    int resId = getDrawableId(context, emotion);
                    views.setImageViewResource(imageId, resId);
                    views.setInt(imageId, "setImageAlpha", 255);
                } else {
                    int resId = getDrawableId(context, "Smile");
                    views.setImageViewResource(imageId, resId);
                    views.setInt(imageId, "setImageAlpha", 38);
                }
            }
        }

        appWidgetManager.updateAppWidget(appWidgetId, views);
    }

    private static int getDrawableId(Context context, String emotion) {
        if (emotion == null || emotion.trim().isEmpty()) {
            return R.drawable.smile;
        }
        String resName = emotion.toLowerCase(Locale.US).trim().replace(" ", "_");
        int resId = context.getResources().getIdentifier(resName, "drawable", context.getPackageName());
        if (resId == 0) {
            return R.drawable.smile;
        }
        return resId;
    }
}
