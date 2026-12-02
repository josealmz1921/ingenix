import { heading, list, paragraph } from './draftBlocks';
import type { RichBody } from './richBody';

type Draft = {
  title: string;
  company: string;
  description: string;
  categoryLabel: string;
  body: RichBody;
};

const drafts = {
  nutriline: {
    title: 'Nutriline: plataforma de gestión nutricional',
    company: 'Nutriline',
    description: 'Plataforma web para profesionales de la nutrición que reúne la agenda, el expediente de cada paciente y la evaluación de sus consultas.',
    categoryLabel: 'Aplicación web · Nutrición',
    body: {
      blocks: [
        heading('El reto'),
        paragraph('Organizar en un mismo lugar la información que un profesional de la nutrición necesita antes, durante y después de una consulta: citas, datos del paciente e historial de evaluaciones.'),
        heading('La solución'),
        paragraph('Nutriline conecta la agenda con un directorio de pacientes y sus expedientes. Desde la ficha de cada paciente se puede consultar su historial o iniciar una nueva evaluación sin volver a capturar sus datos de identificación.'),
        heading('Qué incluye'),
        list(
          'Agenda para programar y consultar citas.',
          'Directorio con búsqueda y expedientes con historial de consultas.',
          'Evaluación guiada para registrar medidas, información bioquímica, recordatorio de 24 horas y hábitos.',
          'Menús organizados dentro del expediente de cada paciente.',
        ),
        heading('Qué cambia en el flujo de trabajo'),
        paragraph('Cada consulta queda vinculada al expediente que le corresponde, lo que facilita revisar evaluaciones anteriores antes de registrar una nueva.'),
      ],
    },
  },
  kaband: {
    title: 'Sistema de ventas e inventarios',
    company: 'Grupo Kaband',
    description: 'Plataforma web para gestionar ventas, cotizaciones, clientes e inventarios, con reportes y acceso desde computadoras y móviles.',
    categoryLabel: 'Aplicación web · Administración',
    body: {
      blocks: [
        heading('El reto'),
        paragraph('Reunir la operación comercial de Grupo Kaband en una sola herramienta: consultar productos, preparar cotizaciones y dar seguimiento a ventas y clientes.'),
        heading('La solución'),
        paragraph('Desarrollamos una plataforma web que concentra ventas, cotizaciones, clientes e inventario. Su interfaz se adapta a computadoras y móviles, de modo que el equipo puede consultar la información desde distintos dispositivos.'),
        heading('Qué incluye'),
        list(
          'Registro y consulta de ventas.',
          'Creación y seguimiento de cotizaciones.',
          'Catálogo de clientes y gestión de inventario.',
          'Reportes para consultar la información de la operación.',
        ),
        heading('Qué cambia en el flujo de trabajo'),
        paragraph('El equipo puede consultar el inventario mientras prepara una cotización y revisar las ventas desde el mismo sistema, sin cambiar de herramienta.'),
      ],
    },
  },
  bientasty: {
    title: 'Menú digital y pedidos por WhatsApp',
    company: 'BienTasty · Restaurante',
    description: 'Menú digital para explorar y personalizar productos, preparar pedidos por WhatsApp y administrar el catálogo desde un panel.',
    categoryLabel: 'Sitio web · Gastronomía',
    body: {
      blocks: [
        heading('El reto'),
        paragraph('Dar a los clientes una forma sencilla de explorar el menú, elegir sus opciones y enviar el pedido al restaurante sin salir del flujo que ya conocen: WhatsApp.'),
        heading('La solución'),
        paragraph('Creamos un menú digital que se puede consultar desde el celular. Los clientes navegan por categorías, buscan productos, eligen entre las variantes o extras disponibles y continúan el pedido por WhatsApp.'),
        heading('Qué incluye'),
        list(
          'Menú con buscador y filtros por categorías, subcategorías y etiquetas.',
          'Productos simples y configurables, con variantes y extras cuando corresponden.',
          'Enlace a WhatsApp para continuar el pedido con el restaurante.',
          'Panel para administrar productos, categorías, horarios y la información del negocio.',
        ),
        heading('Qué cambia en el flujo de trabajo'),
        paragraph('El restaurante puede actualizar el menú desde el panel sin volver a desplegar el sitio; los clientes consultan la oferta publicada antes de contactar al negocio.'),
      ],
    },
  },
} satisfies Record<string, Draft>;

export function getProjectDraft(id: string): Draft | undefined {
  return Object.hasOwn(drafts, id) ? drafts[id as keyof typeof drafts] : undefined;
}
