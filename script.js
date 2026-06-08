// ============================================================
//  Kenny's Library — script.js
// ============================================================

// KEEP IN SYNC WITH data/animes.json
const ANIME_DATA_FALLBACK = [
  {
    title: "Jujutsu Kaisen", year: 2020, malId: 40748,
    poster: "https://via.placeholder.com/300x450/1a0a2e/B026FF?text=JJK",
    episodes: 24, seasons: 2,
    myRating: 9.5, imdbRating: 8.6,
    genres: ["Action", "Supernatural", "Shounen"],
    verdict: "Animación brutal, fights peak. Imprescindible.", tier: "Top Tier"
  },
  {
    title: "Attack on Titan", year: 2013, malId: 16498,
    poster: "https://via.placeholder.com/300x450/0a1a0a/B026FF?text=AoT",
    episodes: 87, seasons: 4,
    myRating: 9.8, imdbRating: 9.0,
    genres: ["Action", "Drama", "Dark Fantasy"],
    verdict: "La mejor historia del medio. Cada arco supera al anterior.", tier: "Top Tier"
  },
  {
    title: "Death Note", year: 2006, malId: 1535,
    poster: "https://via.placeholder.com/300x450/0a0a1a/B026FF?text=Death+Note",
    episodes: 37, seasons: 1,
    myRating: 9.2, imdbRating: 9.0,
    genres: ["Thriller", "Psychological", "Mystery"],
    verdict: "El duelo mental entre Light y L es insuperable. Clásico eterno.", tier: "Top Tier"
  },
  {
    title: "Frieren: Beyond Journey's End", year: 2023, malId: 52991,
    poster: "https://via.placeholder.com/300x450/0a1a1a/B026FF?text=Frieren",
    episodes: 28, seasons: 1,
    myRating: 9.7, imdbRating: 8.7,
    genres: ["Fantasy", "Adventure", "Slice of Life"],
    verdict: "Poesía animada. Te hace sentir el peso del tiempo como ninguna otra.", tier: "Top Tier"
  },
  {
    title: "Demon Slayer", year: 2019, malId: 38000,
    poster: "https://via.placeholder.com/300x450/1a0a0a/B026FF?text=Demon+Slayer",
    episodes: 44, seasons: 4,
    myRating: 8.5, imdbRating: 8.7,
    genres: ["Action", "Supernatural", "Shounen"],
    verdict: "La animación de ufotable es otro nivel. La historia es más simple, pero visualmente impecable.", tier: "Recomendado"
  },
  {
    title: "Fullmetal Alchemist: Brotherhood", year: 2009, malId: 5114,
    poster: "https://via.placeholder.com/300x450/1a1a0a/B026FF?text=FMAB",
    episodes: 64, seasons: 1,
    myRating: 10.0, imdbRating: 9.1,
    genres: ["Action", "Adventure", "Drama"],
    verdict: "Perfecto. No hay otro adjetivo. La obra maestra absoluta del anime.", tier: "Top Tier"
  },
  {
    title: "Hunter x Hunter", year: 2011, malId: 11061,
    poster: "https://via.placeholder.com/300x450/0a1a0e/B026FF?text=HxH",
    episodes: 148, seasons: 1,
    myRating: 9.3, imdbRating: 9.0,
    genres: ["Action", "Adventure", "Shounen"],
    verdict: "El arco de Chimera Ant es la cumbre narrativa del shounen. Punto.", tier: "Top Tier"
  },
  {
    title: "One Punch Man", year: 2015, malId: 30276,
    poster: "https://via.placeholder.com/300x450/1a0a1a/B026FF?text=OPM",
    episodes: 24, seasons: 2,
    myRating: 8.8, imdbRating: 8.8,
    genres: ["Action", "Comedy", "Superhero"],
    verdict: "La temporada 1 es comedia + acción perfecta. Saitama es un concepto.", tier: "Recomendado"
  }
];

const LS_KEY         = 'kennys-library-data';
const LS_POSTER_PFX  = 'poster_';
const SS_ADMIN_KEY   = 'admin-mode';
const ADMIN_PARAM    = 'kenny';        // ?admin=kenny
const ADMIN_SHORTCUT = 'k';           // Ctrl/Cmd + Shift + K
const TIERS          = ['Top Tier', 'Recomendado', 'Mid', 'Meh'];
const JIKAN_BASE     = 'https://api.jikan.moe/v4';
const POSTER_CHUNK   = 3;
const POSTER_DELAY   = 1100;

