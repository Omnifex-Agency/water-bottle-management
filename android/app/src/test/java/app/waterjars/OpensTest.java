package app.waterjars;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertNotNull;
import static org.robolectric.Shadows.shadowOf;

import android.app.Activity;
import android.app.Application;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Binder;
import android.os.Bundle;
import android.os.IInterface;
import android.os.Looper;
import androidx.browser.customtabs.CustomTabsCallback;
import com.google.androidbrowserhelper.trusted.LauncherActivity;
import java.lang.reflect.Method;
import java.lang.reflect.Proxy;
import org.junit.After;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.android.controller.ActivityController;
import org.robolectric.annotation.Config;
import org.robolectric.shadows.ShadowPackageManager;

/** Starts the app the way a tap on its icon does. It must not close by itself. */
@RunWith(RobolectricTestRunner.class)
@Config(sdk = {29, 33, 35})
public class OpensTest {
    private final Context context = RuntimeEnvironment.getApplication();

    private ActivityController<? extends Activity> shown;

    @After public void close() {
        if (shown != null) shown.destroy();
    }

    private Activity open() throws Exception {
        Intent icon = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        assertNotNull("the app has no icon to tap", icon);
        Class<? extends Activity> screen = Class.forName(icon.getComponent().getClassName()).asSubclass(Activity.class);
        shown = Robolectric.buildActivity(screen, icon).create().start().resume();
        Activity a = shown.get();
        shadowOf(Looper.getMainLooper()).idle();
        everySwitchedScreenIsListed();
        return a;
    }

    /** A real phone closes the app when it switches a screen that is not in the manifest. The test phone does not, so check it here. */
    private void everySwitchedScreenIsListed() throws Exception {
        PackageManager pm = context.getPackageManager();
        for (String name : new String[] {"ManageDataLauncherActivity", "ShortcutTrampolineActivity", "ColdShortcutActivity", "FocusActivity", "NotificationPermissionRequestActivity"}) {
            ComponentName c = new ComponentName(context, "com.google.androidbrowserhelper.trusted." + name);
            if (pm.getComponentEnabledSetting(c) != PackageManager.COMPONENT_ENABLED_STATE_DEFAULT) pm.getActivityInfo(c, PackageManager.MATCH_DISABLED_COMPONENTS);
        }
    }

    private void addChrome() throws Exception {
        ShadowPackageManager pm = shadowOf(context.getPackageManager());
        ComponentName page = new ComponentName("com.android.chrome", "Main"), tabs = new ComponentName("com.android.chrome", "Tabs");
        pm.addActivityIfNotPresent(page);
        IntentFilter web = new IntentFilter(Intent.ACTION_VIEW);
        web.addCategory(Intent.CATEGORY_BROWSABLE);
        web.addCategory(Intent.CATEGORY_DEFAULT);
        web.addDataScheme("http");
        web.addDataScheme("https");
        pm.addIntentFilterForActivity(page, web);
        pm.addServiceIfNotPresent(tabs);
        IntentFilter service = new IntentFilter("android.support.customtabs.action.CustomTabsService");
        service.addCategory("androidx.browser.trusted.category.TrustedWebActivities");
        pm.addIntentFilterForService(tabs, service);
        // A Chrome that says yes to everything.
        String name = "android.support.customtabs.ICustomTabsService";
        Class<?> type = Class.forName(name);
        Binder chrome = new Binder();
        chrome.attachInterface((IInterface) Proxy.newProxyInstance(type.getClassLoader(), new Class<?>[] {type}, (self, m, args) ->
            m.getName().equals("asBinder") ? chrome : m.getReturnType() == boolean.class ? (Object) true : m.getReturnType() == int.class ? (Object) 0 : null), name);
        shadowOf((Application) context).setComponentNameAndServiceForBindService(tabs, chrome);
    }

    @Test public void opensWithChrome() throws Exception {
        addChrome();
        open();
        Intent page = shadowOf((Application) context).getNextStartedActivity();
        assertNotNull("no page was opened", page);
        String who = context.getPackageName().replace("app.waterjars.", "");
        assertEquals("/" + who + "/", page.getData().getPath());
        assertEquals("com.android.chrome", page.getPackage());
    }

    @Test public void opensWithoutChrome() throws Exception {
        open();
    }

    /** Chrome sends this when it cannot check the website, for example on a weak network. */
    @Test public void staysOpenWhenChromeCannotCheckTheSite() throws Exception {
        addChrome();
        Activity a = open();
        Method m = LauncherActivity.class.getDeclaredMethod("getCustomTabsCallback");
        m.setAccessible(true);
        Bundle why = new Bundle();
        why.putString("crash_reason", "test");
        ((CustomTabsCallback) m.invoke(a)).extraCallbackWithResult("quality_enforcement.crash", why);
        shadowOf(Looper.getMainLooper()).idle();
    }
}
