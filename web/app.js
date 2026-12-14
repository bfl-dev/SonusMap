"use strict";
(async () => {
  async function cargar(name) {
    const response = await fetch(name + ".json");
    if (!response.ok) throw Error(name);
    return response.json();
  }
  const $ = (id) => document.getElementById(id),
    fmt = (n) => n.toLocaleString("es-CL"),
    esc = (s) =>
      String(s).replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c],
      ),
    norm = (s) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
  const colors = [
    "#9fcf79",
    "#7da6e2",
    "#e5b974",
    "#ba99d4",
    "#78c5b2",
    "#df8d8a",
    "#c7c96c",
    "#8aaeb1",
  ];
  const featureNames = [
    "Bailabilidad",
    "Energía",
    "Sonoridad",
    "Habla",
    "Acústica",
    "Instrumental",
    "En vivo",
    "Valencia",
    "Tempo",
  ];
  const [rows, configs] = await Promise.all([
    cargar("catalogo"),
    cargar("modelos"),
  ]);
  let D,
    tracks,
    albums,
    artists,
    genres,
    albumList,
    artistList,
    genreList,
    trackList,
    muestra;
  let kind = "track",
    selection = { type: "overview" },
    highlight = null,
    selectedCluster = null,
    highlightedTrack = null;
  const titulo = (m) =>
    m.algo +
    " · k=" +
    m.k +
    " · " +
    m.features.length +
    " variables · " +
    (m.filtered ? "Filtrado" : "Completo");
  $("config").innerHTML = configs
    .map((m) => `<option value="${m.id}">${titulo(m)}</option>`)
    .join("");
  function agrupar(campo) {
    const grupos = new Map();
    for (const t of D.tracks)
      for (const nombre of new Set(campo(t))) {
        if (!grupos.has(nombre)) grupos.set(nombre, []);
        grupos.get(nombre).push(t.id);
      }
    return grupos;
  }
  function lista(grupos) {
    return Array.from(grupos, ([title, ids]) => ({
      title,
      ids,
      query: norm(title),
    })).sort(
      (a, b) => b.ids.length - a.ids.length || a.title.localeCompare(b.title),
    );
  }
  // Los dos escenarios de seis rasgos comparten los mismos contrastes principales.
  function explicarEjes(meta, variance) {
    const porcentaje = (v) => (100 * v).toFixed(2).replace(".", ",") + " %";
    const ejes =
      meta.features.length === 6
        ? [
            "Contrasta las canciones de mayor energía con las de sonido más acústico.",
            "Destaca la facilidad para bailar y la valencia, que estima cuán positiva suena la música.",
            "Refleja sobre todo el tempo. También influye cuánto predomina la música instrumental.",
          ]
        : [
            "Contrasta la energía y el volumen con el carácter acústico de la canción.",
            "Destaca la facilidad para bailar y la valencia, que estima cuán positiva suena la música.",
            "Refleja sobre todo la presencia de voz hablada y los indicios de público en la grabación.",
          ];
    $("axesBody").innerHTML = `
      <dl>${ejes
        .map(
          (texto, i) => `
        <dt>PC${i + 1} · ${porcentaje(meta.pcaExplained[i])}</dt>
        <dd>${texto}</dd>`,
        )
        .join("")}</dl>
      <p>Con las <strong>${meta.features.length} variables</strong> de este modelo,
      los tres ejes conservan el <strong>${porcentaje(variance)}</strong> de la
      variación total entre canciones. Cada porcentaje indica cuánto aporta ese eje.</p>`;
    $("axesOpen").disabled = false;
  }
  $("axesOpen").onclick = () => $("axesDialog").showModal();
  $("axesClose").onclick = () => $("axesDialog").close();
  async function activar(id) {
    $("axesOpen").disabled = true;
    $("config").disabled = true;
    $("message").textContent = "Cargando configuración…";
    const meta = configs.find((m) => m.id === id);
    const [data, stats, positions] = await Promise.all([
      cargar(id),
      cargar("album" + meta.espacio),
      cargar("pca" + meta.espacio),
    ]);
    D = data;
    albums = new Map();
    D.tracks = [];
    for (const [
      key,
      title,
      artist,
      album,
      tags,
      popularity,
      mode,
      ...values
    ] of rows) {
      const aid = values.pop();
      if (meta.filtered && values[3] >= 0.7) continue;
      const i = D.tracks.length;
      const principal = artist.split(";")[0].trim();
      if (!albums.has(aid))
        albums.set(aid, {
          id: aid,
          title: album,
          artist: principal,
          tracks: [],
          stats: stats[aid],
          query: norm(album + " " + principal),
        });
      albums.get(aid).tracks.push(key);
      D.tracks.push({
        id: key,
        title,
        artist,
        genres: tags.split("|"),
        popularity,
        mode,
        features: values,
        albums: [aid],
        position: positions[i],
        cluster: D.labels[i],
        query: norm(title + " " + artist + " " + album + " " + key),
      });
    }
    tracks = new Map(D.tracks.map((t) => [t.id, t]));
    artists = agrupar((t) => t.artist.split(";").map((s) => s.trim()));
    genres = agrupar((t) => t.genres);
    artistList = lista(artists);
    genreList = lista(genres);
    albumList = [...albums.values()].sort(
      (a, b) => b.tracks.length - a.tracks.length,
    );
    trackList = [...D.tracks].sort((a, b) => b.popularity - a.popularity);
    muestra = D.tracks.filter((t, i) => i % 15 === 0);
    const variance = meta.pcaExplained.reduce((a, b) => a + b, 0);
    explicarEjes(meta, variance);
    $("totalTracks").textContent = fmt(D.tracks.length);
    $("totalClusters").textContent = D.clusters.length;
    $("variance").textContent = (variance * 100).toFixed(1) + " %";
    $("sourceSummary").textContent =
      `Mapa base · ${fmt(muestra.length)} de ${fmt(D.tracks.length)} canciones · se agregan las coincidencias seleccionadas salvo en perfiles`;
    $("config").value = id;
    $("config").disabled = false;
    $("message").textContent =
      "Silueta en 4.000 pistas comunes " +
      meta.common.toFixed(3) +
      " · Davies-Bouldin " +
      meta.db.toFixed(3) +
      " · Los números de cluster pueden cambiar entre modelos.";
    $("methodBody").innerHTML =
      `<h3>${titulo(meta)}</h3><p>Spotify Tracks Dataset · Maharshi Pandya. 114.000 registros, 89.583 canciones válidas por track_id. El filtro retiene speechiness &lt; 0,70. Se muestran una de cada 15 filas activas y las selecciones de búsqueda. La búsqueda y los perfiles usan el catálogo activo completo.</p>
 <h3>Espacio de entrenamiento</h3><p>${meta.features.join(", ")}. Media cero y desviación unitaria por escenario. Semilla 42. ${meta.algo === "K-Means" ? "K-Means++ · 10 inicios · máximo 300 iteraciones" : "Covarianza completa · inicio K-Means · 2 ajustes de hasta 200 iteraciones"}. Género y popularidad solo describen las pistas.</p>
 <h3>Evaluación</h3><p>Silueta euclídea sobre 4.000 pistas comunes ${meta.common.toFixed(4)}. ${meta.filtered ? "" : "Sobre la muestra completa de evaluación de 4.000 pistas " + meta.silhouette.toFixed(4) + "."} Davies-Bouldin sobre el escenario activo ${meta.db.toFixed(3)}. Las distancias cambian al variar los descriptores.</p>
 <p>Varianza PCA por componente · ${meta.pcaExplained.map((v) => (100 * v).toFixed(1) + " %").join(" / ")}. La proyección se calcula después del agrupamiento.</p>
 <h3>Álbumes</h3><p>Primer artista acreditado y título. Puede haber versiones repetidas y pistas ausentes. Se comparan las distancias medias al centro con 500 conjuntos aleatorios del escenario, sin reemplazo dentro de cada conjunto, semilla 2026 + tamaño.</p>`;
    const { type, id: prev } = selection;
    const keep = {
      track: [tracks, selectTrack],
      album: [albums, selectAlbum],
      artist: [artists, selectArtist],
      genre: [genres, selectGenre],
    }[type];
    if (keep?.[0].has(prev)) keep[1](prev);
    else {
      clearSelection();
      if (keep)
        $("message").textContent =
          "La selección anterior no está disponible en este escenario.";
    }
  }
  $("config").onchange = () =>
    activar($("config").value).catch(() => {
      $("message").textContent =
        "Error al cambiar de modelo. Recarga la página.";
    });
  function color(c) {
    return colors[c % colors.length];
  }
  function dot(c) {
    return `<span class="dot" style="background:${color(c)}"></span>`;
  }
  function trackButton(t) {
    return `<button class="mini-track" data-track="${esc(t.id)}">${dot(t.cluster)}${esc(t.title)}<small>${esc(t.artist.replaceAll(";", ", "))} · Cluster ${t.cluster + 1}</small></button>`;
  }
  function metrics(values) {
    return values
      .map((v, i) => {
        const pct =
          i === 2
            ? Math.max(0, Math.min(100, ((v + 60) / 60) * 100))
            : i === 8
              ? Math.min(100, (v / 220) * 100)
              : v * 100;
        const label =
          i === 2
            ? `${v.toFixed(1)} dB`
            : i === 8
              ? `${Math.round(v)}`
              : v.toFixed(2);
        return `<div class="metric-row"><span>${featureNames[i]}${D.meta.features.length === 6 && [2, 3, 6].includes(i) ? " *" : ""}</span><div class="bar"><i style="width:${pct}%"></i></div><small>${label}</small></div>`;
      })
      .join("");
  }
  function renderLegend() {
    $("legend").innerHTML = D.clusters
      .map(
        (c) =>
          `<button data-cluster="${c.id}" aria-pressed="${selectedCluster === c.id}" class="${selectedCluster === c.id ? "active" : ""}">${dot(c.id)}Cluster ${c.id + 1}<small>${fmt(c.count)}</small></button>`,
      )
      .join("");
  }
  function distribution(ids) {
    const counts = D.clusters.map((c) =>
      ids.reduce((n, id) => n + (tracks.get(id).cluster === c.id), 0),
    );
    return `<div class="distribution">${counts.map((n, i) => (n ? `<div class="dist-row"><button data-cluster="${i}">${dot(i)} Cluster ${i + 1}</button><div class="bar"><i style="width:${(n / ids.length) * 100}%;background:${color(i)}"></i></div><b>${n} <span class="sr-only">pistas</span></b></div>` : "")).join("")}</div>`;
  }
  function eyebrow(text) {
    return `<div class="detail-eyebrow">${text}<button data-clear aria-label="Limpiar selección">×</button></div>`;
  }
  function renderOverview() {
    $("detail").innerHTML =
      `<div class="detail-eyebrow">TU RECORRIDO EMPIEZA AQUÍ <span>↗</span></div><div class="detail-art">◎</div><h2 class="detail-title">Un catálogo.<br>Muchos vecindarios.</h2><p class="detail-copy">Las canciones se agrupan por sus características musicales. El color inicial identifica su cluster.</p><hr class="divider"><div class="section-label">PRUEBA EL RECORRIDO</div><p class="detail-copy">01 &nbsp; Gira el mapa y selecciona un punto.<br>02 &nbsp; Elige un cluster para ver su perfil.<br>03 &nbsp; Explora un álbum y su distribución.</p><button class="album-link" data-album="${albumList.find((a) => a.title === "Aquamosh")?.id ?? albumList[0].id}">Explorar un álbum de ejemplo ↗</button><hr class="divider"><div class="section-label">MODELO ACTIVO</div><div class="tag-list"><span>Escalado estándar</span><span>${D.meta.algo} · k=${D.meta.k}</span><span>PCA 3D</span></div><p class="detail-copy">Género y popularidad describen los resultados. No intervienen en las agrupaciones ni en el mapa.</p>`;
  }
  function selectTrack(id) {
    const t = tracks.get(id);
    if (!t) return;
    selection = { type: "track", id };
    highlight = new Set([id]);
    highlightedTrack = id;
    selectedCluster = null;
    $("detail").innerHTML =
      eyebrow("CANCIÓN SELECCIONADA") +
      `<div class="detail-art" style="background:${color(t.cluster)}33">♪</div><h2 class="detail-title">${esc(t.title)}</h2><p class="detail-subtitle">${esc(t.artist.replaceAll(";", ", "))}</p><button class="chip" data-cluster="${t.cluster}">${dot(t.cluster)} Cluster ${t.cluster + 1} ↗</button><hr class="divider"><div class="section-label">ÁLBUMES DEL CATÁLOGO</div>${t.albums.map((id) => `<button class="album-link" data-album="${id}">${esc(albums.get(id).title)} ↗</button>`).join("<br>")}<hr class="divider"><div class="section-label">PERFIL MUSICAL · * SOLO CONTEXTO</div>${metrics(t.features)}<hr class="divider"><div class="section-label">CONTEXTO · NO USADO EN EL MODELO</div><div class="tag-list">${t.genres.map((g) => `<span>${esc(g)}</span>`).join("")}</div><p class="detail-copy">Popularidad mediana del CSV de ${t.popularity}/100. La valencia aproxima el carácter musical. ID · ${esc(t.id)}</p>`;
    updateSelection(`Canción · ${t.title}`);
  }
  function selectCluster(id) {
    const c = D.clusters.find((c) => c.id === id);
    if (!c) return;
    selection = { type: "cluster", id };
    selectedCluster = id;
    highlightedTrack = null;
    highlight = new Set(
      D.tracks.filter((t) => t.cluster === id).map((t) => t.id),
    );
    const bandas = [0, 0, 0, 0];
    for (const tid of highlight)
      bandas[Math.min(3, Math.floor(tracks.get(tid).popularity / 25))]++;
    $("detail").innerHTML =
      eyebrow("CLUSTER SELECCIONADO") +
      `<h2 class="detail-title">${dot(id)} Cluster ${id + 1}</h2><p class="detail-subtitle">Un vecindario de características compartidas.</p><div class="detail-stats"><div><strong>${fmt(c.count)}</strong><small>canciones</small></div><div><strong>${((c.count / D.tracks.length) * 100).toFixed(1)} %</strong><small>del catálogo</small></div></div><hr class="divider"><div class="section-label">PERFIL MEDIO · * SOLO CONTEXTO <span>VALORES ORIGINALES</span></div>${metrics(c.means)}<hr class="divider"><div class="section-label">GÉNEROS OBSERVADOS · SOLO CONTEXTO</div><div class="tag-list">${c.genres.map(([g, n]) => `<span>${esc(g)} · ${n}</span>`).join("")}</div><p class="detail-copy">Una canción puede tener varias etiquetas. Popularidad media de ${c.popularity}/100.</p><div class="tag-list">${bandas.map((n, i) => `<span>${["0–24", "25–49", "50–74", "75–100"][i]} · ${((100 * n) / c.count).toFixed(1)}%</span>`).join("")}</div><p class="detail-copy">Porcentaje por tramo de popularidad.</p><hr class="divider"><div class="section-label">CERCA DEL CENTRO DEL CLUSTER</div>${c.representatives.map((id) => trackButton(tracks.get(id))).join("")}<p class="detail-copy">La cercanía al centro se calcula en las ${D.meta.features.length} variables escaladas, antes de PCA.</p>`;
    updateSelection(`Cluster ${id + 1} · ${fmt(c.count)} canciones`);
  }
  function selectAlbum(id) {
    const a = albums.get(id);
    if (!a) return;
    selection = { type: "album", id };
    selectedCluster = null;
    highlightedTrack = null;
    highlight = new Set(a.tracks);
    const counts = D.clusters.map(
        (c) => a.tracks.filter((id) => tracks.get(id).cluster === c.id).length,
      ),
      occupied = counts.filter(Boolean).length,
      dominant = Math.max(...counts);
    $("detail").innerHTML =
      eyebrow("ÁLBUM SELECCIONADO") +
      `<div class="detail-art">◉</div><h2 class="detail-title">${esc(a.title)}</h2><p class="detail-subtitle">${esc(a.artist.replaceAll(";", ", "))}</p><div class="detail-stats"><div><strong>${a.tracks.length}</strong><small>pistas disponibles</small></div><div><strong>${occupied}</strong><small>clusters</small></div><div><strong>${Math.round((dominant / a.tracks.length) * 100)}%</strong><small>grupo dominante</small></div></div><hr class="divider"><div class="section-label">DISTRIBUCIÓN POR CLUSTER</div>${distribution(a.tracks)}<p class="detail-copy">Dispersión interna de ${a.stats[0].toFixed(2)} unidades escaladas (distancia media al centro en ${D.meta.features.length} variables). ${a.tracks.length < 3 ? "Evidencia insuficiente. Se requieren al menos 3 pistas para el contraste." : `Mediana aleatoria de ${a.stats[1].toFixed(2)}. El ${a.stats[2].toFixed(1)} % de 500 conjuntos del mismo tamaño tuvo dispersión igual o menor. Un porcentaje bajo indica mayor similitud entre estas pistas.`} Solo se conoce la cobertura del CSV activo.</p><hr class="divider"><div class="section-label">PISTAS RESALTADAS <span>${a.tracks.length}</span></div>${a.tracks.map((id) => trackButton(tracks.get(id))).join("")}<p class="detail-copy">El CSV puede contener una parte del álbum. La clave primer artista + álbum puede separar colaboraciones y ediciones.</p>`;
    updateSelection(`Álbum · ${a.tracks.length} pistas resaltadas`);
  }
  function selectArtist(name) {
    selectGroup(name, "artist", artists);
  }
  function selectGenre(name) {
    selectGroup(name, "genre", genres);
  }
  function selectGroup(name, type, index) {
    const ids = index.get(name);
    if (!ids) return;
    selection = { type, id: name };
    selectedCluster = null;
    highlightedTrack = null;
    highlight = new Set(ids);
    $("detail").innerHTML =
      eyebrow(
        type === "genre" ? "GÉNERO SELECCIONADO" : "ARTISTA SELECCIONADO",
      ) +
      `<div class="detail-art">♫</div><h2 class="detail-title">${esc(name)}</h2><p class="detail-subtitle">${ids.length} canciones disponibles en el catálogo</p><hr class="divider"><div class="section-label">DISTRIBUCIÓN POR CLUSTER</div>${distribution(ids)}<hr class="divider"><div class="section-label">CANCIONES DISPONIBLES</div>${ids.map((id) => trackButton(tracks.get(id))).join("")}`;
    updateSelection(
      `${type === "genre" ? "Género" : "Artista"} · ${ids.length} canciones resaltadas`,
    );
  }
  function clearSelection() {
    selection = { type: "overview" };
    selectedCluster = null;
    highlightedTrack = null;
    highlight = null;
    renderOverview();
    updateSelection("Vista global · todos los clusters");
  }
  function updateSelection(status) {
    extent = 5.5;
    if (highlight && selection.type !== "cluster") {
      for (const id of highlight)
        extent = Math.max(
          extent,
          1.65 * Math.hypot(...tracks.get(id).position),
        );
      zoom = Math.min(zoom, 1);
    }
    $("detail").scrollTop = 0;
    $("mapStatus").textContent = status;
    renderLegend();
    renderResults();
    draw();
  }
  function renderResults(limit = 40) {
    const q = norm($("search").value.trim());
    const lista = {
      track: trackList,
      artist: artistList,
      genre: genreList,
      album: albumList,
    }[kind];
    const rows = q ? lista.filter((r) => r.query.includes(q)) : lista;
    $("resultsLabel").textContent = q
      ? "RESULTADOS DEL CATÁLOGO"
      : kind === "album"
        ? "ÁLBUMES PARA EXPLORAR"
        : kind === "artist"
          ? "ARTISTAS DEL CATÁLOGO"
          : "EXPLORA EL CATÁLOGO";
    $("resultCount").textContent = fmt(rows.length);
    $("results").innerHTML = rows.length
      ? rows
          .slice(0, limit)
          .map((r) => {
            const isTrack = kind === "track",
              isAlbum = kind === "album",
              id = isTrack || isAlbum ? r.id : r.title;
            return `<button class="result ${selection.type === kind && selection.id === id ? "selected" : ""}" ${isTrack ? `data-track="${esc(id)}"` : isAlbum ? `data-album="${id}"` : `data-${kind}="${esc(id)}"`}><span class="result-icon">${isTrack ? "♪" : isAlbum ? "◉" : "♫"}</span><span class="result-text"><strong>${esc(r.title)}</strong><small>${isTrack ? `${esc(r.artist.replaceAll(";", ", "))} · ${esc(albums.get(r.albums[0]).title)}` : isAlbum ? `${esc(r.artist.replaceAll(";", ", "))} · ${r.tracks.length} pistas` : `${r.ids.length} canciones`}</small></span>${isTrack ? dot(r.cluster) : '<span style="color:#95a58c;font-size:12px">↗</span>'}</button>`;
          })
          .join("") +
        (rows.length > limit
          ? `<button class="album-link" data-more="${limit + 40}">Ver más · ${limit} de ${fmt(rows.length)}</button>`
          : "")
      : '<p class="empty">No hay coincidencias en este escenario. Prueba otro nombre. SonusMap no consulta canciones externas.</p>';
  }
  $("search").addEventListener("input", () => {
    renderResults();
    $("results").scrollTop = 0;
  });
  for (const b of document.querySelectorAll("[data-kind]"))
    b.addEventListener("click", () => {
      kind = b.dataset.kind;
      for (const t of document.querySelectorAll("[data-kind]")) {
        t.classList.toggle("active", t === b);
        t.setAttribute("aria-pressed", t === b);
      }
      renderResults();
      $("results").scrollTop = 0;
    });
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-more")) renderResults(Number(b.dataset.more));
    else if (b.hasAttribute("data-track")) selectTrack(b.dataset.track);
    else if (b.hasAttribute("data-album")) selectAlbum(Number(b.dataset.album));
    else if (b.hasAttribute("data-cluster"))
      selectCluster(Number(b.dataset.cluster));
    else if (b.hasAttribute("data-artist")) selectArtist(b.dataset.artist);
    else if (b.hasAttribute("data-genre")) selectGenre(b.dataset.genre);
    else if (b.hasAttribute("data-clear")) clearSelection();
  });
  $("clearSelection").onclick = clearSelection;
  $("methodOpen").onclick = () => $("methodDialog").showModal();
  $("methodClose").onclick = () => $("methodDialog").close();
  // Proyección espacial 3D sobre Canvas 2D: rotaciones reales de los tres componentes PCA.
  const canvas = $("map"),
    ctx = canvas.getContext("2d");
  let width = 0,
    height = 0,
    yaw = -0.45,
    pitch = 0.23,
    zoom = 1,
    screen = [],
    auto = false,
    raf = 0,
    lastTime = 0;
  let extent = 5.5;

  function project(v) {
    const cy = Math.cos(yaw),
      sy = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const x = v[0] * cy + v[2] * sy,
      z = -v[0] * sy + v[2] * cy,
      y = v[1] * cp - z * sp,
      depth = v[1] * sp + z * cp;
    const perspective = 3.4 / (3.4 + depth);
    const scale = Math.min(width, height) * 0.68 * zoom;
    return {
      x: width / 2 + x * scale * perspective,
      y: height / 2 - y * scale * perspective,
      z: depth,
      p: perspective,
    };
  }
  function line(a, b, stroke) {
    const pa = project(a),
      pb = project(b);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }
  function punto(p, r) {
    const value = $("color").value;
    ctx.fillStyle =
      value === "cluster"
        ? color(p.t.cluster)
        : "hsl(" + (220 - 180 * p.t.features[Number(value)]) + " 85% 68%)";
    if ($("size").value === "pop") r *= 0.55 + p.t.popularity / 65;
    ctx.beginPath();
    if ($("shape").value === "mode" && !p.t.mode)
      ctx.rect(p.x - r, p.y - r, r * 2, r * 2);
    else ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function estilo() {
    const value = $("color").value;
    $("key").innerHTML =
      (value === "cluster"
        ? "Color por cluster"
        : featureNames[Number(value)] + " · 0 <i></i> 1") +
      ($("shape").value === "mode" ? " · ● mayor / ■ menor" : "") +
      ($("size").value === "pop" ? " · Más grande = más popular" : "");
    draw();
  }
  for (const key of ["color", "size", "shape"]) $(key).onchange = estilo;
  $("resetStyle").onclick = () => {
    for (const key of ["color", "size", "shape"]) $(key).selectedIndex = 0;
    estilo();
    $("resetCamera").click();
  };
  function draw() {
    if (!width || !muestra) return;
    ctx.clearRect(0, 0, width, height);
    const gradient = ctx.createRadialGradient(
      width * 0.45,
      height * 0.45,
      20,
      width * 0.45,
      height * 0.45,
      width * 0.75,
    );
    gradient.addColorStop(0, "#1c3730");
    gradient.addColorStop(1, "#10221f");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    for (let i = -4; i <= 4; i++) {
      const a = i * 0.2;
      line([-0.8, -0.65, a], [0.8, -0.65, a], "#6a8e7824");
      line([a, -0.65, -0.8], [a, -0.65, 0.8], "#6a8e7824");
    }
    const origin = [-0.8, -0.65, -0.8];
    for (const [end, label] of [
      [[0.8, -0.65, -0.8], "PC 1"],
      [[-0.8, 0.8, -0.8], "PC 2"],
      [[-0.8, -0.65, 0.8], "PC 3"],
    ]) {
      line(origin, end, "#96b49b52");
      const p = project(end);
      ctx.fillStyle = "#8da58f";
      ctx.font = "8px system-ui";
      ctx.fillText(label, p.x + 5, p.y - 5);
    }
    let visible = muestra;
    if (highlight && selection.type !== "cluster") {
      const all = new Set(muestra);
      for (const id of highlight) all.add(tracks.get(id));
      visible = [...all];
    }
    $("mapCount").textContent =
      "/ " + fmt(visible.length) + " de " + fmt(D.tracks.length);
    screen = visible
      .map((t) => ({ ...project(t.position.map((v) => v / extent)), t }))
      .sort((a, b) => b.z - a.z);
    let front = [];
    for (const p of screen) {
      if (highlight?.has(p.t.id)) {
        front.push(p);
        continue;
      }
      ctx.globalAlpha = highlight ? 0.14 : 0.68;
      punto(p, Math.max(0.85, 1.6 * p.p));
    }
    ctx.globalAlpha = 1;
    for (const p of front) {
      punto(p, (p.t.id === highlightedTrack ? 6 : 3.4) * p.p);
      ctx.strokeStyle = "#eef6df";
      ctx.lineWidth = p.t.id === highlightedTrack ? 2 : 1;
      ctx.stroke();
      if (p.t.id === highlightedTrack) {
        ctx.strokeStyle = "#e8ffd544";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12 * p.p, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  function resize() {
    const rect = canvas.getBoundingClientRect();
    width = rect.width;
    height = rect.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  new ResizeObserver(resize).observe(canvas);
  function hit(x, y) {
    let best = null,
      min = 64;
    for (const p of screen) {
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < min) {
        min = d;
        best = p;
      }
    }
    return best;
  }
  let drag = null;
  canvas.addEventListener("pointerdown", (e) => {
    drag = { x: e.offsetX, y: e.offsetY, moved: 0 };
    canvas.setPointerCapture(e.pointerId);
    $("tooltip").hidden = true;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (drag) {
      const dx = e.offsetX - drag.x,
        dy = e.offsetY - drag.y;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      yaw += dx * 0.007;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + dy * 0.007));
      drag.x = e.offsetX;
      drag.y = e.offsetY;
      draw();
    } else {
      const p = hit(e.offsetX, e.offsetY);
      $("tooltip").hidden = !p;
      if (p) {
        $("tooltip").innerHTML =
          `<strong>${esc(p.t.title)}</strong><small>${esc(p.t.artist.replaceAll(";", ", "))} · Cluster ${p.t.cluster + 1}</small>`;
        $("tooltip").style.left =
          `${Math.max(8, Math.min(width - 225, e.offsetX + 14))}px`;
        $("tooltip").style.top =
          `${Math.max(40, Math.min(height - 65, e.offsetY - 40))}px`;
      }
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    if (drag && drag.moved < 5) {
      const p = hit(e.offsetX, e.offsetY);
      if (p) selectTrack(p.t.id);
    }
    drag = null;
  });
  canvas.addEventListener("pointercancel", () => {
    drag = null;
  });
  canvas.addEventListener("pointerleave", () => {
    $("tooltip").hidden = true;
  });
  function setZoom(z) {
    zoom = Math.max(0.45, Math.min(4, z));
    draw();
  }
  canvas.addEventListener(
    "wheel",
    (e) => {
      e.preventDefault();
      setZoom(zoom * Math.exp(-e.deltaY * 0.001));
    },
    { passive: false },
  );
  $("zoomIn").onclick = () => setZoom(zoom * 1.2);
  $("zoomOut").onclick = () => setZoom(zoom / 1.2);
  function animate(now) {
    if (!auto) return;
    if (lastTime) yaw += (now - lastTime) * 0.00012;
    lastTime = now;
    draw();
    raf = requestAnimationFrame(animate);
  }
  $("rotate").onclick = () => {
    auto = !auto;
    $("rotate").setAttribute("aria-pressed", auto);
    $("rotate").setAttribute(
      "aria-label",
      auto ? "Pausar rotación automática" : "Activar rotación automática",
    );
    cancelAnimationFrame(raf);
    lastTime = 0;
    if (auto) raf = requestAnimationFrame(animate);
  };
  $("resetCamera").onclick = () => {
    yaw = -0.45;
    pitch = 0.23;
    zoom = 1;
    draw();
  };
  canvas.addEventListener("keydown", (e) => {
    if (
      [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "+",
        "-",
        "Home",
      ].includes(e.key)
    ) {
      e.preventDefault();
      if (e.key === "ArrowLeft") yaw -= 0.1;
      if (e.key === "ArrowRight") yaw += 0.1;
      if (e.key === "ArrowUp") pitch = Math.min(1.45, pitch + 0.1);
      if (e.key === "ArrowDown") pitch = Math.max(-1.45, pitch - 0.1);
      if (e.key === "+") setZoom(zoom * 1.2);
      if (e.key === "-") setZoom(zoom / 1.2);
      if (e.key === "Home") $("resetCamera").click();
      draw();
    }
  });
  document.addEventListener("keydown", (e) => {
    if (
      e.key === "/" &&
      !["INPUT", "TEXTAREA"].includes(document.activeElement.tagName) &&
      !$("methodDialog").open &&
      !$("axesDialog").open
    ) {
      e.preventDefault();
      $("search").focus();
    }
  });
  await activar("km65");
  estilo();
})().catch((error) => {
  console.error(error);
  document.getElementById("detail").textContent =
    "Error al cargar los datos. Ejecuta el pipeline y recarga.";
});
