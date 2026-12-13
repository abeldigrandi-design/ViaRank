package com.viarank.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.os.SystemClock;
import com.google.android.gms.location.ActivityRecognitionResult;
import com.google.android.gms.location.DetectedActivity;

public class ActivityMotionReceiver extends BroadcastReceiver {

    private static volatile int motionType =
        DetectedActivity.UNKNOWN;

    private static volatile int confidence = 0;
    private static volatile long lastUpdate = 0L;

    @Override
    public void onReceive(Context context, Intent intent) {

        if (intent == null ||
            !ActivityRecognitionResult.hasResult(intent)) {
            return;
        }

        ActivityRecognitionResult result =
            ActivityRecognitionResult.extractResult(intent);

        if (result == null) return;

        DetectedActivity activity =
            result.getMostProbableActivity();

        motionType = activity.getType();
        confidence = activity.getConfidence();
        lastUpdate = result.getElapsedRealtimeMillis();
        ActivityTrackingService.recibirMovimiento();
    }

    public static int getMotionType() {
        return motionType;
    }

    public static int getConfidence() {
        return confidence;
    }

    public static long getLastUpdate() {
        return lastUpdate;
    }

    public static void reset() {
        lastUpdate = 0L;
        motionType = DetectedActivity.UNKNOWN;
        confidence = 0;
    }
}