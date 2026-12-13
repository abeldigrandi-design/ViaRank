package com.viarank.app;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.os.Build;
import android.os.IBinder;
import android.os.Looper;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

public class ActivityTrackingService extends Service implements LocationListener {

    private static volatile boolean servicioActivo = false;
    private static volatile float precisionGps = -1f;

    public static float getGpsAccuracy() {
        return precisionGps;
    }

    public static boolean isServiceRunning() {
        return servicioActivo;
    }
    private static final String CHANNEL_ID = "viarank_activity_tracking";
    private static final int NOTIFICATION_ID = 1001;

    private LocationManager locationManager;
private Location ultimaUbicacion = null;
private float distanciaMetros = 0f;
private volatile boolean actividadPausada = false;

public static final String ACTION_PAUSE = "com.viarank.app.PAUSE_TRACKING";
public static final String ACTION_RESUME = "com.viarank.app.RESUME_TRACKING";
private long horaInicio = 0L;
private long tiempoMovimientoMs = 0L;
private long ultimaPosicionTimestamp = 0L;
private SharedPreferences actividadStorage;

    private android.app.PendingIntent motionPendingIntent;

    private boolean avisoVehiculoEmitido = false;
    private long ultimoMovimientoEvaluado = 0L;
    private int muestrasVehiculo = 0;

    private void activarGps() {
        locationManager.requestLocationUpdates(
            LocationManager.GPS_PROVIDER,
            2000,
            2,
            this,
            Looper.getMainLooper()
        );
    }

    private void suspenderGps() {
        if (locationManager != null) {
            locationManager.removeUpdates(this);
        }
        precisionGps = -1f;
        reiniciarInactividad();
    }

    private void comprobarVehiculo() {
        long muestra = ActivityMotionReceiver.getLastUpdate();
        long ahora = android.os.SystemClock.elapsedRealtime();

        if (muestra <= 0L ||
            ahora - muestra > 90000L ||
            muestra == ultimoMovimientoEvaluado) {
            return;
        }

        ultimoMovimientoEvaluado = muestra;

        int tipo = ActivityMotionReceiver.getMotionType();
        int confianza = ActivityMotionReceiver.getConfidence();

        if (tipo == com.google.android.gms.location.DetectedActivity.IN_VEHICLE
                && confianza >= 80) {

            muestrasVehiculo++;

            if (muestrasVehiculo >= 2 && !avisoVehiculoEmitido) {
                avisoVehiculoEmitido = true;

                emitirAviso(
                    "ViaRank - Atencion atleta",
                    "Posible traslado en un vehiculo. "
                    + "Recorda pausar o finalizar tu actividad "
                    + "para evitar kilometros indebidos.",
                    1003
                );
            }
        } else {
            muestrasVehiculo = 0;

            if (confianza >= 80 &&
                (tipo == com.google.android.gms.location.DetectedActivity.ON_BICYCLE ||
                 tipo == com.google.android.gms.location.DetectedActivity.WALKING ||
                 tipo == com.google.android.gms.location.DetectedActivity.RUNNING)) {
                avisoVehiculoEmitido = false;
            }
        }
    }

    private boolean motionStopping = false;

    private boolean pausaRefrigerio = false;
    private boolean gpsReducido = false;

    private void activarGpsReducido() {
        locationManager.removeUpdates(this);

        locationManager.requestLocationUpdates(
            LocationManager.GPS_PROVIDER,
            5000L,
            0f,
            this,
            Looper.getMainLooper()
        );

        gpsReducido = true;
    }

    private float velocidadReanudacion() {
        String deporte = actividadStorage.getString("deporte", "RIDE");

        switch (deporte) {
            case "RIDE": return 4f;
            case "RUN": return 3f;
            case "WALK": return 1.5f;
            case "HIKE": return 1f;
            case "WHEELCHAIR": return 1f;
            case "KAYAK": return 1.5f;
            case "ROW": return 1.5f;
            case "SAIL": return 2f;
            case "WINDSURF": return 3f;
            case "SWIM": return 1f;
            default: return 1.5f;
        }
    }

