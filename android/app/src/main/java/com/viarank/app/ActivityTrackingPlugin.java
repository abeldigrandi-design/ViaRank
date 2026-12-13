package com.viarank.app;

import android.content.Intent;
import android.content.SharedPreferences;
import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "ActivityTracking", permissions = {
    @com.getcapacitor.annotation.Permission(
        alias = "notifications",
        strings = {"android.permission.POST_NOTIFICATIONS"}
    ),
    @com.getcapacitor.annotation.Permission(
        alias = "physicalActivity",
        strings = {"android.permission.ACTIVITY_RECOGNITION"}
    )
})
public class ActivityTrackingPlugin extends Plugin {

    @PluginMethod
    public void getBatterySettings(PluginCall call) {
        android.app.NotificationManager manager =
            getContext().getSystemService(
                android.app.NotificationManager.class);

        boolean notifications =
            manager != null && manager.areNotificationsEnabled();

        boolean motion =
            android.os.Build.VERSION.SDK_INT < 29 ||
            getPermissionState("physicalActivity") ==
                com.getcapacitor.PermissionState.GRANTED;

        SharedPreferences prefs =
            getContext().getSharedPreferences(
                "viarank_notification_settings", 0);

        JSObject result = new JSObject();
        result.put("enabled",
            prefs.getBoolean("batteryAlertsEnabled", true));
        result.put("notifications", notifications);
        result.put("motion", motion);

        call.resolve(result);
    }

    @PluginMethod
    public void setBatteryAlerts(PluginCall call) {
        boolean enabled =
            Boolean.TRUE.equals(call.getBoolean("enabled", true));

        getContext().getSharedPreferences(
            "viarank_notification_settings", 0)
            .edit()
            .putBoolean("batteryAlertsEnabled", enabled)
            .apply();

        if (!enabled) {
            android.app.NotificationManager manager =
                getContext().getSystemService(
                    android.app.NotificationManager.class);

            if (manager != null) {
                manager.cancel(1002);
                manager.cancel(1003);
            }
        }

        call.resolve();
    }

    @PluginMethod
    public void openBatterySettings(PluginCall call) {
        try {
            Intent intent = new Intent(
                android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS);

            intent.setData(android.net.Uri.parse(
                "package:" + getContext().getPackageName()));

            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
            call.resolve();
        } catch (Exception error) {
            call.reject("No se pudo abrir la configuracion", error);
        }
    }

    @PluginMethod
    public void requestMotionPermission(PluginCall call) {
        if (android.os.Build.VERSION.SDK_INT < 29 ||
            getPermissionState("physicalActivity") ==
                com.getcapacitor.PermissionState.GRANTED) {
            JSObject result = new JSObject();
            result.put("granted", true);
            call.resolve(result);
            return;
        }

        SharedPreferences prefs = getContext().getSharedPreferences(
            "viarank_notification_settings", 0);

        if (prefs.getBoolean("motionRequested", false)) {
            JSObject result = new JSObject();
            result.put("granted", false);
            call.resolve(result);
            return;
        }

        prefs.edit().putBoolean("motionRequested", true).apply();

        requestPermissionForAlias(
            "physicalActivity", call, "motionPermissionResult");
    }

    @com.getcapacitor.annotation.PermissionCallback
    private void motionPermissionResult(PluginCall call) {
        JSObject result = new JSObject();
        result.put("granted",
            getPermissionState("physicalActivity") ==
                com.getcapacitor.PermissionState.GRANTED);
        call.resolve(result);
    }

    @PluginMethod
    public void requestActivityNotifications(PluginCall call) {
        if (android.os.Build.VERSION.SDK_INT < 33 ||
            getPermissionState("notifications") ==
                com.getcapacitor.PermissionState.GRANTED) {
            JSObject result = new JSObject();
            result.put("granted", true);
            call.resolve(result);
            return;
        }

        SharedPreferences prefs = getContext().getSharedPreferences(
            "viarank_notification_settings", 0);

        if (prefs.getBoolean("requested", false)) {
            JSObject result = new JSObject();
            result.put("granted", false);
            call.resolve(result);
            return;
        }

        prefs.edit().putBoolean("requested", true).apply();
        requestPermissionForAlias(
            "notifications", call, "notificationPermissionResult");
    }

