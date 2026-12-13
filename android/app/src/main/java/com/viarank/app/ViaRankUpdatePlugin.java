package com.viarank.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.PluginMethod;

import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.install.model.UpdateAvailability;

@CapacitorPlugin(name = "ViaRankUpdate")
public class ViaRankUpdatePlugin extends Plugin {

    @PluginMethod
    public void openGooglePlay(PluginCall call) {
        String packageName = getContext().getPackageName();

        try {
            android.content.Intent intent = new android.content.Intent(
                android.content.Intent.ACTION_VIEW,
                android.net.Uri.parse("market://details?id=" + packageName)
            );

            intent.setPackage("com.android.vending");
            getActivity().startActivity(intent);
            call.resolve();

        } catch (Exception error) {
            try {
                android.content.Intent browser = new android.content.Intent(
                    android.content.Intent.ACTION_VIEW,
                    android.net.Uri.parse(
                        "https://play.google.com/store/apps/details?id=" + packageName
                    )
                );

                getActivity().startActivity(browser);
                call.resolve();

            } catch (Exception fallbackError) {
                call.reject("No se pudo abrir Google Play", fallbackError);
            }
        }
    }

    @PluginMethod
    public void checkForUpdate(PluginCall call) {

        AppUpdateManager manager =
            AppUpdateManagerFactory.create(getContext());

        manager.getAppUpdateInfo()
            .addOnSuccessListener(info -> {

                long installedVersionCode;

                try {
                    android.content.pm.PackageInfo packageInfo =
                        getContext().getPackageManager().getPackageInfo(
                            getContext().getPackageName(), 0
                        );

                    if (android.os.Build.VERSION.SDK_INT >= 28) {
                        installedVersionCode = packageInfo.getLongVersionCode();
                    } else {
                        installedVersionCode = packageInfo.versionCode;
                    }
                } catch (Exception versionError) {
                    installedVersionCode = -1;
                }

                int availableVersionCode = info.availableVersionCode();

                boolean available =
                    info.updateAvailability() ==
                    UpdateAvailability.UPDATE_AVAILABLE ||
                    (
                        installedVersionCode > 0 &&
                        availableVersionCode > installedVersionCode
                    );

                JSObject result = new JSObject();
                result.put("available", available);
                result.put(
                    "availableVersionCode",
                    info.availableVersionCode()
                );

                call.resolve(result);
            })
            .addOnFailureListener(error -> {

                JSObject result = new JSObject();
                result.put("available", false);
                result.put("error", "No se pudo consultar Google Play");

                call.resolve(result);
            });
    }
}