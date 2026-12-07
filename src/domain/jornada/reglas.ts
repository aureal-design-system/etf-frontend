/**
 * Reglas de negocio configurables — README «Decisiones tomadas para poder
 * avanzar». Cada supuesto vive acá para cambiarlo sin tocar pantallas.
 *
 * DECISIONES CONFIRMADAS POR NEGOCIO (16/10/2026)
 *   1. Modelo de estados único en dos niveles: estados de la orden y de
 *      la instrucción, con la regla de agregación (domain/orders/estados).
 *   2. Matriz de permisos por pantalla y acción (domain/access/permissions).
 *   3. Horario de vinculación: 18:00 (VENTANA_CIERRE).
 *   4. Cash in lieu: el AP declara cuántos nominales de cada especie
 *      sustituible integra en cash; el sistema calcula el monto
 *      (domain/orders/orderRules · montoCashInLieu).
 *   5. El PCF entra SÓLO por la API del Emisor: la plataforma no lo carga
 *      ni lo modifica (no hay pantalla de carga).
 *   6. Roles: los asigna Okta a pedido; no hay rol administrador en la
 *      plataforma (TODO-OKTA: claims / alta de usuarios).
 *   7. El Emisor de un ETF no puede ser AP del mismo ETF; sí de otro
 *      (domain/aps/reglas · bloqueoComoAp).
 *   8. Emisor y Caja consultan el PCF de otros días (historial y versiones),
 *      además del vigente (permiso pcf.historial). Ampliado el 19/10/2026:
 *      el AP también consulta el historial de sus ETFs, sólo los PCF
 *      publicados (válidos), uno por día, en la subsección «Historial» de
 *      PCF, con filtro de hasta 7 días hábiles (Figma 2218:951).
 */
export const REGLAS = {
  // S1 (confirmado 16/10/2026): las órdenes son vinculantes a las 18:00.
  VENTANA_APERTURA: '10:30',
  VENTANA_CIERRE: '18:00',
  /** Minutos antes del cierre en los que aparece la cuenta regresiva. */
  AVISO_CIERRE_MIN: 15,

  /** Publicación del PCF del día (CU-04: antes de las 10:00). */
  PCF_LIMITE_PUBLICACION: '10:00',

  // Ciclo de liquidación de T1 (Visión §6.4).
  CICLO_INICIO: '17:30',
  CICLO_FIN: '20:30',
  POST_CICLO_FIN: '22:00',
  // TODO-NEGOCIO: horario de corte DFOP para cash in lieu (a priori 17:00, HU-5.1).
  CORTE_DFOP: '17:00',

  /** HU-5.3: días hábiles de diferimiento antes de que la creación caiga. */
  DIAS_DIFERIMIENTO: 5,

  // TODO-NEGOCIO (S2): modificar y cancelar antes del horario vinculante.
  ALLOW_EDIT_BEFORE_BINDING: true,
  ALLOW_CANCEL_BEFORE_BINDING: true,

  // RN-01 (confirmado 19/10/2026, docs/reglas-de-negocio.md): una orden de
  // creación y una de destrucción por AP + ETF + día. La dada de baja no cuenta.
  UNA_ORDEN_POR_DIA: true,

  /** F03: mínimo de caracteres del motivo de rechazo de Caja. */
  MOTIVO_RECHAZO_MIN: 10,

  // TODO-NEGOCIO: retención del historial de PCF.
  HISTORIAL_DIAS_DEFAULT: 30,

  /** Sesión mock (TODO-OKTA: vencimiento real del token). */
  SESION_HORAS: 8,
}
