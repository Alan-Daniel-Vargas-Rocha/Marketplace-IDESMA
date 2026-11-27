import { api } from './api.js';
import { $ } from './ui.js';

export const claveToken = 'idesma.token';

export const modoPrueba = ['localhost', '127.0.0.1'].includes(location.hostname) &&
  new URLSearchParams(location.search).get('dev') === '1';

document.body.classList.toggle('modo-dev', modoPrueba);

const nombresRol = {
  admin: 'Administrador',
  administrador: 'Administrador',
  vendedor: 'Vendedor',
  comprador: 'Comprador',
  ambos: 'Comprador y vendedor'
};

export const nombreRol = cuenta => nombresRol[cuenta?.role] || cuenta?.role || 'Cuenta';

let token = sessionStorage.getItem(claveToken) || '';
let usuario = null;
let totalCarrito = 0;
let versionContador = 0;
let hooks = {};

export function configurarSesion(callbacks = {}) {
  hooks = callbacks;
}

export const obtenerToken = () => token;
export const obtenerUsuario = () => usuario;
export const puedeComprar = () => ['comprador', 'ambos'].includes(usuario?.role);
export const puedeVender = () => ['vendedor', 'ambos'].includes(usuario?.role);

export function botonCarrito() {
  return `<button type="button" class="suave boton-carrito" data-accion="carrito">
    Carrito<span class="contador-carrito" aria-hidden="true" hidden></span>
  </button>`;
}

export function dibujarContador() {
  const control = $('#navegacion .boton-carrito');
  if (!control) return;

  const circulo = control.querySelector('.contador-carrito');
  circulo.textContent = totalCarrito > 99 ? '99+' : String(totalCarrito);
  circulo.hidden = totalCarrito === 0;
  control.setAttribute('aria-label', `Carrito, ${totalCarrito} ${totalCarrito === 1 ? 'unidad' : 'unidades'}`);
}

export function marcarCarrito(items = []) {
  versionContador += 1;
  totalCarrito = items.reduce((suma, item) => suma + (Number(item.quantity) || 0), 0);
  dibujarContador();
}

export async function cargarContador() {
  if (!puedeComprar() || !token) return;
  const credencial = token;
  const version = versionContador;

  try {
    const { data } = await api('/cart', { privada: true, credencial });
    if (token === credencial && version === versionContador) marcarCarrito(data.items);
  } catch {
    // El carrito vuelve a consultar la API cuando se abre.
  }
}

export function guardarSesion(datos) {
  const usuarioAnterior = usuario;
  if (modoPrueba && !datos && usuarioAnterior) {
    hooks.alBorrarCuentaPrueba?.(String(usuarioAnterior.id));
  }

  token = datos?.token || '';
  usuario = datos?.user || null;

  if (modoPrueba && usuario && token && ['comprador', 'vendedor', 'ambos'].includes(usuario.role)) {
    hooks.alRecordarSesionPrueba?.(String(usuario.id), { user: usuario, token });
  }

  if (token) sessionStorage.setItem(claveToken, token);
  else sessionStorage.removeItem(claveToken);

  marcarCarrito();
  hooks.alCambiar?.({ usuario, token, anterior: usuarioAnterior });
  void cargarContador();
}