    @com.getcapacitor.annotation.PermissionCallback
    private void notificationPermissionResult(PluginCall call) {
        JSObject result = new JSObject();
        result.put("granted",
            getPermissionState("notifications") ==
                com.getcapacitor.PermissionState.GRANTED);
        call.resolve(result);
    }


    @PluginMethod
    public void startTracking(PluginCall call) {
        String deporte = call.getString("sport", "RIDE");
        if (!java.util.Arrays.asList(
                "RIDE", "RUN", "WALK", "HIKE", "SWIM",
                "WHEELCHAIR", "KAYAK", "ROW", "SAIL", "WINDSURF"
        ).contains(deporte)) {
            call.reject("Deporte no valido.");
            return;
        }
SharedPreferences storage =
        getContext().getSharedPreferences(
                "viarank_activity_tracking",
                android.content.Context.MODE_PRIVATE
        );

if (ActivityTrackingService.isServiceRunning()
        || (storage.getBoolean("trackingActivo", false)
            && !storage.getBoolean("finalizacionVoluntaria", false))) {
    call.reject("Hay una actividad GPS activa o pendiente de recuperacion.");
    return;
}

if (!ActivityRouteStore.archivePreviousRoute(getContext())) {
    call.reject("No se pudo proteger el recorrido anterior.");
    return;
}

storage.edit().clear().apply();
        storage.edit().putString("deporte", deporte).commit();
        Intent intent = new Intent(getContext(), ActivityTrackingService.class);
        ContextCompat.startForegroundService(getContext(), intent);

        JSObject result = new JSObject();
        result.put("started", true);
        call.resolve(result);
    }

    @PluginMethod
public void stopTracking(PluginCall call) {
    SharedPreferences storage =
            getContext().getSharedPreferences(
                    "viarank_activity_tracking",
                    android.content.Context.MODE_PRIVATE
            );

    float distanciaMetros =
            storage.getFloat("distanciaMetros", 0f);

    long tiempoMovimientoMs = storage.getLong("tiempoMovimientoMs", 0L);

    long horaInicio =
            storage.getLong("horaInicio", 0L);

    if (horaInicio <= 0 || !ActivityTrackingService.isServiceRunning()) {
    call.reject("El servicio GPS no esta activo. Se conservaran los datos.");
    return;
}

long horaFin = System.currentTimeMillis();

    long duracionSegundos =
            horaInicio > 0
                    ? (horaFin - horaInicio) / 1000
                    : 0;

    Intent intent =
            new Intent(
                    getContext(),
                    ActivityTrackingService.class
            );
    storage.edit()
            .putBoolean("finalizacionVoluntaria", true)
            .commit();


    boolean stopped = getContext().stopService(intent);

if (!stopped) {
    storage.edit()
            .putBoolean("finalizacionVoluntaria", false)
            .commit();

    call.reject("No se pudo detener el GPS. Los datos se conservaron.");
    return;
}

storage.edit()
        .putBoolean("trackingActivo", false)
        .putBoolean("actividadPausada", false)
        .commit();

    JSObject result = new JSObject();
    result.put("stopped", stopped);
    result.put("distance", distanciaMetros);
    result.put("startTime", horaInicio);
    result.put("movingTime", tiempoMovimientoMs / 1000);
    result.put("endTime", horaFin);
    result.put("duration", duracionSegundos);

    call.resolve(result);
}
    @PluginMethod
    public void recoverTracking(PluginCall call) {
        SharedPreferences storage = getContext().getSharedPreferences(
                "viarank_activity_tracking",
                android.content.Context.MODE_PRIVATE
        );

        if (ActivityTrackingService.isServiceRunning()) {
            JSObject result = new JSObject();
            result.put("recovered", true);
            result.put("alreadyRunning", true);
            call.resolve(result);
            return;
        }

        boolean pendiente =
                storage.getBoolean("trackingActivo", false)
                && !storage.getBoolean("finalizacionVoluntaria", false)
                && storage.getLong("horaInicio", 0L) > 0;

        if (!pendiente) {
            call.reject("No hay una actividad GPS pendiente de recuperacion.");
            return;
        }

        Intent intent = new Intent(
                getContext(),
                ActivityTrackingService.class
        );

        try {
            ContextCompat.startForegroundService(getContext(), intent);
        } catch (Exception error) {
            call.reject(
                    "Android no permitio recuperar el servicio GPS.",
                    error
            );
            return;
        }

        JSObject result = new JSObject();
        result.put("recovered", true);
        result.put("alreadyRunning", false);
        call.resolve(result);
    }

