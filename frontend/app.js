import { api } from './Logica/api.js';
import { $, dialogo, contenido, texto, dinero, boton, estado, abrir, panel } from './Logica/ui.js';
import {
  modoPrueba,
  nombreRol,
  obtenerToken,
  obtenerUsuario,
  configurarSesion,
  guardarSesion,
  marcarCarrito,
  cargarContador,
  puedeComprar,
  puedeVender,
  botonCarrito
} from './Logica/sesion.js';
import {
  obtenerCategorias,
  establecerCategorias,
  cargarCatalogo,
  dibujarCatalogo,
  detalle
} from './Logica/catalogo.js';
import {
  recordarCuentasPrueba,
  olvidarCuentaPrueba,
  cuentasPrueba,
  cambiarCuenta,
  eliminarCuentaPrueba,
  prepararLoginRecordado
} from './dev/cuentas.js';
import { crearCompras } from './comprador/compras.js';
import { crearVentas } from './vendedor/ventas.js';
import { crearPruebas } from './dev/pruebas.js';

let ocupado = false;

const llamarApi = (ruta, opciones = {}) => api(ruta, {
  credencial: obtenerToken(),
  alNoAutorizado: cred => {
    if (cred === obtenerToken()) guardarSesion(null);
  },
  ...opciones
});

const compras = crearCompras({
  api: llamarApi,
  panel,
  texto,
  dinero,
  boton,
  marcarCarrito
});

const ventasMod = crearVentas({
  api: llamarApi,
  panel,
  texto,
  dinero,
  boton,
  $,
  puedeComprar,
  puedeVender,
  obtenerUsuario
});

const pruebasMod = crearPruebas({
  api: llamarApi,
  panel,
  texto,
  dinero,
  boton,
  $,
  abrir,
  cuenta,
  contenido
});

function dibujarMenu() {
  const usuario = obtenerUsuario();
  void pruebasMod.mostrarCentroDev();
  void ventasMod.mostrarVistaVendedor();

  const menu = usuario
    ? `<span class="cuenta-activa">${texto(usuario.name)}
         <span class="rol-activo" data-rol="${texto(usuario.role)}">${texto(nombreRol(usuario))}</span>
       </span>
       ${puedeComprar() ? botonCarrito() + boton('Mis pedidos', 'pedidos') : ''}
       ${puedeVender() ? boton('Publicar producto', 'publicar', '') +
          boton('Mis productos', 'vendedor') + boton('Pedidos recibidos', 'ventas') : ''}
       ${boton('Cerrar sesión', 'salir', 'claro')}`
    : boton('Iniciar sesión', 'login', 'claro') + boton('Crear cuenta', 'registro');

  $('#navegacion').innerHTML = menu +
    (modoPrueba ? boton('Cuentas de prueba', 'cuentas-prueba', 'claro') : '');
}

configurarSesion({
  alCambiar: dibujarMenu,
  alRecordarSesionPrueba: recordarCuentasPrueba,
  alBorrarCuentaPrueba: olvidarCuentaPrueba
});

function cuenta(registro, dePrueba = false) {
  abrir(registro ? 'Crear cuenta' : 'Iniciar sesión', `
    <form class="pila" data-form="${dePrueba ? 'registro-prueba' : registro ? 'registro' : 'login'}">
      ${registro ? '<label>Nombre <input name="name" required maxlength="255" autocomplete="name"></label>' : ''}
      <label>Correo <input name="email" type="email" required autocomplete="email"></label>
      <label>Contraseña <input name="password" type="password" required
        autocomplete="${registro ? 'new-password' : 'current-password'}" ${registro ? 'minlength="8"' : ''}></label>
      ${registro ? `<label>Tipo de cuenta <select name="role">
          <option value="comprador">Comprador</option>
          <option value="vendedor">Vendedor</option>
          <option value="ambos">Comprador y vendedor</option>
        </select></label>` : ''}
      <div><button>${registro ? 'Crear cuenta' : 'Entrar'}</button></div>
    </form>`);
}

async function editor(id) {
  let producto = {};
  if (id) {
    const { data } = await llamarApi('/seller/products', { privada: true });
    producto = data.find(p => String(p.id) === String(id));
    if (!producto) throw new Error('No encontré ese producto en tu cuenta.');
  }

  let categorias = obtenerCategorias();
  if (!categorias.length) {
    categorias = (await llamarApi('/categories')).data;
    establecerCategorias(categorias);
  }
  if (!categorias.length) throw new Error('Primero carga las categorías en Laravel.');

  const opciones = (lista, actual) => lista.map(([valor, nombre]) =>
    `<option value="${texto(valor)}" ${String(valor) === String(actual) ? 'selected' : ''}>${texto(nombre)}</option>`
  ).join('');

  abrir(id ? 'Editar producto' : 'Publicar producto', `
    <form class="campos" data-form="producto" data-id="${texto(id || '')}">
      <label class="amplio">Nombre <input name="name" required maxlength="255" value="${texto(producto.name)}"></label>
      <label>Precio antes de IVA <input name="price" type="number" min=".01" max="99999999.99" step=".01" required value="${texto(producto.price)}"></label>
      <label>Stock <input name="stock" type="number" min="0" max="2147483647" required value="${texto(producto.stock ?? 0)}"></label>
      <label>Categoría <select name="category_id">${opciones(categorias.map(c => [c.id, c.name]), producto.category_id)}</select></label>
      <label>Marca <input name="brand" maxlength="255" value="${texto(producto.brand)}"></label>
      <label>Condición <select name="condition">${opciones(['Nuevo', 'Usado', 'Reacondicionado'].map(c => [c, c]), producto.condition)}</select></label>
      <label>Garantía en meses <input name="warranty_months" type="number" min="0" max="2147483647" required value="${texto(producto.warranty_months ?? 0)}"></label>
      ${id ? `<label>Estado <select name="status">${opciones(['activo', 'pausado', 'agotado'].map(s => [s, s]), producto.status)}</select></label>` : ''}
      <label class="amplio">Descripción <textarea name="description" rows="4">${texto(producto.description)}</textarea></label>
      <div class="amplio"><button>${id ? 'Guardar cambios' : 'Publicar'}</button></div>
    </form>`);
}

