/* paginas.js — Home, detalle de producto, carrito (→ WhatsApp) y preventa. */
(() => {
  const { productos, cats, vistas, esc, migas, tarjeta, listado, render, wa } = Tienda;
  const app = document.getElementById('app');
  const $ = s => app.querySelector(s);
  const moneda = n => '$ ' + n.toLocaleString('es-AR');
  const foto = p => `<img src="${esc(p.imagen || '')}" alt="" onerror="this.classList.add('sin-img')">`;
  const hogar = (...x) => `<div class="contenedor">${x.join('')}</div>`;

  /* carrito: localStorage['carrito'] = [{ sku, qty }] */
  const leer = () => { try { return JSON.parse(localStorage.getItem('carrito') || '[]'); } catch { return []; } };
  const guardar = l => { try { localStorage.setItem('carrito', JSON.stringify(l)); } catch { /* sin storage */ } dispatchEvent(new Event('carrito:cambio')); };

  vistas.home = () => {
    const dest = productos.filter(p => p.destacado), lista = (dest.length ? dest : productos).slice(0, 8);
    const info = [['Preventa', 'Productos en preventa', '#/preventa'], ['Envíos', 'Consultá zonas y costos', wa], ['Muestras', 'Tableros y displays', '#/categoria/muestras'], ['Atención', 'Escribinos por WhatsApp', wa]];
    return { titulo: 'Inicio', html: hogar(
      `<section class="banners" aria-label="Destacados">${BANNERS.map(b => `<a class="banner" href="${esc(b.href)}"><img src="${esc(b.img)}" alt="" onerror="this.classList.add('sin-img')"><span class="banner-txt"><small>${esc(b.eyebrow)}</small><strong>${esc(b.titulo)}</strong><span class="btn btn-sand">${esc(b.cta)}</span></span></a>`).join('')}</section>`,
      `<h2 class="home-t">Productos destacados</h2><div class="grilla">${lista.map(tarjeta).join('')}</div>`,
      `<section class="info-cards">${info.map(([t, s, h]) => `<a class="info-card" href="${h}"${h === wa ? ' target="_blank" rel="noopener"' : ''}><strong>${t}</strong><span>${s}</span></a>`).join('')}</section>`) };
  };

  vistas.preventa = r => listado(r, { titulo: 'Preventa', crumbs: ['Preventa'], base: productos.filter(p => p.preventa) });

  vistas.producto = ({ arg }) => {
    const p = productos.find(x => x.sku === arg); if (!p) return vistas.noEncontrado();
    const c = cats.find(x => x.slug === p.catSlug);
    const specs = Object.entries(p.filtros || {}).map(([k, v]) => `<tr><th>${esc(k.charAt(0).toUpperCase() + k.slice(1))}</th><td>${esc(v)}</td></tr>`).join('');
    return { titulo: p.nombre, html: hogar(
      migas(c ? `<a href="#/categoria/${c.slug}">${esc(c.nombre)}</a>` : esc(p.categoria), esc(p.nombre)),
      `<div class="detalle"><div class="card-img">${foto(p)}<span class="badges">${p.stock === false ? '<span class="badge badge-gris">Sin stock</span>' : ''}${p.preventa ? '<span class="badge badge-azul">Preventa disponible</span>' : ''}</span></div>
        <div><p class="card-cat">${esc(p.categoria)}${p.subcategoria ? ' · ' + esc(p.subcategoria) : ''}</p><h1>${esc(p.nombre)}</h1><p class="card-sku">SKU: ${esc(p.sku)}</p>
          <p class="card-precio">${p.precio ? moneda(p.precio) : 'Consultar'}</p>${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : ''}
          <div class="compra"><div class="qty"><button data-q="-1" aria-label="Menos">−</button><input id="cant" type="number" min="1" value="1" aria-label="Cantidad"><button data-q="1" aria-label="Más">+</button></div>
            <button class="btn btn-sand" data-agregar="${esc(p.sku)}">${p.preventa ? 'Reservar en preventa' : 'Agregar al carrito'}</button></div>
          <p id="aviso" role="status" class="muted">${p.stock === false ? 'Sin stock: podés pedirlo igual y te confirmamos plazos.' : ''}</p>
          ${specs ? `<table class="specs">${specs}</table>` : ''}</div></div>`) };
  };

  vistas.carrito = () => {
    const l = leer().map(i => ({ ...i, p: productos.find(x => x.sku === i.sku) })).filter(i => i.p);
    if (!l.length) return { titulo: 'Carrito', html: hogar(migas('Carrito'), '<h1 class="titulo">Carrito</h1><p class="vacio">Tu carrito está vacío.</p><a class="btn btn-sand" href="#/">Ver productos</a>') };
    const total = l.reduce((t, i) => t + (i.p.precio || 0) * i.qty, 0);
    const msg = 'Hola! Quiero hacer este pedido:\n' + l.map(i => `• ${i.qty} x ${i.p.nombre} (SKU ${i.p.sku})${i.p.precio ? ' — ' + moneda(i.p.precio * i.qty) : ''}`).join('\n') + `\n\nTotal: ${moneda(total)}`;
    return { titulo: 'Carrito', html: hogar(migas('Carrito'), '<h1 class="titulo">Carrito</h1>',
      l.map(i => `<div class="carrito-fila">${foto(i.p)}<div><a href="#/producto/${encodeURIComponent(i.sku)}">${esc(i.p.nombre)}</a><p class="card-sku">SKU: ${esc(i.sku)}</p></div>
        <div class="qty"><button data-q="-1" data-sku="${esc(i.sku)}" aria-label="Menos">−</button><span class="qn">${i.qty}</span><button data-q="1" data-sku="${esc(i.sku)}" aria-label="Más">+</button></div>
        <strong class="subt">${i.p.precio ? moneda(i.p.precio * i.qty) : 'Consultar'}</strong><button class="quitar" data-quitar="${esc(i.sku)}" aria-label="Quitar">×</button></div>`).join(''),
      `<div class="carrito-total"><span>Total: ${moneda(total)}</span><a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${TIENDA.whatsapp}?text=${encodeURIComponent(msg)}">Enviar pedido por WhatsApp</a></div>`,
      '<button class="link-btn" data-vaciar="1">Vaciar carrito</button>') };
  };

  app.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const d = b.dataset;
    if (d.agregar) {
      const q = Math.max(1, parseInt($('#cant').value, 10) || 1), l = leer(), i = l.find(x => x.sku === d.agregar);
      i ? i.qty += q : l.push({ sku: d.agregar, qty: q }); guardar(l);
      $('#aviso').innerHTML = 'Agregado al carrito. <a href="#/carrito">Ver carrito</a>';
    } else if (d.q && d.sku) {
      const l = leer(), i = l.find(x => x.sku === d.sku); if (i) i.qty = Math.max(1, i.qty + +d.q); guardar(l); render();
    } else if (d.q) { const c = $('#cant'); c.value = Math.max(1, (parseInt(c.value, 10) || 1) + +d.q); }
    else if (d.quitar) { guardar(leer().filter(x => x.sku !== d.quitar)); render(); }
    else if (d.vaciar) { guardar([]); render(); }
  });
})();