// ── Sort functions ──────────────────────────────────────────
const SORT_FNS = {
  'myRating-desc': (a, b) => b.myRating - a.myRating,
  'myRating-asc':  (a, b) => a.myRating - b.myRating,
  'imdb-desc':     (a, b) => b.imdbRating - a.imdbRating,
  'imdb-asc':      (a, b) => a.imdbRating - b.imdbRating,
  'year-desc':     (a, b) => b.year - a.year,
  'year-asc':      (a, b) => a.year - b.year,
  'alpha':         (a, b) => a.title.localeCompare(b.title),
};

// ── App State ───────────────────────────────────────────────
let allAnimes  = [];
let jsonSource = [];

const state = {
  search:    '',
  sortBy:    'myRating-desc',
  tier:      'All',
  editMode:  false,
  adminMode: false,
};

// ── Admin mode ───────────────────────────────────────────────
function isAdminMode() { return state.adminMode; }

function enableAdmin() {
  state.adminMode = true;
  sessionStorage.setItem(SS_ADMIN_KEY, '1');
  document.getElementById('edit-toggle').hidden  = false;
  document.getElementById('admin-badge').hidden  = false;
}

function disableAdmin() {
  // Exit card edit mode first if active
  if (state.editMode) toggleEditMode();
  state.adminMode = false;
  sessionStorage.removeItem(SS_ADMIN_KEY);
  document.getElementById('edit-toggle').hidden   = true;
  document.getElementById('admin-badge').hidden   = true;
  document.getElementById('edit-toolbar').hidden  = true;
  updateUnsavedIndicator();
}

function toggleAdmin() {
  isAdminMode() ? disableAdmin() : enableAdmin();
}

