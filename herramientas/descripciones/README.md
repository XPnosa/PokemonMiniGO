# Descripciones y datos por forma (1.1.1)

Scripts que generan `app/src/main/assets/www/json/descripciones.json` (textos de la Pokédex de wikidex) y
`json/formas.json` (tipo, altura, peso y CP de las formas que cambian respecto a su especie).

Se ejecutan **desde `datos/`** (no va al repo: tablas descargadas e intermedios). `WWW` es
`../../../app/src/main/assets/www` (con `comun/` sincronizado).

1. `python ../tablas.py WWW/comun/json/pokedex.json` — guarda en `tablas/<id>_f<n>.html` la tabla de juegos
   principales de "Descripción Pokédex" de cada página de wikidex (1025 especies + formas regionales y Basculin
   raya blanca). Retoma: no vuelve a bajar lo que ya existe. ~40 min a 1 página/s.
2. `python ../fichas.py WWW/comun/json/pokedex.json <ids>` — tipos, altura y peso de la ficha de las páginas de
   formas y de las especies indicadas (con formas no regionales) → `fichas.json`.
3. `python ../parsear.py` — `tablas/` → `parseado.json`: traducción es-ES (fuera `es-419`), un texto por etiqueta
   de forma (negritas / `<li>`), sin fórmulas "No hay entrada" / "no aparece en".
4. `python ../datos_formas.py WWW/comun/json/pokedex.json > datos_formas.txt` — `fichas.json` + datos a mano
   (formas no regionales, Tauros, CP de pokemondb) → `datos_formas.json` (solo lo que cambia) y una tabla legible.
5. `python ../generar.py WWW` — escribe los dos JSON de la app. Etiqueta → forma en el diccionario `E`
   (Mega, Gigamax y formas de combate descartadas; formas sin sprite: solo la normal).

`lamina.py` / `lamina2.py`: láminas PNG con los sprites de cada forma, para comprobar a ojo qué es cada `_fN`.
`pokemondb_all.html`: pokemondb.net/pokedex/all (columna Total = CP base, una fila por forma).

La tabla de evoluciones por forma no sale de aquí: está a mano en `js/formas.js` (`EVOL_FORMAS`).
