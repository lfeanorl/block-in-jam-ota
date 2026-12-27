package com.feanorgames.blockinjam;

import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.core.view.ViewCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Arrays;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            final View rootView = getWindow().getDecorView();
            rootView.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
                int w = r - l;
                int h = b - t;
                if (w <= 0 || h <= 0) return;
                float density = getResources().getDisplayMetrics().density;
                int edgePx = Math.round(60f * density);
                int stripPx = Math.round(200f * density);
                int top = Math.max(0, (h - stripPx) / 2);
                int bottom = Math.min(h, top + stripPx);
                Rect leftRect = new Rect(0, top, Math.min(edgePx, w), bottom);
                Rect rightRect = new Rect(Math.max(0, w - edgePx), top, w, bottom);
                ViewCompat.setSystemGestureExclusionRects(v, Arrays.asList(leftRect, rightRect));
            });
        }
    }
}