    private boolean reanudarRegistro() {
        limpiarReanudacion();
        try {
            locationManager.removeUpdates(this);
            activarGps();
        } catch (Exception error) {
            android.util.Log.w("ViaRank",
                "No se pudo reanudar GPS", error);

            if (pausaRefrigerio) {
                try {
                    activarGpsReducido();
                } catch (Exception ignored) {
                    gpsReducido = false;
                }
            }

            return false;
        }

        gpsReducido = false;
        pausaRefrigerio = false;
        actividadPausada = false;
        ultimaUbicacion = null;
        ultimaPosicionTimestamp = 0L;

        reiniciarInactividad();

        actividadStorage.edit()
            .putBoolean("actividadPausada", false)
            .putBoolean("pausaRefrigerio", false)
            .apply();

        return true;
    }

    private final java.util.ArrayList<Location> puntosReanudacion =
        new java.util.ArrayList<>();

private long inicioReanudacion = 0L;
private long ultimaMuestraReanudacion = 0L;

private void limpiarReanudacion() {
    puntosReanudacion.clear();
    inicioReanudacion = 0L;
    ultimaMuestraReanudacion = 0L;
}

private boolean comprobarReanudacion(Location location) {
    long ahora = android.os.SystemClock.elapsedRealtime();

    boolean posibleVehiculo =
        ActivityMotionReceiver.getLastUpdate() > 0L &&
        ahora - ActivityMotionReceiver.getLastUpdate() < 90000L &&
        ActivityMotionReceiver.getConfidence() >= 80 &&
        ActivityMotionReceiver.getMotionType() ==
            com.google.android.gms.location.DetectedActivity.IN_VEHICLE;

    if (!pausaRefrigerio ||
        !location.hasSpeed() ||
        !location.hasAccuracy() ||
        location.getAccuracy() > 25f ||
        posibleVehiculo ||
        location.getSpeed() * 3.6f < velocidadReanudacion()) {

        limpiarReanudacion();
        return false;
    }

    if (ultimaMuestraReanudacion > 0L &&
        ahora - ultimaMuestraReanudacion > 10000L) {
        limpiarReanudacion();
    }

    if (inicioReanudacion == 0L) {
        inicioReanudacion = ahora;
    }

    ultimaMuestraReanudacion = ahora;
    puntosReanudacion.add(new Location(location));

    if (ahora - inicioReanudacion < 60000L) {
        return false;
    }

    java.util.ArrayList<Location> confirmados =
        new java.util.ArrayList<>(puntosReanudacion);

    boolean reanudada = reanudarRegistro();
    limpiarReanudacion();

    if (reanudada) {
        for (Location punto : confirmados) {
            registrarPuntoGps(punto, punto.getTime());
        }

        emitirAviso(
            "ViaRank - Actividad reanudada",
            "Registrando nuevamente tu actividad.",
            1002
        );
    }

    return reanudada;
}


    private static ActivityTrackingService instanciaActiva;
    private long ultimaVelocidadGps = 0L;
    private boolean gpsEnMovimiento = false;

    public static void recibirMovimiento() {
        ActivityTrackingService servicio = instanciaActiva;

        if (servicio != null && servicioActivo) {
            servicio.evaluarMovimiento();
        }
    }

