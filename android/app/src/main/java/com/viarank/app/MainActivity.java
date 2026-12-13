package com.viarank.app;

import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.content.Intent;
import androidx.activity.result.ActivityResultLauncher;
import androidx.health.connect.client.permission.HealthPermission;
import androidx.health.connect.client.records.DistanceRecord;
import androidx.health.connect.client.records.ExerciseSessionRecord;
import java.util.Set;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.PluginCall;
import com.getcapacitor.JSObject;

public class MainActivity extends BridgeActivity {
    private ActivityResultLauncher<Set<String>> healthPermissionLauncher;
    private PluginCall healthPermissionCall;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(HealthConnectPlugin.class);
        registerPlugin(ActivityTrackingPlugin.class);
        registerPlugin(FloatingIconPlugin.class);
        registerPlugin(ViaRankUpdatePlugin.class);
        healthPermissionLauncher = registerForActivityResult(
            androidx.health.connect.client.PermissionController.createRequestPermissionResultContract(),
            grantedPermissions -> {
                if (healthPermissionCall != null) {
                    PluginCall pending = healthPermissionCall;
                    healthPermissionCall = null;

                    JSObject response = new JSObject();
                    response.put("requested", true);
                    response.put("grantedCount", grantedPermissions.size());
                    pending.resolve(response);
                }
            }
        );

        super.onCreate(savedInstanceState);
        abrirRegistroSiCorresponde(getIntent());
        abrirPrivacidadHealthConnect(getIntent());
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        abrirRegistroSiCorresponde(intent);
        abrirPrivacidadHealthConnect(intent);
    }

    private void abrirPrivacidadHealthConnect(Intent intent) {
        if (intent == null) return;

        String action = intent.getAction();

        if ("androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE".equals(action) ||
            "android.intent.action.VIEW_PERMISSION_USAGE".equals(action)) {

            intent.setAction(null);
            esperarWebViewParaPrivacidad(0);
        }
    }

    private void esperarWebViewParaPrivacidad(int intento) {
        if (intento >= 40) return;

        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (getBridge() == null ||
                getBridge().getWebView() == null) {
                esperarWebViewParaPrivacidad(intento + 1);
                return;
            }

            getBridge().getWebView().evaluateJavascript(
                "(function(){let n=0;const t=setInterval(function(){" +
                "const r=document.getElementById('root');" +
                "if(r&&r.children.length>0){clearInterval(t);" +
                "if(window.location.pathname!='/support'){" +
                "window.history.pushState({},'','/support');" +
                "window.dispatchEvent(new PopStateEvent('popstate'));}" +
                "}else if(++n>=40){clearInterval(t);}},250);})();",
                null
            );
        }, 250);
    }

private void abrirRegistroSiCorresponde(Intent intent) {
        if (intent == null ||
                !intent.getBooleanExtra("viarank_abrir_registro", false)) {
            return;
        }

        intent.removeExtra("viarank_abrir_registro");
        esperarWebViewParaRegistro(0);
    }

    private void esperarWebViewParaRegistro(int intento) {
        if (intento >= 40) {
            android.util.Log.w(
                    "ViaRank",
                    "No se pudo preparar la navegacion al registro."
            );
            return;
        }

        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            if (getBridge() == null ||
                    getBridge().getWebView() == null) {
                esperarWebViewParaRegistro(intento + 1);
                return;
            }

            String script =
                    "(function() {" +
                    "let intentos = 0;" +
                    "const comprobar = setInterval(function() {" +
                    "  const raiz = document.getElementById('root');" +
                    "  if (raiz && raiz.children.length > 0) {" +
                    "    clearInterval(comprobar);" +
                    "    if (window.location.pathname !== '/registrar-actividad') {" +
                    "      window.history.pushState({}, '', '/registrar-actividad');" +
                    "      window.dispatchEvent(new PopStateEvent('popstate'));" +
                    "    }" +
                    "  } else if (++intentos >= 40) {" +
                    "    clearInterval(comprobar);" +
                    "  }" +
                    "}, 250);" +
                    "})();";

            getBridge().getWebView().evaluateJavascript(script, null);
        }, 250);
    }

    public void requestHealthConnectPermissions(PluginCall call) {
        if (healthPermissionCall != null) {
            call.reject("Ya hay una solicitud de permisos en curso");
            return;
        }
        healthPermissionCall = call;
        Set<String> permissions = new java.util.HashSet<>();
        permissions.add(HealthPermission.getReadPermission(kotlin.jvm.JvmClassMappingKt.getKotlinClass(ExerciseSessionRecord.class)));
        permissions.add(HealthPermission.getReadPermission(kotlin.jvm.JvmClassMappingKt.getKotlinClass(DistanceRecord.class)));

        healthPermissionLauncher.launch(permissions);
    }
}