// ── Utility ─────────────────────────────────────────────────
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function clampRating(val) {
  const n = parseFloat(val);
  if (isNaN(n)) return 0;
  return Math.min(10, Math.max(0, Math.round(n * 10) / 10));
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

// Build the "24 eps · 2 temporadas" string for a card
function buildMetaText(anime) {
  const parts = [];
  if (anime.episodes) parts.push(`${anime.episodes} eps`);
  if (anime.seasons)  parts.push(`${anime.seasons} temp.`);
  return parts.join(' · ');
}

// ── Data Loading ────────────────────────────────────────────
async function loadAnimes() {
  try {
    const res = await fetch('./data/animes.json');
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    console.warn('[Kenny\'s Library] fetch() failed — using inline fallback (normal on file:// protocol).');
    return ANIME_DATA_FALLBACK;
  }
}

// ── localStorage ────────────────────────────────────────────
function saveToStorage() {
  localStorage.setItem(LS_KEY, JSON.stringify(allAnimes));
  updateUnsavedIndicator();
}

function loadFromStorage() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function updateUnsavedIndicator() {
  const indicator = document.getElementById('unsaved-indicator');
  const sep       = document.querySelector('.stats-sep--edit');
  const differs   = state.adminMode && JSON.stringify(allAnimes) !== JSON.stringify(jsonSource);
  indicator.hidden = !differs;
  if (sep) sep.style.display = differs ? '' : 'none';
}

// ── Poster cache ─────────────────────────────────────────────
function getCachedPoster(malId) {
  return localStorage.getItem(LS_POSTER_PFX + malId) || null;
}

function setCachedPoster(malId, url) {
  try { localStorage.setItem(LS_POSTER_PFX + malId, url); } catch { /* quota */ }
}

// Fetch one anime from Jikan, return { posterUrl, episodes } or null fields
async function fetchJikanData(malId) {
  try {
    const res = await fetch(`${JIKAN_BASE}/anime/${malId}`);
    if (!res.ok) throw new Error(`Jikan ${res.status}`);
    const json = await res.json();
    return {
      posterUrl: json.data?.images?.jpg?.large_image_url || null,
      episodes:  json.data?.episodes  || null,
    };
  } catch (err) {
    console.warn(`[Jikan] fetch failed for malId ${malId}:`, err.message);
    return { posterUrl: null, episodes: null };
  }
}

// After grid is rendered, load missing posters (and episodes) in batches
async function loadPostersAsync(animes) {
  const missing = animes.filter(a => a.malId && !getCachedPoster(a.malId));
  if (missing.length === 0) return;

  for (let i = 0; i < missing.length; i += POSTER_CHUNK) {
    const chunk = missing.slice(i, i + POSTER_CHUNK);

    await Promise.all(chunk.map(async anime => {
      const { posterUrl, episodes } = await fetchJikanData(anime.malId);

      if (posterUrl) {
        setCachedPoster(anime.malId, posterUrl);
        const img = document.querySelector(`.anime-card[data-malid="${anime.malId}"] img`);
        if (img) {
          img.classList.remove('poster--shimmer');
          img.src = posterUrl;
        }
      }

      // Backfill episodes if the entry doesn't have it yet (and Jikan gave us one)
      if (episodes && !anime.episodes) {
        anime.episodes = episodes;
        saveToStorage();
        // Update the episodes line in the live DOM without a full re-render
        const card = document.querySelector(`.anime-card[data-malid="${anime.malId}"]`);
        const epEl = card?.querySelector('.card-meta');
        if (epEl) epEl.textContent = buildMetaText(anime);
      }
    }));

    if (i + POSTER_CHUNK < missing.length) await sleep(POSTER_DELAY);
  }
}

// Resolve the poster src to show for a card (cached > placeholder)
function resolvePosterSrc(anime) {
  if (anime.malId) {
    const cached = getCachedPoster(anime.malId);
    if (cached) return cached;
  }
  return `https://via.placeholder.com/300x450/12121A/B026FF?text=${encodeURIComponent(anime.title)}`;
}

// ── Stats ────────────────────────────────────────────────────
function renderStats(animes) {
  const count = animes.length;
  const avg   = count
    ? (animes.reduce((sum, a) => sum + a.myRating, 0) / count).toFixed(1)
    : '—';
  document.getElementById('stat-count').textContent = `${count} anime${count !== 1 ? 's' : ''} vistos`;
  document.getElementById('stat-avg').textContent   = `Promedio ${avg}/10`;
}

// ── Card HTML: view mode ─────────────────────────────────────
function buildCardHTML(anime, index) {
  const isSTop    = anime.myRating >= 9;
  const delay     = index * 75;
  const tierClass = 'tier--' + anime.tier.toLowerCase().replace(/\s+/g, '-');
  const genreTags = anime.genres.map(g => `<span class="genre-tag">${escapeHtml(g)}</span>`).join('');

  const hasCachedPoster = anime.malId && getCachedPoster(anime.malId);
  const posterSrc       = resolvePosterSrc(anime);
  const shimmerClass    = (anime.malId && !hasCachedPoster) ? 'poster--shimmer' : '';
  const fallbackSrc     = `https://via.placeholder.com/300x450/12121A/B026FF?text=${encodeURIComponent(anime.title)}`;

  return `
    <article class="anime-card" data-index="${index}" data-malid="${anime.malId || ''}" style="--delay:${delay}ms" aria-label="${escapeHtml(anime.title)}">
      <div class="card-poster">
        ${isSTop ? '<span class="badge-stier">★ S-TIER</span>' : ''}
        <img
          class="${shimmerClass}"
          src="${escapeHtml(posterSrc)}"
          alt="Póster de ${escapeHtml(anime.title)}"
          loading="lazy"
          onerror="this.onerror=null;this.classList.remove('poster--shimmer');this.src='${fallbackSrc}'"
        >
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(anime.title)}</h3>
        <div class="card-year-row">
          <span class="card-year">${anime.year}</span>
          ${buildMetaText(anime) ? `<span class="card-meta">${buildMetaText(anime)}</span>` : ''}
        </div>
        <div class="card-ratings">
          <div>
            <div class="my-rating">${anime.myRating}</div>
            <div class="my-rating-label">Mi nota</div>
          </div>
          <div class="rating-divider"></div>
          <div>
            <div class="imdb-rating">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#F5C518" aria-hidden="true">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
              ${anime.imdbRating}
            </div>
            <div class="imdb-label">IMDb</div>
          </div>
        </div>
        <div class="card-genres">${genreTags}</div>
        <p class="card-verdict">${escapeHtml(anime.verdict)}</p>
        <span class="card-tier ${tierClass}">${escapeHtml(anime.tier)}</span>
      </div>
    </article>
  `;
}

// ── Card HTML: edit mode ─────────────────────────────────────
function buildEditCardHTML(anime, index) {
  const isSTop      = anime.myRating >= 9;
  const delay       = index * 60;
  const tierOptions = TIERS.map(t =>
    `<option value="${t}" ${t === anime.tier ? 'selected' : ''}>${t}</option>`
  ).join('');

  const hasCachedPoster = anime.malId && getCachedPoster(anime.malId);
  const posterSrc       = resolvePosterSrc(anime);
  const shimmerClass    = (anime.malId && !hasCachedPoster) ? 'poster--shimmer' : '';
  const fallbackSrc     = `https://via.placeholder.com/300x450/12121A/B026FF?text=${encodeURIComponent(anime.title)}`;

  return `
    <article class="anime-card card--visible" data-index="${index}" data-malid="${anime.malId || ''}" style="--delay:${delay}ms">
      <div class="card-poster">
        ${isSTop ? '<span class="badge-stier">★ S-TIER</span>' : ''}
        <button class="btn-delete-card" data-index="${index}" aria-label="Eliminar ${escapeHtml(anime.title)}" title="Eliminar">🗑️</button>
        <img
          class="${shimmerClass}"
          src="${escapeHtml(posterSrc)}"
          alt="Póster de ${escapeHtml(anime.title)}"
          loading="lazy"
          onerror="this.onerror=null;this.classList.remove('poster--shimmer');this.src='${fallbackSrc}'"
        >
      </div>
      <div class="card-body">
        <input class="edit-input edit-input--title" type="text" value="${escapeHtml(anime.title)}"
          placeholder="Título" data-field="title" data-index="${index}" aria-label="Título">
        <div class="edit-row">
          <input class="edit-input" type="number" value="${anime.year}" placeholder="Año"
            min="1900" max="2099" data-field="year" data-index="${index}" aria-label="Año" style="width:80px">
          <input class="edit-input" type="number" value="${anime.episodes || ''}" placeholder="Eps"
            min="1" data-field="episodes" data-index="${index}" aria-label="Episodios" style="width:70px">
          <input class="edit-input" type="number" value="${anime.seasons || ''}" placeholder="Temp."
            min="1" data-field="seasons" data-index="${index}" aria-label="Temporadas" style="width:72px">
        </div>
        <div class="card-ratings">
          <div>
            <input class="edit-input edit-input--rating" type="number" value="${anime.myRating}"
              min="0" max="10" step="0.1" data-field="myRating" data-index="${index}" aria-label="Mi nota">
            <div class="my-rating-label">Mi nota</div>
          </div>
          <div class="rating-divider"></div>
          <div>
            <div class="imdb-rating" style="gap:4px">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="#F5C518" aria-hidden="true">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
              <input class="edit-input edit-input--imdb" type="number" value="${anime.imdbRating}"
                min="0" max="10" step="0.1" data-field="imdbRating" data-index="${index}" aria-label="Nota IMDb">
            </div>
            <div class="imdb-label">IMDb</div>
          </div>
        </div>
        <div>
          <input class="edit-input" type="text" value="${escapeHtml(anime.genres.join(', '))}"
            placeholder="Géneros (separados por coma)" data-field="genres" data-index="${index}" aria-label="Géneros">
          <p class="genres-hint">Separar con comas: Action, Drama, ...</p>
        </div>
        <textarea class="edit-textarea" rows="2" placeholder="Veredicto de Kenny..."
          data-field="verdict" data-index="${index}" aria-label="Veredicto">${escapeHtml(anime.verdict)}</textarea>
        <select class="edit-select card-tier" data-field="tier" data-index="${index}" aria-label="Tier">${tierOptions}</select>
      </div>
    </article>
  `;
}

// ── Grid Render ──────────────────────────────────────────────
function renderGrid(animes) {
  const grid = document.getElementById('anime-grid');

  if (!state.editMode && animes.length === 0) {
    grid.innerHTML = `<div class="empty-state"><h3>Sin resultados</h3><p>Prueba con otro nombre o filtro.</p></div>`;
    return;
  }

  if (state.editMode) {
    grid.innerHTML = allAnimes.map(buildEditCardHTML).join('') + buildAddCardHTML();
    bindEditCardEvents();
  } else {
    grid.innerHTML = animes.map(buildCardHTML).join('');
    requestAnimationFrame(() => {
      grid.querySelectorAll('.anime-card').forEach(card => card.classList.add('card--visible'));
    });
    // Kick off async poster loading without blocking render
    loadPostersAsync(animes);
  }
}

// ── Add-card placeholder ─────────────────────────────────────
function buildAddCardHTML() {
  return `
    <button class="anime-card add-card-btn card--visible" id="btn-add-inline" aria-label="Añadir nuevo anime"
      style="min-height:260px;display:flex;flex-direction:column;align-items:center;justify-content:center;
             gap:12px;border:2px dashed rgba(107,47,186,0.4);background:rgba(107,47,186,0.05);cursor:pointer;
             font-family:var(--font-body);color:var(--text-muted);font-size:0.95rem;transition:all 200ms var(--ease);"
      onmouseover="this.style.borderColor='var(--accent)';this.style.color='var(--accent)'"
      onmouseout="this.style.borderColor='rgba(107,47,186,0.4)';this.style.color='var(--text-muted)'">
      <span style="font-size:2rem">➕</span>
      <span>Añadir anime</span>
    </button>
  `;
}

// ── Edit card events ─────────────────────────────────────────
function bindEditCardEvents() {
  document.querySelectorAll('.btn-delete-card').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const idx   = parseInt(btn.dataset.index, 10);
      const title = allAnimes[idx]?.title || 'este anime';
      if (confirm(`¿Eliminar "${title}"? Esta acción no se puede deshacer.`)) {
        allAnimes.splice(idx, 1);
        saveToStorage();
        renderStats(allAnimes);
        renderGrid(applyFiltersToArray(allAnimes));
      }
    });
  });

  const addInline = document.getElementById('btn-add-inline');
  if (addInline) addInline.addEventListener('click', openSearchModal);
}

