/* catalogo.js — listado: filtros, orden, paginación y búsqueda.
   URL: #/categoria/:slug?sub=..&f_espesor=8mm&f_espesor=10mm&orden=precio-asc&p=2   ·   #/buscar?q=.. */
(() => {
  const { cats, productos, vistas, esc, ico, migas, parse } = Tienda;
  const app = document.getElementById('app');
  const moneda = n => '$ ' + n.toLocaleString('es-AR');
  const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const idx = new Map(productos.map((p, i) => [p, i]));
  const num = (a, b) => (a ?? Infinity) - (b ?? Infinity);

  const ORDEN = {
    'nombre-asc':  ['Nombre del producto (A-Z)', (a, b) => a.nombre.localeCompare(b.nombre, 'es')],
    'nombre-desc': ['Nombre del producto (Z-A)', (a, b) => b.nombre.localeCompare(a.nombre, 'es')],
    'sku-asc':     ['SKU de producto (A-Z)',     (a, b) => a.sku.localeCompare(b.sku, 'es', { numeric: true })],
    'sku-desc':    ['SKU de producto (Z-A)',     (a, b) => b.sku.localeCompare(a.sku, 'es', { numeric: true })],
    'recientes':   ['Ordenar por los últimos',   (a, b) => idx.get(b) - idx.get(a)],   // los últimos del archivo van primero
    'precio-asc':  ['Precio (Asc)',              (a, b) => num(a.precio, b.precio)],
    'precio-desc': ['Precio (Desc)',             (a, b) => num(b.precio, a.precio)],
  };

  /* URL a partir de la ruta actual + cambios (null = quitar). Cambiar algo reinicia la página. */
  const url = (r, u) => `#/${r.name}${r.arg ? '/' + encodeURIComponent(r.arg) : ''}${u.toString() ? '?' + u : ''}`;
  const link = (r, cambios) => {
    const u = new URLSearchParams(r.query);
    for (const [k, v] of Object.entries(cambios)) v == null ? u.delete(k) : u.set(k, v);
    if (!('p' in cambios)) u.delete('p');
    return url(r, u);
  };

  const abiertos = new Set(['Categorías']);   // acordeones abiertos (sobreviven al re-render)
  let panel = false, ult = '';                // panel de filtros en mobile

  const grupo = (titulo, cuerpo, forzar) =>
    `<details class="fgrupo" data-g="${esc(titulo)}"${abiertos.has(titulo) || forzar ? ' open' : ''}><summary>${esc(titulo)}${ico('chev-d', 'chev')}</summary><div class="fcuerpo">${cuerpo}</div></details>`;

  const tarjeta = p => {
    const href = '#/producto/' + encodeURIComponent(p.sku);
    return `<article class="card">
      <a class="card-img" href="${href}" tabindex="-1" aria-hidden="true">
        <img src="${esc(p.imagen || '')}" alt="" loading="lazy" width="400" height="400" onerror="this.classList.add('sin-img')">
        <span class="badges">${p.stock === false ? '<span class="badge badge-gris">Sin stock</span>' : ''}${p.preventa ? '<span class="badge badge-azul">Preventa disponible</span>' : ''}</span>
      </a>
      <p class="card-cat">${esc(p.categoria)}</p>
      <h3 class="card-nombre"><a href="${href}">${esc(p.nombre)}</a></h3>
      <p class="card-sku">SKU: ${esc(p.sku)}</p>
      <p class="card-precio">${p.precio ? moneda(p.precio) : 'Consultar'}</p>
    </article>`;
  };

  function listado(r, o) {
    const k = r.name + r.arg; if (k !== ult) { panel = false; ult = k; }
    let lista = o.base;
    const sub = o.cat?.sub.find(s => s.slug === r.query.get('sub'));
    if (sub) lista = lista.filter(p => p.subSlug === sub.slug);

    /* filtros dinámicos: cada clave de "filtros" de los productos es un grupo */
    const fg = new Map();
    if (o.cat) o.base.forEach(p => Object.entries(p.filtros || {}).forEach(([key, v]) => (fg.get(key) || fg.set(key, new Set()).get(key)).add(String(v))));
    const activos = {};
    for (const key of fg.keys()) {
      const vals = r.query.getAll('f_' + key);
      if (vals.length) { activos[key] = vals; lista = lista.filter(p => vals.includes(String(p.filtros?.[key]))); }
    }

    const orden = ORDEN[r.query.get('orden')] ? r.query.get('orden') : 'precio-asc';
    lista = [...lista].sort(ORDEN[orden][1]);
    const pp = TIENDA.porPagina || 20, paginas = Math.max(1, Math.ceil(lista.length / pp));
    const pag = Math.min(paginas, Math.max(1, parseInt(r.query.get('p'), 10) || 1));
    const n = lista.length, items = lista.slice((pag - 1) * pp, pag * pp);

    const tiles = o.cat?.sub.length ? `<section class="tiles"><h2 class="tiles-t">Filtrar por Categorías</h2><div class="tiles-fila">${o.cat.sub.map(s => {
      const on = sub?.slug === s.slug, img = o.base.find(p => p.subSlug === s.slug && p.imagen)?.imagen;
      return `<a class="tile" href="${link(r, { sub: on ? null : s.slug })}"${on ? ' aria-current="true"' : ''}><span class="tile-img">${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>${esc(s.nombre)}</a>`;
    }).join('')}</div></section>` : '';

    const side = o.cat ? `<aside class="filtros" aria-label="Filtros">
      <div class="filtros-cab"><h2>Filtrar</h2><a class="borrar" href="#/categoria/${o.cat.slug}">Borrar filtros</a>
        <button class="icon-btn filtros-x" data-accion="filtros" aria-label="Cerrar filtros">${ico('close')}</button></div>
      ${o.cat.sub.length ? grupo('Categorías', o.cat.sub.map(s => { const on = sub?.slug === s.slug; return `<a href="${link(r, { sub: on ? null : s.slug })}"${on ? ' aria-current="true"' : ''}>${esc(s.nombre)}</a>`; }).join('')) : ''}
      ${[...fg].map(([key, set]) => grupo(cap(key), [...set].sort((a, b) => a.localeCompare(b, 'es', { numeric: true })).map(v =>
        `<label><input type="checkbox" data-f="${esc(key)}" value="${esc(v)}"${activos[key]?.includes(v) ? ' checked' : ''}>${esc(v)}</label>`).join(''), !!activos[key])).join('')}
      <button class="btn btn-sand filtros-ver" data-accion="filtros">Ver ${n} artículo${n === 1 ? '' : 's'}</button>
    </aside><div class="overlay" data-accion="filtros"></div>` : '';

    const set = [...new Set([1, pag - 1, pag, pag + 1, paginas])].filter(x => x >= 1 && x <= paginas).sort((a, b) => a - b);
    const pager = paginas < 2 ? '' : `<nav class="pager" aria-label="Páginas">
      ${pag > 1 ? `<a class="pg pg-prev" href="${link(r, { p: pag - 1 })}" aria-label="Anterior">${ico('chev-d')}</a>` : ''}
      ${set.map((x, i) => (i && x - set[i - 1] > 1 ? '<span class="pg-gap">…</span>' : '') + (x === pag ? `<span class="pg pg-act" aria-current="page">${x}</span>` : `<a class="pg" href="${link(r, { p: x })}">${x}</a>`)).join('')}
      ${pag < paginas ? `<a class="pg pg-next" href="${link(r, { p: pag + 1 })}" aria-label="Siguiente">${ico('chev-d')}</a>` : ''}</nav>`;

    return { titulo: o.titulo, html: `<div class="contenedor">${migas(...o.crumbs)}${tiles}<h1 class="titulo">${esc(o.titulo)}</h1>
      <div class="listado${o.cat ? '' : ' sin-lateral'}${panel ? ' panel-abierto' : ''}">${side}
        <section aria-label="Productos">
          <div class="barra"><span>${n} artículo${n === 1 ? '' : 's'}</span>${o.cat ? '<button class="filtros-btn" data-accion="filtros">Filtrar</button>' : ''}
            <label class="orden">Ordenar por: <select id="orden">${Object.entries(ORDEN).map(([v, [t]]) => `<option value="${v}"${v === orden ? ' selected' : ''}>${t}</option>`).join('')}</select></label></div>
          ${items.length ? `<div class="grilla">${items.map(tarjeta).join('')}</div>` : `<p class="vacio">No encontramos artículos con esos criterios.${o.cat ? ` <a href="#/categoria/${o.cat.slug}">Borrar filtros</a>` : ''}</p>`}
          ${pager}
        </section></div></div>` };
  }

  vistas.categoria = r => {
    const c = cats.find(x => x.slug === r.arg);
    return c ? listado(r, { titulo: c.nombre, crumbs: [esc(c.nombre)], base: productos.filter(p => p.catSlug === c.slug), cat: c }) : vistas.noEncontrado();
  };
  vistas.buscar = r => {
    const q = (r.query.get('q') || '').trim(), t = norm(q).split(/\s+/).filter(Boolean);
    const base = productos.filter(p => { const h = norm([p.nombre, p.sku, p.categoria, p.subcategoria || ''].join(' ')); return t.every(x => h.includes(x)); });
    return listado(r, { titulo: `Resultados para “${q}”`, crumbs: ['Búsqueda'], base });
  };

  Tienda.listado = listado; Tienda.tarjeta = tarjeta;

  /* ---- interacciones (delegadas: sobreviven al re-render) ---- */
  app.addEventListener('change', e => {
    const t = e.target, r = parse(), u = new URLSearchParams(r.query);
    if (t.matches('[data-f]')) {
      const key = 'f_' + t.dataset.f, vals = u.getAll(key).filter(v => v !== t.value);
      u.delete(key); vals.forEach(v => u.append(key, v)); if (t.checked) u.append(key, t.value);
    } else if (t.id === 'orden') u.set('orden', t.value);
    else return;
    u.delete('p'); location.hash = url(r, u);
  });
  app.addEventListener('click', e => {
    if (!e.target.closest('[data-accion="filtros"]')) return;
    panel = !panel; app.querySelector('.listado')?.classList.toggle('panel-abierto', panel);
  });
  app.addEventListener('toggle', e => {   // 'toggle' no burbujea → captura
    const g = e.target.dataset?.g; if (g) e.target.open ? abiertos.add(g) : abiertos.delete(g);
  }, true);
})();
