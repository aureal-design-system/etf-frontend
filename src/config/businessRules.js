/**
 * Reglas de negocio configurables — README «Decisiones tomadas para poder
 * avanzar». Cada supuesto vive acá para cambiarlo sin tocar pantallas.
 */
import { env } from './env'

export const REGLAS = {
  // TODO-NEGOCIO (S1): confirmar 17:30 vs 18:00 como horario de vinculación.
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

  // TODO-NEGOCIO (S3): una sola orden por AP + ETF + tipo + día.
  UNA_ORDEN_POR_DIA: true,

  // S5: la carga manual del PCF por el Emisor, detrás de flag.
  FEATURE_PCF_UPLOAD: env.FEATURE_PCF_UPLOAD,

  /** F03: mínimo de caracteres del motivo de rechazo de Caja. */
  MOTIVO_RECHAZO_MIN: 10,

  // TODO-NEGOCIO: retención del historial de PCF.
  HISTORIAL_DIAS_DEFAULT: 30,

  /** Sesión mock (TODO-OKTA: vencimiento real del token). */
  SESION_HORAS: 8,
}
