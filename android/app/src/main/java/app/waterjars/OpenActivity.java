package app.waterjars;

import androidx.browser.customtabs.CustomTabsCallback;
import com.google.androidbrowserhelper.trusted.LauncherActivity;

/**
 * Opens our website full screen. The library closes the app on purpose when Chrome cannot check the website,
 * for example on a weak network. This app stays open and shows the page with an address bar.
 */
public class OpenActivity extends LauncherActivity {
    @Override
    protected CustomTabsCallback getCustomTabsCallback() {
        return new CustomTabsCallback();
    }
}
