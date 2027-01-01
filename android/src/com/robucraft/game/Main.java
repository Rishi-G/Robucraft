package com.robucraft.game;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.view.View;
import android.view.WindowManager;
import android.webkit.*;
import android.widget.Toast;
import java.io.*;
import java.util.HashMap;
import java.util.Map;

/** Shows the game, which ships whole inside the app, in a full-screen web view. */
public class Main extends Activity {
  // The bundled files answer at the game's own web address, so saves, rooms and shared links work as they do online.
  static final String HOST = "rishi-g.github.io", ROOT = "/Robucraft/", HOME = "https://" + HOST + ROOT;
  WebView web; long lastBack;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) try { WindowManager.LayoutParams p = getWindow().getAttributes(); p.getClass().getField("layoutInDisplayCutoutMode").setInt(p, 1); getWindow().setAttributes(p); } catch (Exception e) { /* older or unusual device: keep the default */ }
    try { web = new WebView(this); } catch (RuntimeException e) { Toast.makeText(this, "Please install or update Android System WebView, then open Robucraft again.", Toast.LENGTH_LONG).show(); finish(); return; }
    web.setBackgroundColor(0xff2f8df5); setContentView(web);
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setDatabaseEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setTextZoom(100); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER); web.setHapticFeedbackEnabled(false); web.addJavascriptInterface(new Bridge(), "RCApp"); web.setWebChromeClient(new WebChromeClient()); web.setWebViewClient(new Files());
    immersive(); if (b != null) web.restoreState(b); if (web.getUrl() == null) web.loadUrl(address(getIntent()));
  }
  // robucraft://room/ABCD-EFGH-JKMN and https://…/Robucraft/#room=… both open the room; https links can also carry a shared world
  static String room(Uri u) { if (u == null) return null; String c = "robucraft".equals(u.getScheme()) ? u.getLastPathSegment() : ours(u) && u.getFragment() != null && u.getFragment().startsWith("room=") ? u.getFragment().substring(5) : null; if (c == null) return null; c = c.toUpperCase(java.util.Locale.ROOT); return c.matches("[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}") ? c : null; }
  String address(Intent i) { Uri u = i == null ? null : i.getData(); String c = room(u); if (c != null) return HOME + "#room=" + c; return ours(u) && u.getFragment() != null ? HOME + "#" + u.getEncodedFragment() : HOME; }
  static boolean ours(Uri u) { return u != null && "https".equals(u.getScheme()) && HOST.equals(u.getHost()) && u.getPath() != null && (u.getPath() + "/").startsWith(ROOT); }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); String c = room(i.getData()), a = address(i); if (c != null) { web.evaluateJavascript("location.hash='room=" + c + "'", null); return; } if (a.contains("#")) web.loadUrl(a); }
  void immersive() { getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY); }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) immersive(); }
  @Override protected void onPause() { super.onPause(); if (web != null) { web.onPause(); web.pauseTimers(); } }
  @Override protected void onResume() { super.onResume(); if (web != null) { web.resumeTimers(); web.onResume(); immersive(); } }
  @Override protected void onDestroy() { if (web != null) { web.resumeTimers(); web.destroy(); } super.onDestroy(); }
  @Override public void onBackPressed() {
    web.evaluateJavascript("window.RCback?RCback():false", new ValueCallback<String>() { public void onReceiveValue(String r) {
      if ("true".equals(r)) return; long t = System.currentTimeMillis(); if (t - lastBack < 2500) finish(); else { lastBack = t; Toast.makeText(Main.this, "Press back again to leave", Toast.LENGTH_SHORT).show(); } } });
  }

  class Files extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q) {
      Uri u = q.getUrl(); if (!ours(u) || u.getPath().startsWith(ROOT + "apk/")) return null; String p = u.getPath(), f = p.length() <= ROOT.length() ? "index.html" : p.substring(ROOT.length()); Map<String, String> h = new HashMap<String, String>(); h.put("Cache-Control", "no-cache");
      try { InputStream in = getAssets().open("www/" + f); String m = mime(f); return new WebResourceResponse(m, m.startsWith("text/") || m.contains("svg") ? "utf-8" : null, 200, "OK", h, in); }
      catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, new ByteArrayInputStream(new byte[0])); }
    }
    @Override @SuppressWarnings("deprecation") public boolean shouldOverrideUrlLoading(WebView v, String url) {
      Uri u = Uri.parse(url); if (ours(u) && !u.getPath().startsWith(ROOT + "apk/")) return false; try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (RuntimeException e) { Toast.makeText(Main.this, "No app can open this link", Toast.LENGTH_SHORT).show(); } return true;
    }
  }
  static String mime(String f) { String e = f.substring(f.lastIndexOf('.') + 1); if (e.equals("html")) return "text/html"; if (e.equals("js")) return "text/javascript"; if (e.equals("css")) return "text/css"; if (e.equals("jpg")) return "image/jpeg"; if (e.equals("png")) return "image/png"; if (e.equals("svg")) return "image/svg+xml"; if (e.equals("woff2")) return "font/woff2"; if (e.equals("txt")) return "text/plain"; return "application/octet-stream"; }

  /** What the page may ask of the phone: the share sheet, for a link or for a photo taken in the game. */
  class Bridge {
    @JavascriptInterface public void share(String text) { Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text); send(i); }
    @JavascriptInterface public int version() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode; } catch (Exception e) { return 0; } }
    @JavascriptInterface public void copy(final String text) { runOnUiThread(new Runnable() { public void run() { ((android.content.ClipboardManager) getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(android.content.ClipData.newPlainText("Robucraft", text)); } }); }
    @JavascriptInterface public void photo(String b64) {
      try { File d = new File(getCacheDir(), "photos"); d.mkdirs(); File f = new File(d, "robucraft.jpg"); OutputStream o = new FileOutputStream(f); try { o.write(Base64.decode(b64, Base64.DEFAULT)); } finally { o.close(); }
        Uri u = Uri.parse("content://com.robucraft.game.photos/" + System.currentTimeMillis() + ".jpg"); Intent i = new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(android.content.ClipData.newRawUri("Robucraft", u)); send(i); } catch (IOException e) { /* the game keeps the photo, so nothing is lost */ }
    }
    void send(final Intent i) { runOnUiThread(new Runnable() { public void run() { startActivity(Intent.createChooser(i, "Share").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)); } }); }
  }
}
