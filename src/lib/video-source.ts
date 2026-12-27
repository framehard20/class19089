const loaded = new Map<string, Promise<string>>();

/**
 * Dirección que hay que poner en un vídeo de los archivos estáticos. Cloudflare los sirve gratis, pero solo enteros, y
 * Safari (y cualquier navegador del iPhone) no reproduce lo que no puede pedir por trozos: ahí se descarga antes.
 */
export function videoSource(src: string): Promise<string> {
  if (!navigator.vendor.startsWith("Apple")) return Promise.resolve(src);
  let url = loaded.get(src);
  if (!url) {
    url = download(src);
    url.catch(() => loaded.delete(src));
    loaded.set(src, url);
  }
  return url;
}

async function download(src: string) {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`${src}: ${response.status}`);
  return URL.createObjectURL(await response.blob());
}
