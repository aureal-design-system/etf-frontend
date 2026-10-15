/**
 * MOCK: entidades (agentes, emisores y Caja). Se elimina al integrar.
 * TODO-BACKEND: búsqueda de entidades habilitables (F03).
 */
export const ENTIDADES = [
  { id: 'galicia', nombre: 'Galicia Asset Management', codigo: 'GAM', tipo: 'EMISOR', cuenta: '70214' },
  { id: 'quinto', nombre: 'Quinto Asset Management S.A.G.F.C.I.', codigo: 'QAM', tipo: 'EMISOR', cuenta: '70233' },
  { id: 'balanz', nombre: 'Balanz Capital', codigo: 'BAL', tipo: 'AGENTE', cuenta: '70188' },
  { id: 'santander', nombre: 'Santander Valores', codigo: 'SAN', tipo: 'AGENTE', cuenta: '70072' },
  { id: 'macro', nombre: 'Macro Securities', codigo: 'MAC', tipo: 'AGENTE', cuenta: '70045' },
  { id: 'allaria', nombre: 'Allaria', codigo: 'ALL', tipo: 'AGENTE', cuenta: '70024' },
  { id: 'iol', nombre: 'Invertir Online', codigo: 'IOL', tipo: 'AGENTE', cuenta: '70265' },
  { id: 'adcap', nombre: 'Adcap Securities', codigo: 'ADC', tipo: 'AGENTE', cuenta: '70148' },
  { id: 'cocos', nombre: 'Cocos Capital', codigo: 'COC', tipo: 'AGENTE', cuenta: '70310' },
  { id: 'comafi', nombre: 'Banco Comafi', codigo: 'CMF', tipo: 'AGENTE', cuenta: '70089' },
  { id: 'caja', nombre: 'Caja de Valores', codigo: 'CVSA', tipo: 'CAJA', cuenta: '1300' },
]

export const entidad = (id) => ENTIDADES.find((e) => e.id === id) ?? { id, nombre: id, codigo: id }
export const nombreEntidad = (id) => entidad(id).nombre
