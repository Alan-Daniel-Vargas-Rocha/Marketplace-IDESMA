import { api } from './api.js';
import { $, texto, dinero, boton, estado, panel } from './ui.js';
import { obtenerUsuario, puedeComprar } from './sesion.js';

let categorias = [];
let productos = [];

export const obtenerCategorias = () => categorias;
export const establecerCategorias = lista => { categorias = lista; };

export function dibujarCatalogo() {
  const buscar = $('#buscar').value.trim().toLocaleLowerCase('es-MX');
  const categoria = $('#filtro').value;
  const visibles = productos.filter(producto =>
    (!categoria || String(producto.category_id) === categoria) &&
    [producto.name, producto.brand, producto.description].some(valor =>
      String(valor ?? '').toLocaleLowerCase('es-MX').includes(buscar)
    )
  );

  $('#productos').innerHTML = visibles.map(producto => `
    <article class="tarjeta">
      <p class="categoria">${texto(producto.category?.name || 'Electrónicos')}</p>
      <h3>${texto(producto.name)}</h3>
      <p class="precio">${dinero(producto.price)}</p>
      <p class="muted">${producto.stock > 0 && producto.status === 'activo' ? `${texto(producto.stock)} disponibles` : 'Agotado'}</p>
      <div class="acciones">${boton('Ver producto', 'detalle', 'suave', producto.id)}</div>
    </article>`).join('') || '<p class="vacio">No hay productos para esta búsqueda.</p>';
}

export async function cargarCatalogo() {
  estado('#estado-catalogo', 'Cargando catálogo…');
  try {
    const [lista, grupos] = await Promise.all([api('/products'), api('/categories')]);
    productos = lista.data;
    categorias = grupos.data;
    const filtro = $('#filtro');
    const anterior = filtro.value;
    filtro.innerHTML = '<option value="">Todas</option>' + categorias.map(categoria =>
      `<option value="${texto(categoria.id)}">${texto(categoria.name)}</option>`).join('');
    if (categorias.some(c => String(c.id) === anterior)) filtro.value = anterior;
    dibujarCatalogo();
    estado('#estado-catalogo');
  } catch (error) {
    estado('#estado-catalogo', error.message, true);
  }
}

export function detalle(id) {
  return panel('Detalle del producto', async () => {
    const { data: p } = await api(`/products/${id}`);
    const usuario = obtenerUsuario();
    const disponible = p.status === 'activo' && Number(p.stock) > 0;
    const compra = disponible
      ? puedeComprar()
        ? `<form class="pila" data-form="agregar" data-id="${texto(p.id)}">
             <label>Cantidad <input name="quantity" type="number" min="1" max="${texto(p.stock)}" value="1" required></label>
             <div><button>Agregar al carrito</button></div>
           </form>`
        : usuario ? '<p class="muted">Tu cuenta es de vendedor.</p>' : boton('Iniciar sesión para comprar', 'login')
      : '<p class="muted">Agotado.</p>';
    return `<h3>${texto(p.name)}</h3><p class="precio">${dinero(p.price)}</p>
            <p>${texto(p.description || 'Sin descripción.')}</p>
            <p class="muted">${texto(p.condition || 'Nuevo')} · Vende ${texto(p.seller?.name || 'IDESMA')}</p>${compra}`;
  });
}