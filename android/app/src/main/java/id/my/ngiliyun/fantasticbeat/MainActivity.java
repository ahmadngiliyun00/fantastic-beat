package id.my.ngiliyun.fantasticbeat;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        // Plugin milik aplikasi harus didaftarkan sebelum bridge dibuat di super.onCreate.
        registerPlugin(ExternalAppPlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
    }
}
