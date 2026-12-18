package com.tenkdaysclub.app;

import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;

/**
 * SAVING A FILE THE PAGE MAKES (Time Log export, calendar files, the belief card).
 *
 * The site makes these as an in-memory file and "clicks" a download link. An
 * Android WebView has no download manager, so that click does nothing: the
 * button looks dead. src/native/AppDownloads.tsx hands the file here instead.
 * It goes to the phone's Downloads folder (no permission needed), a short
 * message says so, and a calendar file or picture is then opened in the phone's
 * own calendar or gallery.
 */
@CapacitorPlugin(name = "FileSave")
public class FileSavePlugin extends Plugin {

    @PluginMethod
    public void save(PluginCall call) {
        String data = call.getString("data");
        String name = SafeFileName.clean(call.getString("filename"));
        String mime = call.getString("mime", "application/octet-stream");
        if (data == null || data.isEmpty()) {
            call.reject("no data");
            return;
        }
        try {
            byte[] bytes = Base64.decode(data, Base64.DEFAULT);
            Uri uri = write(name, mime, bytes);
            getActivity().runOnUiThread(() -> {
                Toast.makeText(getContext(), "Saved to Downloads: " + name, Toast.LENGTH_LONG).show();
                if (mime.startsWith("image/") || mime.startsWith("text/calendar")) open(uri, mime);
            });
            JSObject result = new JSObject();
            result.put("filename", name);
            call.resolve(result);
        } catch (Exception e) {
            call.reject("could not save: " + e.getMessage());
        }
    }

    private Uri write(String name, String mime, byte[] bytes) throws Exception {
        if (Build.VERSION.SDK_INT >= 29) {
            ContentResolver resolver = getContext().getContentResolver();
            ContentValues values = new ContentValues();
            values.put(MediaStore.Downloads.DISPLAY_NAME, name);
            values.put(MediaStore.Downloads.MIME_TYPE, mime);
            values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
            Uri uri = resolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
            if (uri == null) throw new Exception("no Downloads folder");
            try (OutputStream out = resolver.openOutputStream(uri)) {
                out.write(bytes);
            }
            return uri;
        }
        // Older phones: the app's own Downloads folder (no storage permission needed).
        File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
        File file = new File(dir, name);
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(bytes);
        }
        return FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
    }

    private void open(Uri uri, String mime) {
        try {
            Intent view = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(view);
        } catch (Exception ignored) {
            // No app for it: the saved file and the message are enough.
        }
    }
}
