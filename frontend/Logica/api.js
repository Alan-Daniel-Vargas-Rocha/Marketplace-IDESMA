export const API = 'http://localhost:8000/api';

export async function api(ruta, { metodo = 'GET', datos, privada = false, credencial = '', alNoAutorizado } = {}) {
  const headers = { Accept: 'application/json' };
  if (privada && credencial) headers.Authorization = `Bearer ${credencial}`;
  if (datos !== undefined) headers['Content-Type'] = 'application/json';

  let respuesta;
  try {
    respuesta = await fetch(`${API}${ruta}`, {
      method: metodo,
      headers,
      body: datos === undefined ? undefined : JSON.stringify(datos)
    });
  } catch {
    throw new Error('No pude conectar con Laravel. Checa que Docker siga sirviendo el puerto 8000.');
  }

  const resultado = respuesta.status === 204 ? null : await respuesta.json().catch(() => null);
  if (!respuesta.ok) {
    if (privada && respuesta.status === 401) alNoAutorizado?.(credencial);
    const mensajes = Object.values(resultado?.errors ?? {}).flat();
    const error = new Error(mensajes.join(' ') || resultado?.message || `La API devolvió ${respuesta.status}.`);
    error.status = respuesta.status;
    throw error;
  }
  return resultado;
}