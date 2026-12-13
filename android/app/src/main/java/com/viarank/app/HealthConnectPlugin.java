package com.viarank.app;

import androidx.health.connect.client.HealthConnectClient;
import androidx.health.connect.client.PermissionController;
import androidx.health.connect.client.permission.HealthPermission;
import androidx.health.connect.client.records.DistanceRecord;
import androidx.health.connect.client.units.Length;
import androidx.health.connect.client.records.ExerciseSessionRecord;
import androidx.health.connect.client.request.ReadRecordsRequest;
import androidx.health.connect.client.response.ReadRecordsResponse;
import androidx.health.connect.client.time.TimeRangeFilter;

import java.util.Set;
import java.util.Collections;
import java.time.Instant;

import kotlin.ResultKt;
import kotlin.coroutines.Continuation;
import kotlin.coroutines.CoroutineContext;
import kotlin.coroutines.EmptyCoroutineContext;
import kotlin.coroutines.intrinsics.IntrinsicsKt;
import kotlin.jvm.JvmClassMappingKt;

import com.getcapacitor.JSObject;
import com.getcapacitor.JSArray;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "HealthConnect")
public class HealthConnectPlugin extends Plugin {

    @PluginMethod
    public void requestHealthPermissions(PluginCall call) {
        try {
            int status = HealthConnectClient.getSdkStatus(getContext());

            if (status != HealthConnectClient.SDK_AVAILABLE) {
                call.reject("Health Connect no disponible. Verifica su instalacion, actualizacion y compatibilidad.");
                return;
            }

            MainActivity activity = (MainActivity) getActivity();
            activity.requestHealthConnectPermissions(call);
        } catch (Exception e) {
            call.reject("No se pudo conectar con Health Connect", e);
        }
    }

    @PluginMethod
    public void checkPermissions(PluginCall call) {
        try {
            HealthConnectClient client = HealthConnectClient.getOrCreate(getContext());
            PermissionController controller = client.getPermissionController();

            String exercisePermission = HealthPermission.getReadPermission(
                JvmClassMappingKt.getKotlinClass(ExerciseSessionRecord.class)
            );

            String distancePermission = HealthPermission.getReadPermission(
                JvmClassMappingKt.getKotlinClass(DistanceRecord.class)
            );

            Continuation<Set<String>> continuation = new Continuation<Set<String>>() {
                @Override
                public CoroutineContext getContext() {
                    return EmptyCoroutineContext.INSTANCE;
                }

                @Override
                public void resumeWith(Object result) {
                    try {
                        ResultKt.throwOnFailure(result);

                        @SuppressWarnings("unchecked")
                        Set<String> granted = (Set<String>) result;

                        JSObject response = new JSObject();
                        response.put("exercise", granted.contains(exercisePermission));
                        response.put("distance", granted.contains(distancePermission));
                        response.put(
                            "allGranted",
                            granted.contains(exercisePermission) &&
                            granted.contains(distancePermission)
                        );

                        call.resolve(response);
                    } catch (Exception error) {
                        call.reject("Error comprobando permisos de Health Connect", error);
                    }
                }
            };

            Object immediateResult = controller.getGrantedPermissions(continuation);
            if (immediateResult != IntrinsicsKt.getCOROUTINE_SUSPENDED()) {
                continuation.resumeWith(immediateResult);
            }

        } catch (Exception error) {
            call.reject("Error iniciando Health Connect", error);
        }
    }


    private <T extends androidx.health.connect.client.records.Record>
    void readAllPages(
        HealthConnectClient client,
        kotlin.reflect.KClass<T> recordType,
        TimeRangeFilter timeRange,
        String pageToken,
        java.util.List<T> records,
        java.util.Set<String> tokens,
        java.util.function.Consumer<java.util.List<T>> onSuccess,
        java.util.function.Consumer<Exception> onError
    ) {
        try {
            ReadRecordsRequest<T> request = new ReadRecordsRequest<>(
                recordType,
                timeRange,
                Collections.emptySet(),
                false,
                1000,
                pageToken
            );

            Continuation<ReadRecordsResponse<T>> continuation =
                new Continuation<ReadRecordsResponse<T>>() {
                    @Override
                    public CoroutineContext getContext() {
                        return EmptyCoroutineContext.INSTANCE;
                    }

                    @Override
                    public void resumeWith(Object result) {
                        try {
                            ResultKt.throwOnFailure(result);

                            @SuppressWarnings("unchecked")
                            ReadRecordsResponse<T> response =
                                (ReadRecordsResponse<T>) result;

                            records.addAll(response.getRecords());

                            String next = response.getPageToken();

                            if (next == null || next.isEmpty()) {
                                onSuccess.accept(records);
                            } else {
                                if (!tokens.add(next)) {
                                    throw new IllegalStateException(
                                        "Health Connect repitio una pagina"
                                    );
                                }

                                readAllPages(
                                    client, recordType, timeRange,
                                    next, records, tokens,
                                    onSuccess, onError
                                );
                            }
                        } catch (Exception error) {
                            onError.accept(error);
                        }
                    }
                };

            Object result = client.readRecords(request, continuation);

            if (result != IntrinsicsKt.getCOROUTINE_SUSPENDED()) {
                continuation.resumeWith(result);
            }
        } catch (Exception error) {
            onError.accept(error);
        }
    }

