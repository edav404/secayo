// Resolución CRC 5050 de 2016, arts. 2.1.11.1 y 2.1.12.3 y Anexos 2.1 y 2.10. Detalle en sources.md.
export const compensationRules: string[] = [
  'Aplica cuando el operador deja el servicio desconectado más de 2 horas y media en un mismo mes. Las caídas pueden ser seguidas o sumadas.',
  'La causa debe ser imputable al operador. No aplica por fuerza mayor o caso fortuito, pero en esos casos tampoco te pueden cobrar el tiempo sin servicio.',
  'Debe ser automática y, si pagas por factura, verse en el siguiente periodo de facturación. Si no aparece o no estás de acuerdo, puedes presentar una PQR.',
  'El límite sube a 7 horas con algunos operadores de menos de 30.000 accesos, en los municipios que lista la norma.',
]
export const compensationSource =
  'https://normograma.crcom.gov.co/crc/compilacion/docs/resolucion_crc_5050_2016.htm'
