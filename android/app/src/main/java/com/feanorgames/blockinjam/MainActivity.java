package com.feanorgames.blockinjam;

import android.graphics.Rect;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import androidx.activity.EdgeToEdge;
import androidx.core.view.ViewCompat;
import com.getcapacitor.BridgeActivity;
import java.util.Arrays;
import java.util.List;

public class MainActivity extends BridgeActivity {
    private final Rect leftExclusionRect = new Rect();
    private final Rect rightExclusionRect = new Rect();
    private final List<Rect> exclusionRects = Arrays.asList(leftExclusionRect, rightExclusionRect);
    private int lastWidth = -1;
    private int lastHeight = -1;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            final View rootView = getWindow().getDecorView();
            rootView.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> {
                int w = r - l;
                int h = b - t;
                if (w <= 0 || h <= 0 || (w == lastWidth && h == lastHeight)) return;
                lastWidth = w;
                lastHeight = h;

                float density = getResources().getDisplayMetrics().density;
                int edgePx = Math.min(Math.round(52f * density), w / 4);
                // Android enforces max 200dp per edge for system gesture exclusion.
                // Anchor the strip around the lower-middle board/drag corridor so the
                // top header and bottom navigation bar remain clear for system gestures.
                int stripPx = Math.round(200f * density);
                int centerY = Math.round(h * 0.54f);
                int top = Math.max(0, Math.min(h - stripPx, centerY - stripPx / 2));
                int bottom = Math.min(h, top + stripPx);

                leftExclusionRect.set(0, top, edgePx, bottom);
                rightExclusionRect.set(Math.max(0, w - edgePx), top, w, bottom);
                ViewCompat.setSystemGestureExclusionRects(v, exclusionRects);
            });
        }
    }
}