    @PluginMethod
    public void readActivities(PluginCall call) {
        try {
            HealthConnectClient client = HealthConnectClient.getOrCreate(getContext());

            Instant endTime = Instant.now();
            Instant startTime = endTime.minusSeconds(30L * 24L * 60L * 60L);

            readAllPages(
                client,
                JvmClassMappingKt.getKotlinClass(ExerciseSessionRecord.class),
                TimeRangeFilter.between(startTime, endTime),
                null,
                new java.util.ArrayList<>(),
                new java.util.HashSet<>(),
                records -> {
                    JSArray activities = new JSArray();

                            for (ExerciseSessionRecord record : records) {
                                JSObject activity = new JSObject();
                                activity.put("id", record.getMetadata().getId());
                                activity.put("exerciseType", record.getExerciseType());
                                activity.put("startTime", record.getStartTime().toString());
                                activity.put("endTime", record.getEndTime().toString());

                                long elapsedMillis =
                                    java.time.Duration.between(
                                        record.getStartTime(),
                                        record.getEndTime()
                                    ).toMillis();

                                long pausedMillis = 0;
                                int pauseCount = 0;

                                for (
                                    androidx.health.connect.client.records.ExerciseSegment segment
                                    : record.getSegments()
                                ) {
                                    int segmentType = segment.getSegmentType();

                                    if (
                                        segmentType ==
                                            androidx.health.connect.client.records.ExerciseSegment.EXERCISE_SEGMENT_TYPE_PAUSE ||
                                        segmentType ==
                                            androidx.health.connect.client.records.ExerciseSegment.EXERCISE_SEGMENT_TYPE_REST
                                    ) {
                                        pausedMillis += Math.max(
                                            0L,
                                            java.time.Duration.between(
                                                segment.getStartTime(),
                                                segment.getEndTime()
                                            ).toMillis()
                                        );

                                        pauseCount++;
                                    }
                                }

                                activity.put(
                                    "elapsedSeconds",
                                    elapsedMillis / 1000L
                                );

                                activity.put(
                                    "exerciseDurationSeconds",
                                    Math.max(0L, elapsedMillis - pausedMillis) / 1000L
                                );

                                activity.put(
                                    "pausedSeconds",
                                    pausedMillis / 1000L
                                );

                                activity.put(
                                    "pauseCount",
                                    pauseCount
                                );

                                activity.put(
                                    "segmentCount",
                                    record.getSegments().size()
                                );
                                activity.put(
                                    "source",
                                    record.getMetadata().getDataOrigin().getPackageName()
                                );

                                if (record.getTitle() != null) {
                                    activity.put("title", record.getTitle());
                                }

                                activities.put(activity);
                            }

                            JSObject output = new JSObject();
                            output.put("count", records.size());
                            output.put("activities", activities);
                    call.resolve(output);
                },
                error -> call.reject(
                    "Error leyendo Health Connect", error
                )
            );

        } catch (Exception error) {
            call.reject("Error iniciando lectura de Health Connect", error);
        }
    }

    @PluginMethod
    public void readDistances(PluginCall call) {
        try {
            HealthConnectClient client = HealthConnectClient.getOrCreate(getContext());

            Instant endTime = Instant.now();
            Instant startTime = endTime.minusSeconds(30L * 24L * 60L * 60L);

            readAllPages(
                client,
                JvmClassMappingKt.getKotlinClass(DistanceRecord.class),
                TimeRangeFilter.between(startTime, endTime),
                null,
                new java.util.ArrayList<>(),
                new java.util.HashSet<>(),
                records -> {
                    JSArray distances = new JSArray();
                            double totalKilometers = 0.0;

                            for (DistanceRecord record : records) {
                                double kilometers = record.getDistance().getKilometers();
                                totalKilometers += kilometers;

                                JSObject item = new JSObject();
                                item.put("id", record.getMetadata().getId());
                                item.put("kilometers", kilometers);
                                item.put("startTime", record.getStartTime().toString());
                                item.put("endTime", record.getEndTime().toString());
                                item.put(
                                    "source",
                                    record.getMetadata().getDataOrigin().getPackageName()
                                );

                                distances.put(item);
                            }

                            JSObject output = new JSObject();
                            output.put("count", records.size());
                            output.put("totalKilometers", totalKilometers);
                            output.put("distances", distances);
                    call.resolve(output);
                },
                error -> call.reject(
                    "Error leyendo Health Connect", error
                )
            );

        } catch (Exception error) {
            call.reject("Error iniciando lectura de distancias de Health Connect", error);
        }
    }
    @PluginMethod
    public void ping(PluginCall call) {
        JSObject result = new JSObject();
        result.put("message", "Health Connect disponible");
        call.resolve(result);
    }

    @PluginMethod
    public void checkAvailability(PluginCall call) {
        int status = HealthConnectClient.getSdkStatus(getContext());

        JSObject result = new JSObject();
        result.put("available", status == HealthConnectClient.SDK_AVAILABLE);
        result.put("status", status);

        call.resolve(result);
    }
}
