/** Solo admite identificadores de clase, para no redirigir a una dirección que traiga el enlace. */
export function lessonPath(slug: unknown): string {
  return typeof slug === "string" && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) ? `/clases/${slug}` : "/clases";
}
