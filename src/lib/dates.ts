const long = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeZone: "Europe/Madrid" });
const longWithTime = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Madrid" });

/** 23 de diciembre de 2026 */
export const formatDate = (date: Date) => long.format(date);
/** 23 de diciembre de 2026, 10:33 */
export const formatDateTime = (date: Date) => longWithTime.format(date);
