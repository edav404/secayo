export type OfficialDocument = { title: string; about: string; url: string }

export const operators: {
  name: string
  addressee?: string
  logo?: string
  guide: string
  url?: string
  note?: string
  documents?: OfficialDocument[]
}[] = [
  {
    name: 'Tigo',
    logo: 'tigo.svg',
    note: 'No encontramos un modelo de contrato de servicios fijos en su sitio. Pídele una copia del tuyo.',
    documents: [
      {
        title: 'Atención de PQR',
        about: 'Portal para radicar y consultar PQR de servicios fijos.',
        url: 'https://www.tigo.com.co/pqr',
      },
      {
        title: 'Compensación por daños en hogar',
        about: 'Cuándo aplica el descuento en la factura y cómo lo calcula Tigo.',
        url: 'https://ayuda.tigo.com.co/hc/centro-de-ayuda/articles/1728715275-que-es-la-compensacion-por-danos-y-cuando-aplica-hogar',
      },
      {
        title: 'Marco regulatorio y legal',
        about: 'Información legal e indicadores que publica Tigo.',
        url: 'https://www.tigo.com.co/legal-y-regulatorio/promociones-e-indicadores',
      },
    ],
    guide:
      'En la página oficial consulta la sección de PQR y sus canales vigentes. Su ayuda informa radicación por WhatsApp. Solicita constancia y CUN cuando corresponda; conserva el chat.',
    url: 'https://www.tigo.com.co/preguntas-frecuentes-servicios-tigo',
  },
  {
    name: 'Claro',
    logo: 'claro.png',
    documents: [
      {
        title: 'Procedimiento y trámite de PQR',
        about: 'Cómo presentar la PQR, los plazos de respuesta y los recursos.',
        url: 'https://www.claro.com.co/portal/co/recursos_contenido/pdf/procedimiento-y-tramite-de-pqr.pdf',
      },
      {
        title: 'Contrato único de servicios fijos',
        about: 'Modelo de junio de 2025, si contrataste solo servicios del hogar.',
        url: 'https://www.claro.com.co/portal/co/recursos_contenido/pdf/CONTRATO_UNICO_DE_SERVICIOS_FIJOS-VS11.pdf',
      },
      {
        title: 'Contrato convergente, hogar y móvil',
        about: 'Modelo de julio de 2026, si tienes hogar y celular pospago en un mismo contrato.',
        url: 'https://www.claro.com.co/portal/co/recursos_contenido/pdf/contrato-unico-convergente-servicios-fijos-y-moviles-en-la-modalidad-pospago.pdf',
      },
      {
        title: 'Factores que limitan el internet fijo',
        about: 'Causas de lentitud que Claro atribuye a la red y a tus equipos.',
        url: 'https://www.claro.com.co/personas/legal-y-regulatorio/factores-de-limitacion-en-internet-fija/',
      },
    ],
    guide:
      'Abre PQR y elige servicio fijo. Completa tus datos y adjunta el escrito y evidencias. Guarda el radicado o CUN y el comprobante.',
    url: 'https://www.claro.com.co/personas/legal-y-regulatorio/pqr/',
  },
  {
    name: 'Movistar',
    addressee: 'Colombia Telecomunicaciones S.A. ESP BIC (Tigo, antes Movistar)',
    logo: 'movistar.svg',
    note: 'Desde octubre de 2026 la marca es Tigo. La empresa prestadora sigue siendo Colombia Telecomunicaciones S.A. ESP BIC.',
    documents: [
      {
        title: 'Cómo radicar una PQR',
        about: 'Canales, datos que debes incluir y constancia.',
        url: 'https://atencion.movistar.com.co/legales/informacion-de-interes/como-radicar-una-pqr-o-una-solicitud-sobre-tu-informacion-personal.html',
      },
      {
        title: 'Contrato único de servicios',
        about: 'Modelo de contrato de Colombia Telecomunicaciones para servicios fijos y móviles.',
        url: 'https://mcprod.movistar.co/media/files/37709%20FO%20Contrato%20Unico%20Servicios%20Fijos%20Cotel.pdf',
      },
      {
        title: 'Protección al usuario',
        about: 'Información legal, contratos e indicadores.',
        url: 'https://atencion.movistar.com.co/legales/proteccion-al-usuario.html',
      },
      {
        title: 'Movistar ahora es Tigo',
        about: 'Qué cambia y qué sigue igual para los clientes.',
        url: 'https://www.movistar.com.co/movistar-ahora-es-tigo',
      },
    ],
    guide:
      'Desde octubre de 2026 Movistar opera con la marca Tigo; la empresa prestadora sigue siendo Colombia Telecomunicaciones S.A. ESP BIC. Consulta los medios de radicación oficiales y presenta la PQR de internet hogar. Informa identificación, dirección de notificación y hechos. Guarda constancia y CUN cuando corresponda.',
    url: 'https://atencion.movistar.com.co/legales/informacion-de-interes/como-radicar-una-pqr-o-una-solicitud-sobre-tu-informacion-personal.html',
  },
  {
    name: 'ETB',
    logo: 'etb.svg',
    documents: [
      {
        title: 'Guía de PQR',
        about: 'Cómo presentar la PQR, los plazos de respuesta y los recursos.',
        url: 'https://etb.com/info-regulatoria/doc/modulo_e_procedimiento_y_tramite_de_pqr_.pdf',
      },
      {
        title: 'Formato para presentar una PQR',
        about: 'Formulario de ETB para llenar e imprimir.',
        url: 'https://etb.com/info-regulatoria/doc/2022-05-27-FORMATO-PARA-PRESENTAR-PQR-V7.pdf',
      },
      {
        title: 'Modelos de contrato',
        about: 'Contratos publicados por fecha y servicio. Busca el de la época en que contrataste.',
        url: 'https://etb.com/info-regulatoria/contratos_opcion.aspx',
      },
      {
        title: 'Información regulatoria',
        about: 'Régimen de protección, indicadores y calidad ofrecida.',
        url: 'https://etb.com/info-regulatoria/home.aspx',
      },
    ],
    guide:
      'Completa el formulario oficial de PQR para tu servicio y conserva el comprobante de presentación y el CUN cuando corresponda.',
    url: 'https://etb.com/mietb/FormularioPQR.aspx',
  },
  {
    name: 'Somos',
    logo: 'somos.svg',
    note: 'No encontramos un modelo de contrato publicado en su sitio. Pídele una copia del tuyo.',
    documents: [
      {
        title: 'Procedimiento y trámite de PQR',
        about: 'Cómo presentar la PQR, los plazos de respuesta y los recursos.',
        url: 'https://www.somosinternet.com/legal/procedimiento-tramite-pqr',
      },
      {
        title: 'Factores que afectan la velocidad',
        about: 'Causas de lentitud que describe Somos.',
        url: 'https://www.somosinternet.com/legal/factores-velocidad-navegacion',
      },
      {
        title: 'Política de uso justo de la red',
        about: 'Prácticas de gestión de tráfico y condiciones de uso.',
        url: 'https://www.somosinternet.com/legal/politica-uso-justo-red',
      },
    ],
    guide:
      'En Servicios y Contacto, elige PQRs y completa el formulario. Adjunta el escrito y conserva la constancia y el CUN cuando corresponda.',
    url: 'https://www.somosinternet.com/legal/procedimiento-tramite-pqr',
  },
  {
    name: 'Otro',
    guide:
      'Escribe el nombre de tu operador. Busca su canal oficial de PQR en el contrato, factura o sitio oficial. Solicita constancia y CUN cuando corresponda.',
  },
]

