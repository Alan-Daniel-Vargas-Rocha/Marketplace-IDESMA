export const $ = s => document.querySelector(s);
export const dialogo = $('#dialogo');
export const contenido = $('#contenido');

let vista = 0;

const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' });
export const dinero = valor => moneda.format(Number(valor));

export const texto = valor => String(valor ?? '').replace(/[&<>"']/g, letra =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[letra]
);

export const boton = (nombre, accion, clase = 'suave', id = '') =>
  `<button type="button" class="${clase}" data-accion="${accion}" data-id="${texto(id)}">${nombre}</button>`;

export function estado(selector, mensaje = '', error = false) {
  const nodo = $(selector);
  if (!nodo) return;
  nodo.textContent = mensaje;
  nodo.classList.toggle('error', error);
}

export function abrir(titulo, html) {
  vista += 1;
  $('#dialogo-titulo').textContent = titulo;
  contenido.innerHTML = html;
  estado('#estado-dialogo');
  if (!dialogo.open) dialogo.showModal();
  return vista;
}

export async function panel(titulo, cargar) {
  const actual = abrir(titulo, '<p class="muted">Cargando…</p>');
  try {
    const html = await cargar();
    if (vista === actual && dialogo.open) contenido.innerHTML = html;
  } catch (error) {
    if (vista === actual && dialogo.open) {
      contenido.replaceChildren();
      estado('#estado-dialogo', error.message, true);
    }
  }
}

dialogo.addEventListener('close', () => {
  if (!dialogo.open) vista += 1;
});