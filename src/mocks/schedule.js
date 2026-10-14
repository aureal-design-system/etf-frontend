/**
 * MOCK: calendario, cronograma T0 → T1 y cuentas intervinientes.
 * Se elimina al integrar. TODO-BACKEND / TODO-NEGOCIO: horarios definitivos,
 * idealmente servidos por configuración para que cronograma, barra de
 * jornada y validaciones usen la misma fuente (F08).
 */

// MOCK: feriados nacionales de la ventana de los datos de prueba (S9).
export const FERIADOS = [
  { fecha: '2026-10-12', nombre: 'Día del Respeto a la Diversidad Cultural' },
  { fecha: '2026-11-23', nombre: 'Día de la Soberanía Nacional (trasladable)' },
  { fecha: '2026-12-08', nombre: 'Inmaculada Concepción de María' },
  { fecha: '2026-12-25', nombre: 'Navidad' },
]

/**
 * F08 — contenido mínimo con los supuestos vigentes.
 * `rol` es el rol que actúa; `roles` los del sistema que resaltan «Te toca».
 * `desde`/`hasta` en HH:mm sirven para marcar «Ahora».
 */
export const CRONOGRAMA = [
  {
    id: 't0-pcf',
    momento: 'T0',
    ventana: 'Antes de las 10:00',
    desde: '00:00',
    hasta: '10:00',
    rol: 'Emisor',
    roles: ['EMISOR'],
    que: 'Publica el PCF del día. Un único PCF sirve para creación y destrucción (S4).',
    manual: 'Manual §2.1 · CU-01',
  },
  {
    id: 't0-ordenes',
    momento: 'T0',
    ventana: '10:30 a 18:00',
    desde: '10:30',
    hasta: '18:00',
    rol: 'AP',
    roles: ['AP'],
    que: 'Registra órdenes de creación y de destrucción. Puede modificarlas o cancelarlas hasta las 18:00 (S2).',
    manual: 'Manual §2.2 · CU-02 · CU-04',
  },
  {
    id: 't0-vinculante',
    momento: 'T0',
    ventana: '18:00',
    desde: '18:00',
    hasta: '18:01',
    rol: 'Sistema',
    roles: [],
    que: 'Las órdenes del día pasan a ser vinculantes: ya no se modifican ni se cancelan.',
    manual: 'HU-2.5',
  },
  {
    id: 't0-cierre',
    momento: 'T0',
    ventana: 'Cierre de rueda',
    desde: '18:01',
    hasta: '23:59',
    rol: 'Sistema',
    roles: [],
    que: 'Se determina el cash component definitivo con los precios de cierre de T0.',
    manual: 'Manual §2.3',
  },
  {
    id: 't1-dfop',
    momento: 'T1',
    ventana: 'Hasta las 17:00',
    desde: '00:00',
    hasta: '17:00',
    rol: 'AP',
    roles: ['AP'],
    que: 'Carga el DFOP de la canasta. Después del corte, lo que falte se integra en cash si la especie es sustituible.',
    manual: 'HU-5.1 · corte a confirmar (TODO-NEGOCIO)',
  },
  {
    id: 't1-emisor',
    momento: 'T1',
    ventana: '17:00',
    desde: '17:00',
    hasta: '17:30',
    rol: 'Emisor',
    roles: ['EMISOR'],
    que: 'Entrega la canasta de las órdenes de destrucción a la cuenta 1300 de CVSA.',
    manual: 'Manual §3.3',
  },
  {
    id: 't1-ciclo',
    momento: 'T1',
    ventana: '17:30 a 20:30',
    desde: '17:30',
    hasta: '20:30',
    rol: 'CVSA · BYMA · AP',
    roles: ['CAJA', 'AP'],
    que: 'Ciclo de liquidación: matching, emisión (Issuance), DVP de entrega al AP y fondeo del cash component.',
    manual: 'Manual §2.4 · Visión §6.4',
  },
  {
    id: 't1-post',
    momento: 'T1',
    ventana: '20:30 a 22:00',
    desde: '20:30',
    hasta: '22:00',
    rol: 'CVSA',
    roles: ['CAJA'],
    que: 'Post-ciclo: distribución de la canasta y del cash al Emisor (ITC + DFOP) y burn de las unidades destruidas.',
    manual: 'Manual §3.4',
  },
]

/** F08 — Cuentas intervinientes (Manual §1.6). */
export const CUENTAS = [
  {
    cuenta: '70000/10000',
    titular: 'BYMA',
    descripcion: 'Cuenta de BYMA como contraparte central. Origen del DVP Trade CCP.',
  },
  {
    cuenta: '70XXX',
    titular: 'AP',
    descripcion: 'Cuenta de liquidación del Participante Autorizado en CVSA.',
  },
  {
    cuenta: 'Comitente ETF',
    titular: 'AP',
    descripcion: 'Subcuenta comitente del AP donde se acumula la canasta (creación) o las unidades (destrucción).',
  },
  {
    cuenta: '1300/XXXXXXXX',
    titular: 'CVSA',
    descripcion: 'Cuenta de intermediación de Caja de Valores. Al cierre de cada orden queda en posición nula.',
  },
  {
    cuenta: '8888/888801',
    titular: 'CVSA',
    descripcion: 'Cuenta de emisión: origen de las unidades nuevas (Issuance) y destino del burn.',
  },
  {
    cuenta: 'Depositaria del Emisor',
    titular: 'Emisor',
    descripcion: 'Cuenta del fondo en la sociedad depositaria. Recibe la canasta y el cash en el post-ciclo.',
  },
]