    private void evaluarMovimiento() {
    if (actividadPausada) {
        reiniciarInactividad();
        return;
    }

    comprobarVehiculo();

    long ahora = android.os.SystemClock.elapsedRealtime();
    long muestra = ActivityMotionReceiver.getLastUpdate();

    if (muestra <= 0L || ahora - muestra > 90000L) {
        reiniciarInactividad();
        return;
    }

    int tipo = ActivityMotionReceiver.getMotionType();
    int confianza = ActivityMotionReceiver.getConfidence();

    if (tipo != com.google.android.gms.location.DetectedActivity.STILL ||
        confianza < 80) {
        reiniciarInactividad();
        return;
    }

    if (ultimaVelocidadGps > 0L &&
        ahora - ultimaVelocidadGps < 90000L &&
        gpsEnMovimiento) {
        reiniciarInactividad();
        return;
    }

    if (muestra <= ultimaMuestraInactividad) return;

    if (inicioInactividad == 0L ||
        muestra - ultimaMuestraInactividad > 90000L) {
        reiniciarInactividad();
        inicioInactividad = muestra;
    }

    ultimaMuestraInactividad = muestra;

    if (!avisoInactividadEmitido &&
        muestra - inicioInactividad >= LIMITE_INACTIVIDAD_MS) {

        avisoInactividadEmitido = true;
        emitirAvisoInactividad();
    }
}

private void iniciarReconocimientoMovimiento() {
        if (Build.VERSION.SDK_INT >= 29 &&
            checkSelfPermission("android.permission.ACTIVITY_RECOGNITION") !=
                android.content.pm.PackageManager.PERMISSION_GRANTED) {
            return;
        }

        try {
            motionStopping = false;
            ActivityMotionReceiver.reset();

            Intent intent = new Intent(this, ActivityMotionReceiver.class);

            int flags = android.app.PendingIntent.FLAG_UPDATE_CURRENT;

            if (Build.VERSION.SDK_INT >= 31) {
                flags |= android.app.PendingIntent.FLAG_MUTABLE;
            }

            motionPendingIntent = android.app.PendingIntent.getBroadcast(
                this, 7401, intent, flags);

            final android.app.PendingIntent pending = motionPendingIntent;

            com.google.android.gms.location.ActivityRecognition
                .getClient(this)
                .requestActivityUpdates(30000L, pending)
                .addOnSuccessListener(unused -> {
                    if (motionStopping) {
                        com.google.android.gms.location.ActivityRecognition
                            .getClient(this)
                            .removeActivityUpdates(pending);
                    }
                })
                .addOnFailureListener(error ->
                    android.util.Log.w("ViaRank",
                        "Reconocimiento no disponible", error));

        } catch (Exception error) {
            android.util.Log.w("ViaRank",
                "Error de reconocimiento", error);
        }
    }

    private void detenerReconocimientoMovimiento() {
        motionStopping = true;

        if (motionPendingIntent != null) {
            try {
                com.google.android.gms.location.ActivityRecognition
                    .getClient(this)
                    .removeActivityUpdates(motionPendingIntent);
            } catch (Exception error) {
                android.util.Log.w("ViaRank",
                    "Error al detener reconocimiento", error);
            }

            motionPendingIntent = null;
        }

        ActivityMotionReceiver.reset();
    }


private static final long LIMITE_INACTIVIDAD_MS = 180000L;
private long inicioInactividad = 0L;
private long ultimaMuestraInactividad = 0L;
private boolean avisoInactividadEmitido = false;

private void reiniciarInactividad() {
    inicioInactividad = 0L;
    ultimaMuestraInactividad = 0L;
    avisoInactividadEmitido = false;
}

private void comprobarInactividad(Location location) {
    if (actividadPausada) return;

    long ahora = android.os.SystemClock.elapsedRealtime();

    if (location.hasSpeed() &&
        location.hasAccuracy() &&
        location.getAccuracy() <= 25f) {

        ultimaVelocidadGps = ahora;
        gpsEnMovimiento = location.getSpeed() >= (1f / 3.6f);

        if (gpsEnMovimiento) {
            reiniciarInactividad();
        }
    }

    if (inicioInactividad > 0L &&
        ahora - ultimaMuestraInactividad > 90000L) {
        reiniciarInactividad();
    }
}

@Override
    public void onCreate() {
        super.onCreate();

    actividadStorage = getSharedPreferences(
        "viarank_activity_tracking",
        MODE_PRIVATE
);

// Recuperar los acumulados si Android recrea el servicio.
boolean recuperarAnterior =
        actividadStorage.getBoolean("trackingActivo", false);

long inicioGuardado = actividadStorage.getLong("horaInicio", 0L);

horaInicio = recuperarAnterior && inicioGuardado > 0
        ? inicioGuardado
        : System.currentTimeMillis();

actividadPausada = recuperarAnterior
        && actividadStorage.getBoolean("actividadPausada", false);

distanciaMetros = recuperarAnterior
        ? actividadStorage.getFloat("distanciaMetros", 0f)
        : 0f;

tiempoMovimientoMs = recuperarAnterior
        ? actividadStorage.getLong("tiempoMovimientoMs", 0L)
        : 0L;
        actividadStorage.edit()
        .putBoolean("trackingActivo", true)
        .putLong("horaInicio", horaInicio)
        .apply();
        crearCanalNotificacion();

        Notification notification = new NotificationCompat.Builder(this, CHANNEL_ID)
                .setContentTitle("ViaRank")
                .setContentText("ViaRank está registrando tu actividad")
                .setSmallIcon(R.mipmap.ic_launcher)
                .setOngoing(true)
                .build();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(
                    NOTIFICATION_ID,
                    notification,
                    ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION
            );
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }

