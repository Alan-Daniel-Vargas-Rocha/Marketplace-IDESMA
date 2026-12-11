import { api } from '../Logica/api.js';
import { contenido, texto, boton, estado, abrir } from '../Logica/ui.js';
import { modoPrueba, nombreRol, obtenerUsuario, guardarSesion } from '../Logica/sesion.js';
import { cargarCatalogo } from '../Logica/catalogo.js';

const claveCuentasPrueba = 'idesma.cuentasPrueba';
const claveDirectorioPrueba = 'idesma.directorioPrueba';

export const sesionesPrueba = new Map();
export const directorioPrueba = new Map();

if (modoPrueba) {
  try {
    const guardadas = JSON.parse(sessionStorage.getItem(claveCuentasPrueba) || '[]');
    if (Array.isArray(guardadas)) {
      for (const sesion of guardadas) {
        if (sesion?.user?.id != null && typeof sesion.token === 'string' && sesion.token) {
          sesionesPrueba.set(String(sesion.user.id), sesion);
        }
      }
    }
  } catch {
    sessionStorage.removeItem(claveCuentasPrueba);
  }

  try {
    const cuentas = JSON.parse(localStorage.getItem(claveDirectorioPrueba) || '[]');
    for (const user of Array.isArray(cuentas) ? cuentas : []) {
      if (user?.id != null && typeof user.email === 'string') {
        directorioPrueba.set(String(user.id), user);
      }
    }
  } catch {
    // Si no se puede leer la lista, empezamos con las sesiones de esta pestaña.
  }

  for (const { user } of sesionesPrueba.values()) recordarPerfilPrueba(user);
}

function guardarCuentasPrueba() {
  if (modoPrueba) {
    sessionStorage.setItem(claveCuentasPrueba, JSON.stringify([...sesionesPrueba.values()]));
  }
}

function guardarDirectorioPrueba() {
  try {
    localStorage.setItem(claveDirectorioPrueba, JSON.stringify([...directorioPrueba.values()]));
  } catch {
    // Todavia se puede usar el selector mientras la pagina siga abierta.
  }
}

export function recordarPerfilPrueba({ id, name, email, role }) {
  directorioPrueba.set(String(id), { id, name, email, role });
  guardarDirectorioPrueba();
}

export function recordarCuentasPrueba(id, sesion) {
  recordarPerfilPrueba(sesion.user);
  sesionesPrueba.set(String(id), sesion);
  guardarCuentasPrueba();
}

export function olvidarCuentaPrueba(id) {
  sesionesPrueba.delete(String(id));
  guardarCuentasPrueba();
}

export function cuentasPrueba() {
  if (!modoPrueba) return;
  const usuario = obtenerUsuario();

  const lista = [...directorioPrueba.values()].map(perfil => {
    const sesion = sesionesPrueba.get(String(perfil.id));
    const user = sesion?.user || perfil;
    const activa = String(user.id) === String(usuario?.id);
    return `<article class="fila">
      <h3>${texto(user.name)}</h3>
      <p class="muted">${texto(nombreRol(user))} · ${texto(user.email)}</p>
      <div class="acciones">
        ${activa ? '<span class="rol-activo">Cuenta activa</span>' :
          sesion ? boton('Cambiar a esta cuenta', 'cambiar-cuenta', 'suave', user.id) :
            boton('Iniciar sesión', 'entrar-cuenta-recordada', 'suave', user.id)}
        ${Number(user.is_demo) === 1
          ? boton('Eliminar cuenta', 'eliminar-cuenta-prueba', 'claro', user.id)
          : ''}
      </div>
    </article>`;
  }).join('');

  abrir('Cuentas de prueba', `
    <p>Inicia sesión o registra un comprador y un vendedor para cambiar entre ellos.</p>
    <div class="acciones">
      ${boton('Agregar cuenta existente', 'login', 'claro')}
      ${boton('Crear cuenta de prueba', 'registro-prueba')}
    </div>
    ${lista || '<p class="muted">Todavía no hay cuentas guardadas para la prueba.</p>'}`);
}

export function prepararLoginRecordado(id, abrirCuenta) {
  const perfil = modoPrueba && directorioPrueba.get(String(id));
  if (!perfil) return;
  abrirCuenta(false);
  const campoCorreo = contenido.querySelector('input[name="email"]');
  if (campoCorreo) campoCorreo.value = perfil.email;
}

export async function cambiarCuenta(id) {
  const sesion = modoPrueba && sesionesPrueba.get(String(id));
  if (!sesion) return;

  try {
    const user = await api('/user', { privada: true, credencial: sesion.token });
    guardarSesion({ user, token: sesion.token });
    document.querySelector('#dialogo')?.close();
    estado('#aviso', `Entraste como ${user.name} · ${nombreRol(user)}.`);
  } catch (error) {
    if (error.status !== 401) throw error;
    olvidarCuentaPrueba(String(id));
    cuentasPrueba();
    estado('#estado-dialogo', 'Esa sesión venció. Agrégala otra vez iniciando sesión.', true);
  }
}

export async function eliminarCuentaPrueba(id) {
  const sesion = modoPrueba && sesionesPrueba.get(String(id));
  if (!sesion || Number(sesion.user.is_demo) !== 1) return;

  if (!confirm(`¿Eliminar la cuenta de prueba de ${sesion.user.name}? Sus pedidos se conservarán.`)) return;

  await api('/dev/account', {
    metodo: 'DELETE', privada: true, credencial: sesion.token
  });

  const usuario = obtenerUsuario();
  olvidarCuentaPrueba(String(id));
  directorioPrueba.delete(String(id));
  guardarDirectorioPrueba();
  if (String(usuario?.id) === String(id)) guardarSesion(null);
  await cargarCatalogo();
  cuentasPrueba();
  estado('#estado-dialogo', 'Cuenta de prueba eliminada.');
}