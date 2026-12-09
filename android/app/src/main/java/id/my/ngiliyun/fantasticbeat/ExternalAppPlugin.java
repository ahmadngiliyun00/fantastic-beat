package id.my.ngiliyun.fantasticbeat;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Memeriksa dan membuka aplikasi lain lewat skema URL (misalnya spotify:).
 * Sejak Android 11 hasil pemeriksaan bergantung pada blok queries di AndroidManifest.xml.
 */
@CapacitorPlugin(name = "ExternalApp")
public class ExternalAppPlugin extends Plugin {

    @PluginMethod
    public void canOpenUrl(PluginCall call) {
        Intent intent = viewIntent(call);
        if (intent == null) return;
        PackageManager pm = getContext().getPackageManager();
        JSObject ret = new JSObject();
        ret.put("value", intent.resolveActivity(pm) != null);
        call.resolve(ret);
    }

    @PluginMethod
    public void openUrl(PluginCall call) {
        Intent intent = viewIntent(call);
        if (intent == null) return;
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        boolean completed;
        try {
            getContext().startActivity(intent);
            completed = true;
        } catch (ActivityNotFoundException e) {
            completed = false;
        }
        JSObject ret = new JSObject();
        ret.put("completed", completed);
        call.resolve(ret);
    }

    private Intent viewIntent(PluginCall call) {
        String url = call.getString("url");
        if (url == null || url.isEmpty()) {
            call.reject("URL wajib diisi.");
            return null;
        }
        return new Intent(Intent.ACTION_VIEW, Uri.parse(url));
    }
}