export const documentsReviewed = '25 de diciembre de 2026'
export const commonDocuments: OfficialDocument[] = [
  {
    title: 'Resolución CRC 5050 de 2016',
    about: 'Régimen de protección de usuarios. La compensación está en el artículo 2.1.11.1 y el Anexo 2.1. Es un documento muy pesado: ábrelo con wifi.',
    url: 'https://normograma.crcom.gov.co/crc/compilacion/docs/resolucion_crc_5050_2016.htm',
  },
  {
    title: 'Superintendencia de Industria y Comercio',
    about: 'Autoridad que resuelve la apelación cuando procede.',
    url: 'https://sedeelectronica.sic.gov.co/',
  },
]

export const requests: string[] = [
  'Restablecer la continuidad del servicio de internet hogar e informar la causa de las interrupciones y las medidas correctivas.',
  'Verificar y aplicar la compensación por falta de disponibilidad que corresponda conforme al artículo 2.1.11.1 y al Anexo 2.1 de la Resolución CRC 5050 de 2016; informar los períodos, el cálculo y su reflejo en la facturación.',
  'Entregar constancia de radicación y asignar e informar el Código Único Numérico (CUN), cuando corresponda conforme a la regulación y las excepciones de la Circular Única de la SIC.',
  'Dejar constancia de las interrupciones reportadas, verificar el incumplimiento de la continuidad del servicio y comunicar por escrito los resultados de dicha verificación.',
]