        locationManager =
                (LocationManager) getSystemService(LOCATION_SERVICE);

        try {
            pausaRefrigerio = actividadPausada &&
                actividadStorage.getBoolean("pausaRefrigerio", false);

            if (!actividadPausada) {
                activarGps();
            } else if (pausaRefrigerio) {
                activarGpsReducido();
            }
            servicioActivo = true;
            instanciaActiva = this;
            iniciarReconocimientoMovimiento();
        } catch (SecurityException e) {
            stopSelf();
        }
    }

        private void emitirAvisoInactividad() {
        if (actividadPausada || !servicioActivo) return;
        limpiarReanudacion();

        try {
            activarGpsReducido();
        } catch (Exception error) {
            android.util.Log.w("ViaRank",
                "No se pudo activar la pausa automatica", error);

            try {
                activarGps();
                gpsReducido = false;
            } catch (Exception restauracion) {
                android.util.Log.e("ViaRank",
                    "No se pudo restaurar el GPS", restauracion);
            }

            emitirAviso(
                "ViaRank - Atencion atleta",
                "No se pudo activar la pausa automatica. Revisa tu actividad.",
                1002
            );
            return;
        }

        actividadPausada = true;
        pausaRefrigerio = true;
        ultimaUbicacion = null;
        ultimaPosicionTimestamp = 0L;

        reiniciarInactividad();

        actividadStorage.edit()
            .putBoolean("actividadPausada", true)
            .putBoolean("pausaRefrigerio", true)
            .apply();

        emitirAviso(
            "ViaRank - Pausa por refrigerio",
            "Pausa automatica por inactividad. Al moverte se reanudara el registro.",
            1002
        );
    }

    private void emitirAviso(String titulo, String mensaje, int idAviso) {
        try {
            if (!getSharedPreferences("viarank_notification_settings", 0)
                    .getBoolean("batteryAlertsEnabled", true)) {
                return;
            }

            NotificationManager manager =
                    getSystemService(NotificationManager.class);

            if (manager == null || !manager.areNotificationsEnabled()) {
                return;
            }

            if (Build.VERSION.SDK_INT >= 33 &&
                checkSelfPermission("android.permission.POST_NOTIFICATIONS")
                    != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                return;
            }

            String canal = "viarank_battery_alerts";

            android.net.Uri sonido = android.net.Uri.parse(
                "android.resource://" + getPackageName()
                    + "/" + R.raw.viarank_silbato);

            NotificationChannel channel = new NotificationChannel(
                canal,
                "Avisos de ahorro de bateria",
                NotificationManager.IMPORTANCE_HIGH);

            channel.setSound(sonido,
                new android.media.AudioAttributes.Builder()
                    .setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION)
                    .setContentType(
                        android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION)
                    .build());

            channel.enableVibration(false);
            manager.createNotificationChannel(channel);

            

            Notification aviso = new NotificationCompat.Builder(this, canal)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(titulo)
                .setContentText(mensaje)
                .setStyle(new NotificationCompat.BigTextStyle()
                    .bigText(mensaje))
                .setAutoCancel(true)
                .build();

            manager.notify(idAviso, aviso);

        } catch (Exception error) {
            android.util.Log.w("ViaRank",
                "No se pudo emitir el aviso", error);
        }
    }

    private void crearCanalNotificacion() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                    CHANNEL_ID,
                    "Registro de actividad",
                    NotificationManager.IMPORTANCE_LOW
            );

            NotificationManager manager =
                    getSystemService(NotificationManager.class);

            manager.createNotificationChannel(channel);
        }
    }

   @Override
