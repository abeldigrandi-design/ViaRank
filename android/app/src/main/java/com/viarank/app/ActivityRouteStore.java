package com.viarank.app;

import android.content.Context;
import android.location.Location;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

public class ActivityRouteStore {

    private static final String FILE_NAME = "viarank_route_points.jsonl";

    public static synchronized boolean archivePreviousRoute(Context context) {
        File current = new File(context.getFilesDir(), FILE_NAME);

        if (!current.exists()) {
            return true;
        }

        if (current.length() == 0) {
            return current.delete();
        }

        File archive = new File(
            context.getFilesDir(),
            "viarank_route_" + System.currentTimeMillis() + ".jsonl"
        );

        boolean archived = current.renameTo(archive);

        if (!archived) {
            android.util.Log.e(
                "ViaRankRoute",
                "No se pudo archivar el recorrido anterior"
            );
        }

        return archived;
    }
    public static synchronized void reset(Context context) {
        File file = new File(context.getFilesDir(), FILE_NAME);

        if (file.exists() && !file.delete()) {
            android.util.Log.w(
                "ViaRankRoute",
                "No se pudo reiniciar el archivo del recorrido"
            );
        }
    }

    public static synchronized void addPoint(
            Context context,
            Location location
    ) {
        try {
            JSONObject point = new JSONObject();

            point.put("latitude", location.getLatitude());
            point.put("longitude", location.getLongitude());
            point.put("timestamp", location.getTime());

            File file = new File(context.getFilesDir(), FILE_NAME);

            try (FileOutputStream output =
                         new FileOutputStream(file, true)) {

                String line = point.toString() + "\n";

                output.write(
                    line.getBytes(StandardCharsets.UTF_8)
                );
            }

        } catch (Exception error) {
            android.util.Log.e(
                "ViaRankRoute",
                "No se pudo guardar un punto GPS",
                error
            );
        }
    }

    public static synchronized JSONArray getPoints(Context context) {
        JSONArray points = new JSONArray();

        File file = new File(context.getFilesDir(), FILE_NAME);

        if (!file.exists()) {
            return points;
        }

        try (
            BufferedReader reader = new BufferedReader(
                new InputStreamReader(
                    new FileInputStream(file),
                    StandardCharsets.UTF_8
                )
            )
        ) {
            String line;

            while ((line = reader.readLine()) != null) {
                try {
                    points.put(new JSONObject(line));
                } catch (Exception ignored) {
                    // Ignorar una linea incompleta sin perder las demas.
                }
            }

        } catch (Exception error) {
            android.util.Log.e(
                "ViaRankRoute",
                "No se pudo leer el recorrido GPS",
                error
            );
        }

        return points;
    }
}