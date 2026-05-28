# Kenny's Library

Biblioteca personal de animes rankeados sin piedad.

## Cómo abrir

**Doble clic en `index.html`** — funciona sin instalar nada. Los datos se cargan desde un array inline en `script.js`.

> Si abres el archivo con un servidor local (ver abajo), los datos se leen directamente desde `data/animes.json` via fetch.

### Servidor local (opcional, recomendado para la API)

```bash
# Python
python -m http.server 8080
# luego abre http://localhost:8080

# O usa la extensión "Live Server" de VS Code
```

> **Nota:** la API de Jikan (pósters automáticos) requiere conexión a internet. Funciona tanto con doble clic como con servidor local.

---

## Para el dueño (modo admin)

El modo edición está oculto al público. Solo tú puedes activarlo.

### Cómo activarlo

**Método A — URL secreta** (recomendado para empezar una sesión):
```
https://tu-dominio.com/?admin=kenny
```
La URL se limpia automáticamente tras la carga — no queda visible en la barra del navegador.

**Método B — Atajo de teclado** (desde cualquier página):
- Windows/Linux: `Ctrl + Shift + K`
- Mac: `Cmd + Shift + K`

Ambos muestran el botón **✏️ Editar** y el badge **🔓 ADMIN** en la esquina izquierda. Hacer click en el badge desactiva el modo admin.

La sesión admin se guarda en `sessionStorage` — persiste mientras la pestaña esté abierta, y se borra al cerrarla.

### Flujo para publicar cambios

1. Activa el modo admin → pulsa **✏️ Editar**
2. Añade o edita animes en el grid
3. Pulsa **✅ Guardar cambios**
4. Pulsa **📥 Exportar JSON** → descarga `animes.json`
5. Reemplaza `data/animes.json` en el proyecto con el archivo descargado
6. Actualiza también `ANIME_DATA_FALLBACK` en `script.js` con los mismos datos
7. Commit + push al repo → el cambio es público

### Aviso de seguridad

> Este sistema **no es seguridad real** — solo oculta los controles de edición de la interfaz.
>
> No hay nada que proteger: los datos son el JSON público del repo, y cualquier "edición" que haga un visitante en su propio navegador solo afecta a su `localStorage` local, sin tocar tu JSON ni el servidor. El atajo y la URL son simplemente conveniencia, no autenticación.

---

## Añadir un anime

### Opción A — Modo Edición (recomendado)
1. Activa el modo admin (URL o atajo)
2. Pulsa **✏️ Editar** en la esquina superior derecha
3. Pulsa **➕ Añadir anime** en la barra inferior
4. Busca el anime en el modal — se autocompleta título, año, géneros, nota MAL y póster
5. Rellena tu nota personal y veredicto
6. Pulsa **✅ Guardar cambios** y luego **📥 Exportar JSON** para guardar el archivo

### Opción B — Editar el JSON a mano

1. Edita `data/animes.json`:

```json
{
  "title": "Nombre del anime",
  "year": 2024,
  "malId": 12345,
  "poster": "assets/nombre.jpg",
  "myRating": 8.5,
  "imdbRating": 7.9,
  "genres": ["Action", "Fantasy"],
  "verdict": "Tu veredicto en una línea.",
  "tier": "Recomendado"
}
```

2. Edita también `ANIME_DATA_FALLBACK` en `script.js` (mismo objeto) para que funcione sin servidor.

### Encontrar el malId de un anime

Ve a **myanimelist.net** y busca el anime. El ID está en la URL:
```
myanimelist.net/anime/40748/Jujutsu_Kaisen  →  malId: 40748
myanimelist.net/anime/5114/Fullmetal_...    →  malId: 5114
```

Con `malId` correcto, el póster se descarga automáticamente desde MyAnimeList la primera vez que se carga la página.

---

## Pósters automáticos (Jikan API)

Los pósters se obtienen de la API gratuita de Jikan (MyAnimeList no oficial):

- **Primera carga:** hace `fetch` a `jikan.moe/v4/anime/<malId>` en lotes de 3 con 1 segundo de espera entre lotes (respeta el rate limit de 3 req/s)
- **Cargas posteriores:** usa la caché en `localStorage` — sin peticiones extra
- **Si no hay `malId` o la API falla:** muestra un placeholder, sin romper nada

### Limpiar la caché de pósters

Si un póster está mal cacheado, abre la consola del navegador y ejecuta:

```js
// Limpiar solo los pósters
Object.keys(localStorage)
  .filter(k => k.startsWith('poster_'))
  .forEach(k => localStorage.removeItem(k));

// O limpiar todo (datos + pósters)
localStorage.clear();
```

Después recarga la página — los pósters se vuelven a descargar.

---

### Valores válidos para `tier`

| Valor | Color |
|---|---|
| `"Top Tier"` | Morado (lo mejor) |
| `"Recomendado"` | Verde |
| `"Mid"` | Amarillo |
| `"Meh"` | Rojo |

> Los animes con `myRating >= 9` reciben automáticamente el badge **★ S-TIER**.

---

## Añadir un póster manual

1. Copia la imagen a `assets/` (ej: `assets/jjk.jpg`)
2. Actualiza `"poster"` en el JSON — se usa si no hay caché de Jikan:
   ```json
   "poster": "assets/jjk.jpg"
   ```

**Tamaño recomendado:** 300×450 px (proporción 2:3).

---

## Estructura

```
kennys-library/
├── index.html        ← estructura HTML + modal Jikan
├── styles.css        ← diseño completo (tokens en :root)
├── script.js         ← lógica, API Jikan, caché, modo edición
├── data/
│   └── animes.json   ← fuente de datos principal (con malId)
└── assets/           ← carpeta para pósters manuales
```
