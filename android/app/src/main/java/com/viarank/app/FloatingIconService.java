package com.viarank.app;

import android.app.Service;
import android.content.Intent;
import android.graphics.PixelFormat;
import android.os.IBinder;
import android.os.Handler;
import android.os.Looper;
import android.content.SharedPreferences;
import android.provider.Settings;
import android.view.Gravity;
import android.view.MotionEvent;
import android.view.View;
import android.view.WindowManager;
import android.widget.ImageView;

import androidx.annotation.Nullable;

public class FloatingIconService extends Service {

    private WindowManager windowManager;
    private ImageView floatingIcon;
    private final Handler blinkHandler = new Handler(Looper.getMainLooper());
    private boolean iconoVisible = true;

    private boolean receptorRegistrado = false;

    private boolean pantallaEncendida() {
        android.os.PowerManager power =
            (android.os.PowerManager) getSystemService(POWER_SERVICE);

        return power != null && power.isInteractive();
    }

    private final android.content.BroadcastReceiver receptorPantalla =
        new android.content.BroadcastReceiver() {
            @Override
            public void onReceive(
                    android.content.Context context, Intent intent) {

                blinkHandler.removeCallbacks(comprobarPausa);

                if (Intent.ACTION_SCREEN_ON.equals(intent.getAction())) {
                    blinkHandler.post(comprobarPausa);
                }
            }
        };


    private final Runnable comprobarPausa = new Runnable() {
        @Override
        public void run() {
            if (floatingIcon == null || !pantallaEncendida()) return;

            SharedPreferences storage = getSharedPreferences(
                    "viarank_activity_tracking", MODE_PRIVATE
            );

            boolean pausada = storage.getBoolean("actividadPausada", false);
            boolean activa = ActivityTrackingService.isServiceRunning();

            if (activa && pausada) {
                iconoVisible = !iconoVisible;
                floatingIcon.setAlpha(iconoVisible ? 1f : 0f);
            } else {
                iconoVisible = true;
                floatingIcon.setAlpha(1f);
            }

            blinkHandler.postDelayed(this, 1000);
        }
    };

    @Override
    public void onCreate() {
        super.onCreate();

        if (!Settings.canDrawOverlays(this)) {
            stopSelf();
            return;
        }

        windowManager = (WindowManager) getSystemService(WINDOW_SERVICE);

        floatingIcon = new ImageView(this);
        floatingIcon.setImageResource(R.drawable.viarank_flotante);
        floatingIcon.setScaleType(ImageView.ScaleType.FIT_CENTER);

        int size = (int) (72 * getResources().getDisplayMetrics().density);

        WindowManager.LayoutParams params =
                new WindowManager.LayoutParams(
                        size,
                        size,
                        WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
                        WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,
                        PixelFormat.TRANSLUCENT
                );

        params.gravity = Gravity.TOP | Gravity.START;
        android.graphics.Rect limites = new android.graphics.Rect();

        if (android.os.Build.VERSION.SDK_INT >= 30) {
            android.view.WindowMetrics metrics =
                windowManager.getCurrentWindowMetrics();

            limites.set(metrics.getBounds());

            android.graphics.Insets insets =
                metrics.getWindowInsets().getInsetsIgnoringVisibility(
                    android.view.WindowInsets.Type.systemBars());

            limites.inset(insets.left, insets.top,
                          insets.right, insets.bottom);
        } else {
            android.graphics.Point pantalla =
                new android.graphics.Point();

            windowManager.getDefaultDisplay().getSize(pantalla);
            limites.set(0, 0, pantalla.x, pantalla.y);
        }

        int margen = (int) (8 * getResources().getDisplayMetrics().density);

        params.x = Math.max(0, limites.width() - size - margen);
        params.y = Math.max(0, limites.height() - size - margen);

        floatingIcon.setOnTouchListener(new View.OnTouchListener() {

            private int initialX;
            private int initialY;
            private float initialTouchX;
            private float initialTouchY;
            private boolean moved;

            @Override
            public boolean onTouch(View view, MotionEvent event) {

                switch (event.getAction()) {

                    case MotionEvent.ACTION_DOWN:
                        initialX = params.x;
                        initialY = params.y;
                        initialTouchX = event.getRawX();
                        initialTouchY = event.getRawY();
                        moved = false;
                        return true;

                    case MotionEvent.ACTION_MOVE:
                        float dx = event.getRawX() - initialTouchX;
                        float dy = event.getRawY() - initialTouchY;

                        if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
                            moved = true;
                        }

                        params.x = initialX + (int) dx;
                        params.y = initialY + (int) dy;

                        windowManager.updateViewLayout(floatingIcon, params);
                        return true;

                    case MotionEvent.ACTION_UP:
                        if (!moved) {
                            Intent intent = new Intent(
                                    FloatingIconService.this,
                                    MainActivity.class
                            );
                            intent.addFlags(
                                    Intent.FLAG_ACTIVITY_NEW_TASK |
                                    Intent.FLAG_ACTIVITY_SINGLE_TOP
                            );
                            intent.putExtra("viarank_abrir_registro", true);
                            startActivity(intent);
                        }
                        return true;
                }

                return false;
            }
        });

        windowManager.addView(floatingIcon, params);

        android.content.IntentFilter filtro =
            new android.content.IntentFilter();

        filtro.addAction(Intent.ACTION_SCREEN_ON);
        filtro.addAction(Intent.ACTION_SCREEN_OFF);

        if (android.os.Build.VERSION.SDK_INT >= 33) {
            registerReceiver(receptorPantalla, filtro,
                android.content.Context.RECEIVER_NOT_EXPORTED);
        } else {
            registerReceiver(receptorPantalla, filtro);
        }

        receptorRegistrado = true;
        blinkHandler.post(comprobarPausa);
    }

    @Override
    public void onDestroy() {
        if (receptorRegistrado) {
            unregisterReceiver(receptorPantalla);
            receptorRegistrado = false;
        }
        blinkHandler.removeCallbacks(comprobarPausa);
        if (floatingIcon != null && windowManager != null) {
            windowManager.removeView(floatingIcon);
        }
        super.onDestroy();
    }

    @Nullable
    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}