    @PluginMethod
    public void pauseTracking(PluginCall call) {
        if (!ActivityTrackingService.isServiceRunning()) {
            call.reject("No hay actividad GPS en curso.");
            return;
        }

        Intent intent = new Intent(
                getContext(), ActivityTrackingService.class
        );
        intent.setAction(ActivityTrackingService.ACTION_PAUSE);
        intent.putExtra("refrigerio",
            Boolean.TRUE.equals(call.getBoolean("refrigerio", false)));
        getContext().startService(intent);

        JSObject result = new JSObject();
        result.put("paused", true);
        call.resolve(result);
    }

    @PluginMethod
    public void resumeTracking(PluginCall call) {
        if (!ActivityTrackingService.isServiceRunning()) {
            call.reject("No hay actividad GPS en curso.");
            return;
        }

        Intent intent = new Intent(
                getContext(), ActivityTrackingService.class
        );
        intent.setAction(ActivityTrackingService.ACTION_RESUME);
        getContext().startService(intent);

        JSObject result = new JSObject();
        result.put("resumed", true);
        call.resolve(result);
    }

@PluginMethod
public void getTrackingStatus(PluginCall call) {
    SharedPreferences storage =
            getContext().getSharedPreferences(
                    "viarank_activity_tracking",
                    android.content.Context.MODE_PRIVATE
            );

    float distanciaMetros =
            storage.getFloat("distanciaMetros", 0f);

    long tiempoMovimientoMs = storage.getLong("tiempoMovimientoMs", 0L);

    long horaInicio =
            storage.getLong("horaInicio", 0L);

    JSObject result = new JSObject();
    result.put("distance", distanciaMetros);
    result.put("startTime", horaInicio);
    result.put("movingTime", tiempoMovimientoMs / 1000);
    result.put("duration", horaInicio > 0
            ? Math.max(0L, (System.currentTimeMillis() - horaInicio) / 1000)
            : 0L);

    boolean servicioActivo = ActivityTrackingService.isServiceRunning();
    boolean actividadPendiente =
            storage.getBoolean("trackingActivo", false)
            && !storage.getBoolean("finalizacionVoluntaria", false)
            && horaInicio > 0;

    result.put("trackingActivo", servicioActivo);
    result.put("accuracy", ActivityTrackingService.getGpsAccuracy());
    result.put("recuperacionPendiente", actividadPendiente && !servicioActivo);
    result.put("actividadPausada",
            storage.getBoolean("actividadPausada", false));
    result.put("sport", storage.getString("deporte", "RIDE"));
    result.put("pausaRefrigerio",
        storage.getBoolean("pausaRefrigerio", false));
    call.resolve(result);
}

    @PluginMethod
    public void getRoutePoints(PluginCall call) {
        JSObject result = new JSObject();
        result.put("points", ActivityRouteStore.getPoints(getContext()));
        call.resolve(result);
    }
}
