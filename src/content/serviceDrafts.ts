import { heading, list, paragraph } from './draftBlocks';
import type { RichBody } from './richBody';

type Draft = { title: string; description: string; body: RichBody };

function serviceBody(
  audience: string,
  scope: string[],
  delivery: string,
  steps: string,
  question: string,
  answer: string,
): RichBody {
  return {
    blocks: [
      heading('Para quién es'),
      paragraph(audience),
      heading('Qué puede incluir'),
      list(...scope),
      heading('Qué entregamos'),
      paragraph(delivery),
      heading('Cómo trabajamos'),
      paragraph(steps),
      heading('Pregunta frecuente'),
      { type: 'accordion', data: { title: question, content: answer } },
    ],
  };
}

const drafts = {
  web: {
    title: 'Sitios web corporativos',
    description: 'Sitios y páginas de aterrizaje que explican qué hace tu empresa y ayudan a tus visitantes a dar el siguiente paso.',
    body: serviceBody(
      'Para empresas que necesitan presentar sus servicios, renovar un sitio difícil de usar o lanzar una página para una campaña.',
      [
        'Estructura de páginas y navegación según la información que buscan tus clientes.',
        'Diseño adaptable a móviles y computadoras.',
        'Formularios o enlaces de contacto y configuración básica para buscadores.',
      ],
      'El sitio con las páginas y canales de contacto acordados. Si el proyecto incluye administración de contenido, definimos qué secciones podrá editar tu equipo.',
      'Primero definimos el objetivo del sitio y las páginas necesarias. Revisamos el diseño contigo, construimos el sitio y comprobamos la navegación y los formularios antes de publicarlo.',
      '¿Puedo conservar mi dominio?',
      'Sí, si tienes acceso a su administración. Revisamos cómo conectar el sitio sin cambiar el dominio que ya usan tus clientes.',
    ),
  },
  sistemas: {
    title: 'Sistemas y plataformas web',
    description: 'Aplicaciones web a medida para organizar información, dar seguimiento a procesos y facilitar el trabajo de tu equipo.',
    body: serviceBody(
      'Para equipos que coordinan una operación con hojas de cálculo, correos y herramientas separadas, y necesitan un sistema que refleje cómo trabajan.',
      [
        'Flujos de trabajo para registrar, consultar y actualizar información.',
        'Accesos por perfil según las tareas y permisos de cada usuario.',
        'Paneles, filtros, reportes o integraciones según el proceso.',
      ],
      'Una primera versión funcional con los flujos, perfiles y reportes acordados. Si hay datos existentes que importar, definimos su alcance por separado.',
      'Mapeamos un proceso real con tu equipo y priorizamos qué debe resolver la primera versión. Probamos los flujos con casos de trabajo antes de desplegar.',
      '¿Hay que sustituir todas mis herramientas?',
      'No. Primero revisamos cuáles conviene conservar y si sus APIs o exportaciones permiten conectarlas al nuevo sistema.',
    ),
  },
  apps: {
    title: 'Aplicaciones móviles',
    description: 'Aplicaciones para Android y iOS enfocadas en las tareas que tus usuarios necesitan resolver desde el teléfono.',
    body: serviceBody(
      'Para negocios que necesitan ofrecer un servicio desde el móvil o dar a su equipo una herramienta para trabajar fuera de la oficina.',
      [
        'Diseño de los recorridos principales, desde el acceso hasta las tareas frecuentes.',
        'Conexión con una API nueva o con los sistemas que tu empresa ya utiliza.',
        'Notificaciones, cámara u otras funciones del dispositivo cuando aporten valor.',
      ],
      'Una versión de la aplicación para las plataformas acordadas, con los recorridos principales probados. El apoyo para enviar la app a las tiendas se define en el alcance.',
      'Identificamos qué tareas tienen sentido en el móvil, revisamos un prototipo y probamos la aplicación en dispositivos representativos antes de preparar el lanzamiento.',
      '¿Conviene empezar con las dos plataformas?',
      'Depende de dónde estén tus usuarios y de las funciones que necesiten. Podemos priorizar una plataforma o planear ambas desde la primera versión.',
    ),
  },
  tiendas: {
    title: 'Tiendas online',
    description: 'Tiendas en línea con catálogo, carrito y proceso de compra configurado según tus productos y tu operación.',
    body: serviceBody(
      'Para marcas que quieren empezar a vender en línea o mejorar una tienda que ya cuenta con catálogo, pedidos y clientes.',
      [
        'Catálogo organizado por categorías, variantes, precios y disponibilidad.',
        'Carrito y configuración de métodos de pago compatibles con la plataforma elegida.',
        'Opciones de envío o recolección e integraciones operativas según el alcance.',
      ],
      'Una tienda configurada en Shopify u otra plataforma acordada, con el recorrido de compra probado. La carga o migración de productos depende del volumen y la calidad de los datos.',
      'Revisamos cómo vendes, cobras y entregas. Después configuramos el catálogo y probamos pedidos de principio a fin antes de abrir la tienda al público.',
      '¿El servicio incluye las comisiones y los planes de terceros?',
      'No. Los planes de plataforma y las comisiones de pago o envío dependen de los proveedores que elijas; se revisan antes de definir el alcance.',
    ),
  },
  integraciones: {
    title: 'Automatización e integraciones',
    description: 'Conectamos aplicaciones y automatizamos tareas repetitivas, con reglas claras para saber qué hacer cuando algo falla.',
    body: serviceBody(
      'Para equipos que capturan la misma información en varios sistemas, sincronizan datos manualmente o hacen seguimiento a tareas repetitivas.',
      [
        'Conexiones mediante APIs, notificaciones entre sistemas o archivos compatibles.',
        'Reglas para sincronizar registros, disparar avisos o transferir información.',
        'Registro de errores y reintentos o revisión manual cuando el proceso lo requiera.',
      ],
      'Un flujo probado que define qué datos se transfieren, cuándo se ejecuta y cómo revisar un fallo o una excepción.',
      'Identificamos el sistema que será la referencia para cada dato. Revisamos accesos y límites de los proveedores, y probamos con datos de ejemplo antes de activar el flujo.',
      '¿Se puede integrar cualquier herramienta?',
      'No siempre. Depende de los accesos, APIs y formatos que ofrezca cada proveedor. Primero comprobamos qué conexión es viable.',
    ),
  },
  evolucion: {
    title: 'Mantenimiento y evolución',
    description: 'Diagnóstico, correcciones y mejoras para sitios, aplicaciones y sistemas que ya están en operación.',
    body: serviceBody(
      'Para empresas que ya dependen de una aplicación y necesitan corregir fallos, actualizar su tecnología o añadir funciones sin reconstruir todo desde cero.',
      [
        'Diagnóstico de errores, dependencias antiguas y problemas de rendimiento.',
        'Actualizaciones, correcciones y mejoras priorizadas por impacto y esfuerzo.',
        'Pruebas de los recorridos afectados y revisión del despliegue según el proyecto.',
      ],
      'Un diagnóstico con prioridades o un conjunto de cambios probados, según lo acordado. Documentamos qué se cambió y qué queda pendiente.',
      'Revisamos el código y cómo se despliega. Acordamos el primer conjunto de cambios, lo probamos fuera de producción cuando hay un entorno disponible y definimos cómo liberarlo.',
      '¿Pueden trabajar sobre software hecho por otro equipo?',
      'Sí, si podemos revisar el código y los entornos necesarios. El diagnóstico inicial aclara qué se puede mantener y dónde conviene intervenir primero.',
    ),
  },
} satisfies Record<string, Draft>;

export function getServiceDraft(id: string): Draft | undefined {
  return Object.hasOwn(drafts, id) ? drafts[id as keyof typeof drafts] : undefined;
}