function handleFieldInput(e) {
  const el    = e.target;
  if (!el.dataset.field) return;
  const idx   = parseInt(el.dataset.index, 10);
  const field = el.dataset.field;
  if (isNaN(idx) || !allAnimes[idx]) return;

  if (field === 'genres') {
    allAnimes[idx].genres = el.value.split(',').map(s => s.trim()).filter(Boolean);
  } else if (field === 'myRating' || field === 'imdbRating') {
    allAnimes[idx][field] = clampRating(el.value);
  } else if (field === 'year') {
    allAnimes[idx].year = parseInt(el.value, 10) || allAnimes[idx].year;
  } else if (field === 'episodes' || field === 'seasons') {
    const n = parseInt(el.value, 10);
    allAnimes[idx][field] = n > 0 ? n : null;
  } else {
    allAnimes[idx][field] = el.value;
  }

  saveToStorage();
  renderStats(allAnimes);
}

// ── Jikan search modal ───────────────────────────────────────

// Stores search results by malId so buttons don't need JSON in data-*
const jikanResultCache = new Map();

function openSearchModal() {
  if (!state.editMode) return;
  const modal = document.getElementById('jikan-modal');
  document.getElementById('jikan-query').value = '';
  document.getElementById('jikan-results').innerHTML = '';
  document.getElementById('jikan-status').textContent = '';
  jikanResultCache.clear();
  modal.hidden = false;
  document.getElementById('jikan-query').focus();
}