const acciones = () => ({
  'dev-productos': pruebasMod.productosCentroDev,
  'pagina-centro-dev': pruebasMod.mostrarCentroDev,
  'entrar-desde-dev': pruebasMod.entrarDesdeDev,
  'ver-tienda-vendedor': () => {
    if (!(puedeComprar() && puedeVender())) return;
    const catalogo = $('#catalogo');
    catalogo.hidden = false;
    catalogo.scrollIntoView({ block: 'start' });
  },
  'registro-prueba': () => { if (modoPrueba) cuenta(true, true); },
  'eliminar-cuenta-prueba': eliminarCuentaPrueba,
  ventas: ventasMod.ventas,
  'entrar-cuenta-recordada': id => prepararLoginRecordado(id, cuenta),
  'cuentas-prueba': cuentasPrueba,
  'cambiar-cuenta': cambiarCuenta,
  cerrar: () => dialogo.close(),
  login: () => cuenta(false),
  registro: () => cuenta(true),
  detalle,
  carrito: compras.carrito,
  pedidos: compras.pedidos,
  vendedor: ventasMod.vendedor,
  'pedido-detalle': compras.detallePedido,
  publicar: () => editor(),
  editar: editor,
  async quitar(id) {
    await llamarApi(`/cart/items/${id}`, { metodo: 'DELETE', privada: true });
    await compras.carrito();
  },
  async salir() {
    await llamarApi('/auth/logout', { metodo: 'POST', privada: true });
    guardarSesion(null);
    if (dialogo.open) dialogo.close();
    estado('#aviso', 'Sesión cerrada.');
  }
});

async function enviar(formulario) {
  const datos = Object.fromEntries(new FormData(formulario));
  const id = formulario.dataset.id;
  const tipo = formulario.dataset.form;

  if (['login', 'registro', 'registro-prueba'].includes(tipo)) {
    const ruta = tipo === 'login' ? '/auth/login' :
      tipo === 'registro-prueba' ? '/dev/accounts' : '/auth/register';
    guardarSesion(await llamarApi(ruta, { metodo: 'POST', datos }));
    dialogo.close();
    estado('#aviso', `Hola, ${obtenerUsuario().name}.`);
  } else if (tipo === 'agregar' || tipo === 'cantidad') {
    const cantidad = Number(datos.quantity);
    if (tipo === 'agregar') {
      await llamarApi('/cart/items', { metodo: 'POST', privada: true, datos: { product_id: Number(id), quantity: cantidad } });
    } else {
      await llamarApi(`/cart/items/${id}`, { metodo: 'PUT', privada: true, datos: { quantity: cantidad } });
    }
    await compras.carrito();
  } else if (tipo === 'pedido') {
    const { data } = await llamarApi('/orders', { metodo: 'POST', privada: true, datos: {} });
    marcarCarrito();
    await cargarCatalogo();
    abrir('Pedido registrado', `<p>Pedido #${texto(data.id)} pendiente de pago.</p>
      <p class="precio">${dinero(data.total)}</p><div>${boton('Ver mis pedidos', 'pedidos')}</div>`);
  } else if (tipo === 'producto') {
    datos.price = Number(datos.price);
    datos.stock = Number(datos.stock);
    datos.category_id = Number(datos.category_id);
    datos.warranty_months = Number(datos.warranty_months);
    await llamarApi(id ? `/products/${id}` : '/products', { metodo: id ? 'PUT' : 'POST', privada: true, datos });
    await cargarCatalogo();
    await ventasMod.vendedor();
    void ventasMod.mostrarVistaVendedor();
    estado('#estado-dialogo', id ? 'Cambios guardados.' : 'Producto publicado.');
  }
}

async function ejecutar(tarea, control) {
  if (ocupado) return;
  ocupado = true;
  if (control) control.disabled = true;
  estado(dialogo.open ? '#estado-dialogo' : '#aviso');
  try {
    await tarea();
  } catch (error) {
    estado(dialogo.open ? '#estado-dialogo' : '#aviso', error.message, true);
  } finally {
    ocupado = false;
    if (control) control.disabled = false;
  }
}

document.addEventListener('click', evento => {
  const control = evento.target.closest('button[data-accion]');
  if (!control) return;
  const accion = acciones()[control.dataset.accion];
  if (accion) ejecutar(() => accion(control.dataset.id), control);
});

dialogo.addEventListener('submit', evento => {
  const formulario = evento.target;
  if (!formulario.dataset.form) return;
  evento.preventDefault();
  ejecutar(() => enviar(formulario), evento.submitter);
});

$('#buscar').addEventListener('input', dibujarCatalogo);
$('#filtro').addEventListener('change', dibujarCatalogo);

dibujarMenu();
cargarCatalogo();

const tokenInicial = obtenerToken();
if (tokenInicial) {
  llamarApi('/user', { privada: true, credencial: tokenInicial })
    .then(user => {
      if (obtenerToken() === tokenInicial) {
        guardarSesion({ user, token: tokenInicial });
        void cargarContador();
      }
    })
    .catch(error => {
      if (!obtenerUsuario()) {
        estado('#aviso', error.status === 401 ? 'Vuelve a iniciar sesión.' : error.message, true);
      }
    });
}
