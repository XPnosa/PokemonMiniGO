# Pokémon Mini Go

Un mini-juego al estilo Pokémon GO para móviles Android. Es una app nativa (sin Cordova): una `MainActivity` con un `WebView` que carga el juego en HTML/CSS/JS desde los assets del APK. No
tiene backend ni bundler ni framework. Toda la partida se guarda en el `localStorage` del WebView.

Está pensada para un móvil en vertical (maqueta de 360×750 px CSS) y se maneja solo con
toques y deslizamientos, más el botón Atrás del sistema.

## Características

- **Pokédex Nacional completa (n.º 001-1025)**, de Kanto a Paldea, con formas alternativas (regionales, Mega,
  Gigamax…), descripciones y gritos por forma, y un registro aparte para las formas regionales.
- **Ruta**: paseo con encuentros salvajes y captura con Poké Ball, Súper Ball y Ultra Ball.
- **Elección de inicial**: los 27 iniciales oficiales (Gen 1-9).
- **Caja** (hasta 1150 Pokémon), **Compañero**, **Bolsa**, **Tienda**, **Caramelos** y **Evolución**, con el
  progreso guardado.

## Requisitos para compilar

- JDK 17 o superior (`JAVA_HOME`).
- Android SDK con la plataforma 36 (`ANDROID_HOME` o `local.properties` con `sdk.dir`).
- Gradle 8.x en el `PATH`. El proyecto no incluye `gradlew`.

La app necesita Android 11 (API 30) o superior.

## Compilar

APK de depuración:

```bash
gradle assembleDebug
```

Queda en `app/build/outputs/apk/debug/app-debug.apk`. Se instala con el id `espinosa.minigo.plus.debug`, así que
convive con la release sin borrar su partida.

APK release firmada:

```bash
gradle assembleRelease
```

Para firmarla, copia `firma.properties.ejemplo` a `firma.properties` (no se sube al repo) y rellena la ruta de la
clave `.jks` y sus contraseñas. Sin ese fichero, la release se genera sin firmar. Queda en
`app/build/outputs/apk/release/`.

La APK publicada de cada versión está en `dist/` (`PMRO-<versión>.apk`).

## Estructura

- `app/src/main/assets/www/`: el juego (HTML, CSS, JS, sprites, gritos y JSON). Es lo único que hay que editar
  para cambiar la app.
  - `comun/`: recursos compartidos con la versión Cordova anterior del juego (iconos, `pokedex.json`, `cp.json`, `evol.json`, fuente
    ♂/♀). Está copiada aquí para que el repo funcione por sí solo.
  - `js/dev/`: herramientas para partidas de prueba; no se incluyen en la release.
- `app/src/main/java/espinosa/minigo/plus/MainActivity.java`: el contenedor `WebView`.
- `herramientas/descripciones/`: scripts que generan `json/descripciones.json` (textos de la Pokédex)
  y `json/formas.json` (tipo, altura, peso y CP de cada forma).

## Autor

Juan Antonio Espinosa Prieto ([@XPnosa](https://github.com/XPnosa))
