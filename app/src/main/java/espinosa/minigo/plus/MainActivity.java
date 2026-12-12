package espinosa.minigo.plus;

import android.app.Activity;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.net.Uri;
import android.os.Bundle;
import android.view.InputDevice;
import android.view.KeyEvent;
import android.view.MotionEvent;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.io.IOException;
import java.io.InputStream;

/**
 * Contenedor de PokemonMiniRO (versión para móviles de PokemonMiniRG), optimizado para móviles en vertical.
 *
 * - Sirve assets/www/ bajo https://appassets.androidplatform.net/ (origen https estable, para que
 *   localStorage funcione igual que en un navegador).
 * - Reenvía los botones físicos al JS: Mando.boton(nombre, pulsado, origen).
 *   La cruceta de la RG llega como eje (HAT_X / HAT_Y), no como tecla: se convierte aquí.
 * - Puente JS "AndroidMando": salir(), mostrarTeclado(), ocultarTeclado().
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String INICIO = "https://" + HOST + "/www/index.html";

    private WebView web;
    private int hatX = 0;
    private int hatY = 0;
    private boolean tecladoVisible = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        web = new Web(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        // La maqueta no depende del tamaño de letra del sistema (en algunos móviles viene al 0,8)
        s.setTextZoom(100);
        // Nada bajo la gota de la cámara: con las barras ocultas, esa franja queda en negro
        getWindow().getAttributes().layoutInDisplayCutoutMode =
                WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_NEVER;
        web.setWebViewClient(new Assets());
        web.addJavascriptInterface(new Puente(), "AndroidMando");
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        setContentView(web);
        web.requestFocus();

        // Avisa al JS cuando el teclado del sistema se muestra u oculta (Mando.imeVisible).
        // Es la única forma fiable de saber que se ha cerrado con B/HOME: el tamaño de la ventana
        // pasa por valores intermedios durante la animación y daba cierres falsos.
        getWindow().getDecorView().setOnApplyWindowInsetsListener((v, insets) -> {
            boolean visible = insets.isVisible(WindowInsets.Type.ime());
            if (visible != tecladoVisible) {
                tecladoVisible = visible;
                js("window.Mando&&Mando.imeVisible(" + visible + ")");
            }
            return v.onApplyWindowInsets(insets);
        });

        if (savedInstanceState != null) web.restoreState(savedInstanceState);
        else web.loadUrl(INICIO + parametroPrueba());
    }

    /**
     * Solo en la versión de depuración: "adb shell am start ... --es prueba avanzada" abre la app
     * con una partida de prueba (js/dev/partida.js). En una versión normal se ignora.
     */
    private String parametroPrueba() {
        boolean depuracion = (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0;
        String prueba = getIntent().getStringExtra("prueba");
        if (!depuracion || prueba == null || !prueba.matches("[a-z]+")) return "";
        // Opcional: --es ajustes "dinero=1000,pokeball=5" (valores sueltos sobre la partida de prueba)
        String ajustes = getIntent().getStringExtra("ajustes");
        if (ajustes != null && ajustes.matches("[A-Za-z0-9=,.]+")) return "?prueba=" + prueba + "&ajustes=" + ajustes;
        return "?prueba=" + prueba;
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) inmersivo();
    }

    private void inmersivo() {
        WindowInsetsController c = getWindow().getInsetsController();
        if (c == null) return;
        c.hide(WindowInsets.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }

    @Override
    protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        web.saveState(outState);
    }

    @Override
    protected void onPause() {
        super.onPause();
        js("window.Mando&&Mando.ciclo('pausa')");
    }

    @Override
    protected void onResume() {
        super.onResume();
        js("window.Mando&&Mando.ciclo('reanudar')");
    }

    // ---- Botones ----

    private static String nombre(int keyCode) {
        switch (keyCode) {
            case KeyEvent.KEYCODE_BUTTON_A:      return "A";
            case KeyEvent.KEYCODE_BUTTON_B:      return "B";
            case KeyEvent.KEYCODE_BUTTON_X:      return "X";
            case KeyEvent.KEYCODE_BUTTON_Y:      return "Y";
            case KeyEvent.KEYCODE_BUTTON_L1:     return "L1";
            case KeyEvent.KEYCODE_BUTTON_R1:     return "R1";
            case KeyEvent.KEYCODE_BUTTON_L2:     return "L2";
            case KeyEvent.KEYCODE_BUTTON_R2:     return "R2";
            case KeyEvent.KEYCODE_BUTTON_SELECT: return "select";
            case KeyEvent.KEYCODE_BUTTON_START:  return "start";
            case KeyEvent.KEYCODE_BACK:          return "atras";
            // Por si otro modo del mando manda la cruceta como teclas
            case KeyEvent.KEYCODE_DPAD_UP:       return "arriba";
            case KeyEvent.KEYCODE_DPAD_DOWN:     return "abajo";
            case KeyEvent.KEYCODE_DPAD_LEFT:     return "izquierda";
            case KeyEvent.KEYCODE_DPAD_RIGHT:    return "derecha";
            default: return null;
        }
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent e) {
        String n = nombre(e.getKeyCode());
        if (n == null) return super.dispatchKeyEvent(e);
        if (e.getAction() == KeyEvent.ACTION_DOWN) {
            // La autorrepetición la hace el JS: se ignora la del sistema.
            if (e.getRepeatCount() == 0) boton(n, true, "key:" + e.getKeyCode());
        } else if (e.getAction() == KeyEvent.ACTION_UP) {
            boton(n, false, "key:" + e.getKeyCode());
        }
        return true; // consumido: así B no se convierte en BACK (fallback de Generic.kcm)
    }

    @Override
    public boolean dispatchGenericMotionEvent(MotionEvent e) {
        if ((e.getSource() & InputDevice.SOURCE_JOYSTICK) == InputDevice.SOURCE_JOYSTICK
                && e.getAction() == MotionEvent.ACTION_MOVE) {
            int x = Math.round(e.getAxisValue(MotionEvent.AXIS_HAT_X));
            int y = Math.round(e.getAxisValue(MotionEvent.AXIS_HAT_Y));
            if (x != hatX) {
                if (hatX < 0) boton("izquierda", false, "hat");
                if (hatX > 0) boton("derecha", false, "hat");
                if (x < 0) boton("izquierda", true, "hat");
                if (x > 0) boton("derecha", true, "hat");
                hatX = x;
            }
            if (y != hatY) {
                if (hatY < 0) boton("arriba", false, "hat");
                if (hatY > 0) boton("abajo", false, "hat");
                if (y < 0) boton("arriba", true, "hat");
                if (y > 0) boton("abajo", true, "hat");
                hatY = y;
            }
            return true; // consumido: sin teclas DPAD sintéticas del sistema
        }
        return super.dispatchGenericMotionEvent(e);
    }

    private void boton(String nombre, boolean pulsado, String origen) {
        js("window.Mando&&Mando.boton('" + nombre + "'," + pulsado + ",'" + origen + "')");
    }

    private void js(String codigo) {
        if (web != null) web.evaluateJavascript(codigo, null);
    }

    // ---- WebView: A con el teclado del sistema abierto ----

    /**
     * Con el teclado del sistema abierto, los botones los recibe el teclado antes que la app.
     * dispatchKeyEventPreIme llega antes que el teclado: ahí se intercepta A (= buscar, como la
     * lupa). B no se toca: lo recibe el teclado, que se cierra (el JS lo detecta y cancela).
     */
    private class Web extends WebView {
        Web(Context c) { super(c); }

        @Override
        public boolean dispatchKeyEventPreIme(KeyEvent e) {
            if (e.getKeyCode() == KeyEvent.KEYCODE_BUTTON_A && tecladoVisible()) {
                if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) boton("A", true, "preime");
                else if (e.getAction() == KeyEvent.ACTION_UP) boton("A", false, "preime");
                return true;
            }
            return super.dispatchKeyEventPreIme(e);
        }

        private boolean tecladoVisible() {
            WindowInsets i = getRootWindowInsets();
            return i != null && i.isVisible(WindowInsets.Type.ime());
        }
    }

    // ---- assets/ servidos por https ----

    private class Assets extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            Uri u = req.getUrl();
            if (!HOST.equals(u.getHost())) return null;
            String ruta = u.getPath();
            if (ruta == null || ruta.length() < 2) return null;
            try {
                InputStream in = getAssets().open(ruta.substring(1));
                String t = tipo(ruta);
                boolean texto = t.startsWith("text/") || t.endsWith("javascript") || t.endsWith("json");
                return new WebResourceResponse(t, texto ? "utf-8" : null, in);
            } catch (IOException ex) {
                WebResourceResponse r = new WebResourceResponse("text/plain", "utf-8", null);
                r.setStatusCodeAndReasonPhrase(404, "Not Found");
                return r;
            }
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
            return !HOST.equals(req.getUrl().getHost());
        }
    }

    private static String tipo(String ruta) {
        String r = ruta.toLowerCase();
        if (r.endsWith(".html")) return "text/html";
        if (r.endsWith(".js"))   return "application/javascript";
        if (r.endsWith(".css"))  return "text/css";
        if (r.endsWith(".json")) return "application/json";
        if (r.endsWith(".png"))  return "image/png";
        if (r.endsWith(".gif"))  return "image/gif";
        if (r.endsWith(".jpg") || r.endsWith(".jpeg")) return "image/jpeg";
        if (r.endsWith(".svg"))  return "image/svg+xml";
        if (r.endsWith(".woff2")) return "font/woff2";
        if (r.endsWith(".woff")) return "font/woff";
        if (r.endsWith(".ttf"))  return "font/ttf";
        // Sin estos se servían como octet-stream: el primer grito a veces no sonaba (2026-11-26)
        if (r.endsWith(".ogg"))  return "audio/ogg";
        if (r.endsWith(".webp")) return "image/webp";
        return "application/octet-stream";
    }

    // ---- Puente JS ----

    private class Puente {
        @JavascriptInterface
        public void salir() {
            runOnUiThread(MainActivity.this::finishAndRemoveTask);
        }

        @JavascriptInterface
        public void mostrarTeclado() {
            runOnUiThread(() -> {
                // Solo si no lo tiene ya: pedir el foco cuando ya se tiene hace que el navegador lo
                // "devuelva" al último elemento enfocado (p. ej. la lista de la Pokédex) y se lo
                // quite al campo de búsqueda.
                if (!web.hasFocus()) web.requestFocus();
                InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                imm.showSoftInput(web, InputMethodManager.SHOW_IMPLICIT);
            });
        }

        @JavascriptInterface
        public void ocultarTeclado() {
            runOnUiThread(() -> {
                InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
                imm.hideSoftInputFromWindow(web.getWindowToken(), 0);
            });
        }
    }
}
