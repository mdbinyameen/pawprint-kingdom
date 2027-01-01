package com.bmtechstudios.pawprintkingdom;

import android.app.NativeActivity;
import android.content.ComponentName;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import java.io.File;
import java.io.IOException;

/** Opens the C++ game over the whole screen and keeps the screen on. The game itself does the rest. */
public final class GameActivity extends NativeActivity {
    @Override
    protected void onCreate(Bundle state) {
        // The second test icon leaves a note for the game: start with the final battle.
        File note = new File(getFilesDir(), "final-battle");
        ComponentName from = getIntent().getComponent();
        try {
            if (from != null && from.getClassName().endsWith(".FinalBattle")) note.createNewFile(); else note.delete();
        } catch (IOException e) {
            // Then the game opens on its starting screen.
        }
        WindowManager.LayoutParams look = getWindow().getAttributes();
        if (Build.VERSION.SDK_INT >= 28) look.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        getWindow().setAttributes(look);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        hideBars();
        super.onCreate(state);
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) hideBars();
    }

    @SuppressWarnings("deprecation") // Works on every Android version the game supports.
    private void hideBars() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
}