public void onLocationChanged(Location location) {
    long timestampActual = System.currentTimeMillis();
    precisionGps = location.getAccuracy();
    if (actividadPausada && pausaRefrigerio) {
        if (comprobarReanudacion(location)) return;
    }

    comprobarInactividad(location);

    if (!actividadPausada) {
        comprobarVehiculo();
    }

    if (actividadPausada) {
        ultimaUbicacion = null;
        ultimaPosicionTimestamp = 0L;
        return;
    }
    if (location.getAccuracy() > 100) {
        return;
    }

    registrarPuntoGps(location, timestampActual);
}

private void registrarPuntoGps(Location location, long timestampActual) {
    // Guardar coordenadas sin alterar los calculos GPS.
    ActivityRouteStore.addPoint(this, location);

    if (ultimaUbicacion != null) {
        float metros =
                ultimaUbicacion.distanceTo(location);

        if (metros >= 2 && metros <= 100) {
            distanciaMetros += metros;
            if (ultimaPosicionTimestamp > 0) {
                long intervaloMs = timestampActual - ultimaPosicionTimestamp;
                if (intervaloMs > 0 && intervaloMs <= 10000) {
                    tiempoMovimientoMs += intervaloMs;
                }
            }
        }
    }

    ultimaUbicacion = location;
    ultimaPosicionTimestamp = timestampActual;
actividadStorage.edit()
        .putFloat("distanciaMetros", distanciaMetros)
        .putLong("tiempoMovimientoMs", tiempoMovimientoMs)
        .putLong("horaInicio", horaInicio)
        .putLong("ultimaActualizacion", System.currentTimeMillis())
        .apply();
}

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent != null && ACTION_PAUSE.equals(intent.getAction())) {
            limpiarReanudacion();
            actividadPausada = true;
            pausaRefrigerio =
                intent.getBooleanExtra("refrigerio", false);

            suspenderGps();
            gpsReducido = false;

            ultimaUbicacion = null;
            ultimaPosicionTimestamp = 0L;

            if (pausaRefrigerio) {
                try {
                    activarGpsReducido();
                } catch (Exception error) {
                    pausaRefrigerio = false;
                    android.util.Log.w("ViaRank",
                        "GPS reducido no disponible", error);
                }
            }

            actividadStorage.edit()
                .putBoolean("actividadPausada", true)
                .putBoolean("pausaRefrigerio", pausaRefrigerio)
                .apply();

        } else if (intent != null &&
                   ACTION_RESUME.equals(intent.getAction())) {

            if (actividadPausada) {
                reanudarRegistro();
            }
        }

        return START_STICKY;
    }


    @Override
    public void onDestroy() {
        instanciaActiva = null;
        detenerReconocimientoMovimiento();
        servicioActivo = false;
        precisionGps = -1f;
        stopService(new Intent(this, FloatingIconService.class));
        if (locationManager != null) {
            locationManager.removeUpdates(this);
        }

        if (actividadStorage != null) {
            boolean finalizacionVoluntaria =
        actividadStorage.getBoolean("finalizacionVoluntaria", false);

if (finalizacionVoluntaria) {
    actividadStorage.edit()
            .putBoolean("trackingActivo", false)
            .putBoolean("actividadPausada", false)
            .apply();
}
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
