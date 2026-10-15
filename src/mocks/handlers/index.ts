/**
 * MOCK: todos los endpoints de la API, por recurso.
 */
import { apsHandlers } from './aps'
import { authHandlers } from './auth'
import { dashboardHandlers } from './dashboard'
import { instrumentsHandlers } from './instruments'
import { notificationsHandlers } from './notifications'
import { ordersHandlers } from './orders'
import { pcfHandlers } from './pcf'
import { scheduleHandlers } from './schedule'
import { settlementHandlers } from './settlement'
import { simulationHandlers } from './simulation'
import { timeHandlers } from './time'

export const handlers = [
  ...authHandlers,
  ...timeHandlers,
  ...instrumentsHandlers,
  ...dashboardHandlers,
  ...pcfHandlers,
  ...ordersHandlers,
  ...settlementHandlers,
  ...apsHandlers,
  ...scheduleHandlers,
  ...notificationsHandlers,
  ...simulationHandlers,
]