function closeSearchModal() {
  document.getElementById('jikan-modal').hidden = true;
}

async function runJikanSearch() {
  const query = document.getElementById('jikan-query').value.trim();
  if (!query) return;

  const status  = document.getElementById('jikan-status');
  const results = document.getElementById('jikan-results');
  results.innerHTML = '';
  status.textContent = 'Buscando…';
  jikanResultCache.clear();

  try {
    const res = await fetch(`${JIKAN_BASE}/anime?q=${encodeURIComponent(query)}&limit=5`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const data = json.data || [];

    status.textContent = data.length ? '' : 'Sin resultados.';

    results.innerHTML = data.map(item => {
      const title = item.title_english || item.title || 'Sin título';
      const thumb = item.images?.jpg?.image_url || '';
      const year  = item.year || (item.aired?.from ? new Date(item.aired.from).getFullYear() : '—');
      const score = item.score ? item.score.toFixed(1) : '—';
      const eps   = item.episodes ? `· ${item.episodes} eps` : '';
      const malId = item.mal_id;

      // Store full data in memory — no JSON in DOM attributes
      jikanResultCache.set(malId, {
        malId,
        title,
        year:       typeof year === 'number' ? year : 0,
        episodes:   item.episodes  || null,
        imdbRating: item.score ? clampRating(item.score) : 7.0,
        genres:     (item.genres || []).map(g => g.name),
        poster:     item.images?.jpg?.large_image_url || thumb || '',
      });

      return `
        <button class="jikan-result" data-malid="${malId}">
          ${thumb
            ? `<img src="${escapeHtml(thumb)}" alt="" loading="lazy">`
            : '<div class="jikan-result__no-img"></div>'}
          <div class="jikan-result__info">
            <strong>${escapeHtml(title)}</strong>
            <span>${year} · ★ ${score} ${eps}</span>
          </div>
        </button>
      `;
    }).join('');

  } catch (err) {
    const isFileProtocol = location.protocol === 'file:';
    const msg = isFileProtocol
      ? '⚠ Abre la web con un servidor local para usar la búsqueda (doble clic en serve.bat).'
      : err.message.includes('429')
        ? 'Demasiadas peticiones a Jikan. Espera unos segundos e inténtalo de nuevo.'
        : 'Error al conectar con Jikan. Comprueba tu conexión e inténtalo de nuevo.';
    status.textContent = msg;
    console.warn('[Jikan] search error:', err);
  }
}

function pickJikanResult(data) {
  // Cache the poster immediately
  if (data.malId && data.poster) setCachedPoster(data.malId, data.poster);

  allAnimes.push({
    title:       data.title || 'Nuevo anime',
    year:        data.year  || new Date().getFullYear(),
    malId:       data.malId || null,
    poster:      data.poster || `https://via.placeholder.com/300x450/12121A/B026FF?text=${encodeURIComponent(data.title)}`,
    episodes:    data.episodes || null,
    seasons:     null,
    myRating:    7.0,
    imdbRating:  data.imdbRating || 7.0,
    genres:      data.genres.length ? data.genres : ['Action'],
    verdict:     '',
    tier:        'Recomendado',
  });

  saveToStorage();
  renderStats(allAnimes);
  renderGrid(applyFiltersToArray(allAnimes));
  closeSearchModal();

  requestAnimationFrame(() => {
    const cards = document.querySelectorAll('.anime-card[data-index]');
    const last  = cards[cards.length - 1];
    if (last) last.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

function addBlankAnime() {
  allAnimes.push({
    title: 'Nuevo anime', year: new Date().getFullYear(),
    malId: null,
    poster: 'https://via.placeholder.com/300x450/12121A/B026FF?text=Nuevo',
    episodes: null, seasons: null,
    myRating: 7.0, imdbRating: 7.0,
    genres: ['Action'], verdict: '', tier: 'Recomendado',
  });
  saveToStorage();
  renderStats(allAnimes);
  renderGrid(applyFiltersToArray(allAnimes));
  closeSearchModal();
  requestAnimationFrame(() => {
    const cards = document.querySelectorAll('.anime-card[data-index]');
    const last  = cards[cards.length - 1];
    if (last) last.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

// ── Export / Restore ─────────────────────────────────────────
function exportJSON() {
  const json = JSON.stringify(allAnimes, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), { href: url, download: 'animes.json' });
  a.click();
  URL.revokeObjectURL(url);
}

async function restoreFromJSON() {
  if (!confirm('¿Descartar todos los cambios y restaurar desde data/animes.json?')) return;
  const fresh = await loadAnimes();
  allAnimes  = fresh;
  jsonSource = JSON.parse(JSON.stringify(fresh));
  localStorage.removeItem(LS_KEY);
  renderStats(allAnimes);
  updateUnsavedIndicator();
  renderGrid(applyFiltersToArray(allAnimes));
}

// ── Edit Mode Toggle ─────────────────────────────────────────
function toggleEditMode() {
  if (!isAdminMode()) return;
  state.editMode = !state.editMode;
  document.body.classList.toggle('edit-mode', state.editMode);

  const btn     = document.getElementById('edit-toggle');
  const toolbar = document.getElementById('edit-toolbar');
  btn.textContent = state.editMode ? '✅ Guardar cambios' : '✏️ Editar';
  btn.classList.toggle('is-active', state.editMode);
  toolbar.hidden = !state.editMode;

  const search = document.getElementById('search');
  const sort   = document.getElementById('sort-select');
  document.querySelectorAll('.tier-btn').forEach(b => b.disabled = state.editMode);
  search.disabled = state.editMode;
  sort.disabled   = state.editMode;

  renderGrid(applyFiltersToArray(allAnimes));

  if (!state.editMode) saveToStorage();
}

// ── Filter + Sort ────────────────────────────────────────────
function applyFiltersToArray(source) {
  let result = [...source];

  if (!state.editMode && state.search) {
    const q = state.search;
    result = result.filter(a =>
      a.title.toLowerCase().includes(q) ||
      a.genres.some(g => g.toLowerCase().includes(q))
    );
  }

  if (!state.editMode && state.tier !== 'All') {
    result = result.filter(a => a.tier === state.tier);
  }

  const sortFn = SORT_FNS[state.sortBy] || SORT_FNS['myRating-desc'];
  result.sort(sortFn);
  return result;
}

function applyFilters() {
  renderGrid(applyFiltersToArray(allAnimes));
}

// ── Event wiring ─────────────────────────────────────────────
function bindEvents() {
  // Persistent grid-level delegation for edit inputs
  const grid = document.getElementById('anime-grid');
  grid.addEventListener('input',  handleFieldInput);
  grid.addEventListener('change', handleFieldInput);

  document.getElementById('search').addEventListener('input', e => {
    state.search = e.target.value.trim().toLowerCase();
    applyFilters();
  });

  document.getElementById('sort-select').addEventListener('change', e => {
    state.sortBy = e.target.value;
    applyFilters();
  });

  document.querySelectorAll('.tier-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tier-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.tier = btn.dataset.tier;
      applyFilters();
    });
  });

  document.getElementById('admin-badge').addEventListener('click', disableAdmin);
  document.getElementById('edit-toggle').addEventListener('click', toggleEditMode);
  document.getElementById('btn-add').addEventListener('click', openSearchModal);
  document.getElementById('btn-export').addEventListener('click', exportJSON);
  document.getElementById('btn-restore').addEventListener('click', restoreFromJSON);

  // Modal
  document.getElementById('btn-modal-search').addEventListener('click', runJikanSearch);
  document.getElementById('btn-modal-skip').addEventListener('click', addBlankAnime);
  document.getElementById('btn-modal-close').addEventListener('click', closeSearchModal);

  document.getElementById('jikan-query').addEventListener('keydown', e => {
    if (e.key === 'Enter') runJikanSearch();
  });

  document.getElementById('jikan-results').addEventListener('click', e => {
    const btn = e.target.closest('.jikan-result');
    if (!btn) return;
    const malId = parseInt(btn.dataset.malid, 10);
    const data  = jikanResultCache.get(malId);
    if (data) pickJikanResult(data);
  });

  // Close modal on backdrop click
  document.getElementById('jikan-modal').addEventListener('click', e => {
    if (e.target === e.currentTarget) closeSearchModal();
  });

  document.addEventListener('keydown', e => {
    // Ctrl/Cmd + Shift + K → toggle admin mode
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === ADMIN_SHORTCUT) {
      e.preventDefault();
      toggleAdmin();
      return;
    }
    if (e.key === 'Escape') {
      if (!document.getElementById('jikan-modal').hidden) { closeSearchModal(); return; }
      if (state.editMode) toggleEditMode();
    }
  });
}

// ── Init ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  jsonSource = await loadAnimes();
  const stored = loadFromStorage();

  if (stored) {
    // Merge malId from jsonSource onto stored entries that are missing it,
    // matching by title. Fixes localStorage saved before malId was added.
    const malIdByTitle = {};
    jsonSource.forEach(a => { if (a.malId) malIdByTitle[a.title] = a.malId; });
    stored.forEach(a => {
      if (!a.malId && malIdByTitle[a.title]) a.malId = malIdByTitle[a.title];
    });
    allAnimes = stored;
  } else {
    allAnimes = JSON.parse(JSON.stringify(jsonSource));
  }

  renderStats(allAnimes);
  updateUnsavedIndicator();
  bindEvents();
  applyFilters();

  // Activate admin mode via URL param or active session
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('admin') === ADMIN_PARAM || sessionStorage.getItem(SS_ADMIN_KEY)) {
    enableAdmin();
    // Strip ?admin= from the URL bar without reloading, so it's not visible
    if (urlParams.has('admin')) {
      urlParams.delete('admin');
      const clean = [location.pathname, urlParams.toString()].filter(Boolean).join('?');
      history.replaceState(null, '', clean);
    }
  }
});
