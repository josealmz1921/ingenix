# Ingenix · Sitio y administración

La portada usa el módulo autocontenido [`src/page-builder/`](src/page-builder/README.md). El administrador se adaptó desde Holística, manteniendo el contenido y la identidad de Ingenix y separando interfaz, autorización de servidor y persistencia.

- Página actual: `app/(site)/page.tsx`.
- Contenido de Ingenix: `src/content/home.ts` y `src/content/site.ts`.
- Módulo trasladable: `src/page-builder/` completo, sin copiar datos ni imágenes de clientes.
- Comprobación del módulo: `npm run test:page-builder`.

El administrador incluye acceso por Firebase, claim `admin: true`, constructor visual, servicios, proyectos, categorías, blog y perfil de empresa. Solo los datos publicados llegan al sitio; sin configuración o publicación válida, la portada conserva su contenido original. No se incluyen credenciales ni datos de Flor de luna.

- Acceso: `/login`. Administración: `/dashboard`.
- Configuración, arquitectura y límites: [Administración](docs/admin.md).
- CI y producción automática al hacer merge a `master`: [GitHub Actions y Vercel](docs/ci-cd.md).
- Copia **los nombres de variables** de `.env.example` y configura tus propios proveedores. No copies secretos de otro proyecto.
- Requiere Node.js 22 o posterior. Pruebas: `npm run test:page-builder`, `npm run test:security`; reglas únicamente en emulador (`docs/admin.md`).

Las rutas antiguas de componentes extraídos son reexportaciones de compatibilidad. Los ejemplos genéricos de componentes que aparecen más abajo no describen APIs adicionales ya implementadas.

## Analítica del sitio público

Define `NEXT_PUBLIC_GTM_ID=GTM-…` antes de compilar (o en `.env.local` para desarrollo). Sin un ID válido no se carga GTM ni se emiten eventos. El login, el dashboard y la vista previa quedan excluidos.

El banner **Cookies de analítica** se muestra cuando hay un ID válido y el visitante no ha elegido. Hasta aceptar, el sitio no carga GTM ni guarda eventos pendientes. Al aceptar emite la primera vista de la página actual. **Preferencias de cookies** en el pie de página permite cambiar la elección; al retirar el permiso con el contenedor cargado, el sitio recarga la página con GTM desactivado. No instales etiquetas de Analytics fuera de esta integración.

| Evento de `dataLayer` | Parámetros |
| --- | --- |
| `page_view` | `page_path`, `page_location` (sin query ni hash), `page_type` y, en fichas, `content_type`, `content_id`. |
| `content_select` | `content_type`, `content_id`, `source` (`home` o `listing`). |
| `content_view` | `content_type`, `content_id`, `category_id` si está asignada. |
| `project_site_click` | `content_type`, `content_id` sin la URL externa. |
| `contact_click` | `channel` (`whatsapp`, `email`, `phone`), `placement` (`home_contact`, `footer`, `detail`) y, en fichas, `content_type`, `content_id`. |

Si usas GA4, configura disparadores de **Evento personalizado** en GTM para estos nombres y variables de capa de datos para sus parámetros. Desactiva el `page_view` automático de la etiqueta de Google (`send_page_view: false`) y el seguimiento de vistas por cambios del historial en la medición mejorada, para que solo se envíe el `page_view` explícito. No actives la captura automática de enlaces salientes ni envíes el URL de clic: podría incluir un teléfono o mensaje. Configura el consentimiento que corresponda antes de publicar el contenedor.

Prueba primero en una ventana privada: al rechazar la analítica no debe haber solicitudes a GTM/GA4; al aceptar debe aparecer una sola vista de la página actual. En Tag Assistant y GA4 DebugView, comprueba luego la navegación entre fichas, la paginación y el botón Atrás. Una ficha válida debe generar un `page_view` y un `content_view`; `content_select` solo aparece al pulsar el enlace desde la portada o un listado. Verifica que los parámetros de una ficha no se arrastren a la siguiente página sin ficha.

Proyecto creado con [Next.js](https://nextjs.org) y `create-next-app`.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can edit the homepage in `app/(site)/page.tsx` and its content in `src/content/home.ts`.

This project uses `next/font` to load Asap and DM Sans. The portable module inherits or accepts the host project's fonts.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

# Component Generator — React / Next.js

Guía rápida para crear componentes reutilizables en el proyecto.

## 1. Requisitos

Ejecuta los comandos desde la **raíz del proyecto**, es decir, la carpeta que contiene `package.json`.

Verifica:

```bash
pwd
```

y confirma que existe:

```text
package.json
```

---

## 2. Generar un componente

El proyecto utiliza `generate-react-cli` para acelerar la creación de componentes.

Comando:

```bash
npx generate-react-cli component NombreDelComponente
```

Ejemplo:

```bash
npx generate-react-cli component Button
```

> Importante: no uses `npx generate-react component Button`. El comando correcto incluye `generate-react-cli`.

---

## 3. Archivos generados

Dependiendo del template configurado, el generator puede crear una estructura similar a:

```text
Button/
├── Button.tsx
├── Button.module.css
├── Button.test.tsx
├── Button.stories.tsx
├── Button.types.ts
└── index.ts
```

El archivo `index.ts` sirve como punto de entrada del componente.

Ejemplo:

```ts
export { Button } from './Button';
export type { ButtonProps } from './Button.types';
```

Esto permite importar el componente de forma limpia:

```tsx
import { Button } from '@/components/ui/Button';
```

en lugar de:

```tsx
import { Button } from '@/components/ui/Button/Button';
```

---

## 4. Convención de carpetas

Los componentes reutilizables deben organizarse por responsabilidad.

### UI

Componentes visuales y reutilizables:

```text
components/
└── ui/
    ├── Button/
    ├── Card/
    ├── Progress/
    └── Badge/
```

### Layout

Componentes relacionados con estructura y distribución:

```text
components/
└── layout/
    ├── Section/
    ├── Container/
    └── Grid/
```

### Secciones

Componentes que representan una composición específica de una página:

```text
components/
└── sections/
    ├── Hero/
    ├── Services/
    └── Contact/
```

Las secciones pueden utilizar componentes de `ui` y `layout`, pero los componentes de `ui` deben mantenerse independientes del contenido específico de una página.

---

## 5. Regla principal: reutilización

Evita crear componentes demasiado específicos cuando la estructura puede ser genérica.

### Evitar

```text
EngineeringCapabilitiesCard/
ServicesForSmallBusinessesCard/
```

Si visualmente cumplen la misma función, utiliza un componente genérico:

```text
Card/
```

y cambia su contenido mediante props.

Ejemplo:

```tsx
<Card>
  <h3>Code Quality</h3>
  <p>Readable and maintainable code.</p>
</Card>
```

El mismo componente puede utilizarse para:

```tsx
<Card>
  <h3>Web Development</h3>
  <p>Modern websites for your business.</p>
</Card>
```

---

## 6. Variantes

Cuando un componente tiene diferentes estilos visuales, utiliza variantes en lugar de crear componentes separados.

Ejemplo:

```tsx
<Card variant="default" />
<Card variant="outlined" />
<Card variant="glass" />
<Card variant="interactive" />
```

Esto mantiene una API consistente y evita duplicación.

---

## 7. Componentes compuestos

Para componentes más complejos se puede utilizar composición.

Ejemplo:

```tsx
<Card>
  <Card.Header>
    ...
  </Card.Header>

  <Card.Body>
    ...
  </Card.Body>

  <Card.Footer>
    ...
  </Card.Footer>
</Card>
```

Esto permite reutilizar la estructura sin acoplarla a un tipo concreto de contenido.

---

## 8. Datos separados de la UI

Cuando una sección contiene varias cards, elementos de navegación o contenido repetitivo, mantener los datos en archivos separados.

Ejemplo:

```text
src/
├── components/
├── data/
│   ├── solutions.ts
│   ├── industries.ts
│   └── capabilities.ts
└── app/
```

Ejemplo:

```ts
export const solutions = [
  {
    title: 'Aplicaciones móviles',
    description: 'Apps para Android y iOS.',
  },
  {
    title: 'Páginas web',
    description: 'Sitios rápidos y modernos.',
  },
];
```

Y en el componente:

```tsx
{solutions.map((solution) => (
  <Card key={solution.title}>
    <h3>{solution.title}</h3>
    <p>{solution.description}</p>
  </Card>
))}
```

No repetir manualmente el mismo bloque de JSX.

---

## 9. Crear componentes de layout

Para estructuras repetitivas utiliza componentes genéricos.

Ejemplo:

```tsx
<Section>
  <SectionHeader
    title="Our Services"
    description="Solutions for your business."
  />

  <Grid columns={3}>
    ...
  </Grid>
</Section>
```

En lugar de repetir:

```tsx
<section>
  <div className="container">
    ...
  </div>
</section>
```

en cada página.

---

## 10. CSS Modules

Los componentes deben utilizar CSS Modules cuando necesiten estilos propios.

Ejemplo:

```tsx
import styles from './Button.module.css';

export function Button() {
  return (
    <button className={styles.button}>
      Button
    </button>
  );
}
```

Archivo:

```text
Button.module.css
```

Evitar estilos globales salvo que sean realmente globales.

---

## 11. TypeScript

Las props deben estar tipadas.

Preferiblemente:

```text
Button/
├── Button.tsx
├── Button.types.ts
└── index.ts
```

Ejemplo:

```ts
export interface ButtonProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  disabled?: boolean;
}
```

Y:

```tsx
import type { ButtonProps } from './Button.types';

export function Button({
  children,
  variant = 'primary',
  disabled = false,
}: ButtonProps) {
  // ...
}
```

---

## 12. Checklist antes de crear un componente

Antes de crear un componente nuevo, revisar:

- [ ] ¿Ya existe un componente que haga algo parecido?
- [ ] ¿Puede resolverse mediante una variante?
- [ ] ¿El componente está demasiado ligado a una página específica?
- [ ] ¿Sus datos deberían estar en `data/`?
- [ ] ¿Las props están correctamente tipadas?
- [ ] ¿Utiliza CSS Module si necesita estilos propios?
- [ ] ¿Tiene `index.ts`?
- [ ] ¿Puede reutilizarse en otro proyecto?

---

## 13. Ejemplos rápidos

### Crear Button

```bash
npx generate-react-cli component Button
```

### Crear Card

```bash
npx generate-react-cli component Card
```

### Crear Grid

```bash
npx generate-react-cli component Grid
```

### Crear Section

```bash
npx generate-react-cli component Section
```

### Crear un componente de sección

```bash
npx generate-react-cli component Services
```

Después revisar si realmente debe vivir en `sections/` o si puede convertirse en una composición de componentes genéricos.

---

## 14. Filosofía del proyecto

La arquitectura debe seguir esta idea:

```text
Componentes pequeños
        ↓
Componentes reutilizables
        ↓
Composición
        ↓
Secciones
        ↓
Páginas
```

No construir cada página como un conjunto de componentes únicos.

La meta es poder reutilizar la misma base para diferentes proyectos cambiando principalmente:

- contenido
- imágenes
- variantes
- configuración
- datos

sin tener que reconstruir la UI desde cero.

---

## 15. Estructura actual

```text
app/                           # Rutas y SEO, en la raíz
src/
├── page-builder/              # Unidad trasladable a holistica
│   ├── components/
│   │   ├── ui/                # Button, Card, TextBlock
│   │   ├── layout/            # Grid, Section
│   │   └── blocks/            # Hero, Banner
│   ├── renderer/
│   ├── registry/
│   ├── schemas/
│   ├── types/
│   ├── styles/
│   ├── examples/
│   ├── editor.ts
│   └── index.ts
├── content/                   # Datos propios de Ingenix
├── components/                # Header/Footer, legacy y compatibilidad
├── features/page-builder/     # Reexportaciones de compatibilidad
└── hooks/
public/img/                    # Imágenes del sitio, fuera del módulo
tests/page-builder.test.mjs
```

## Comando principal

Siempre que necesites crear un componente:

```bash
npx generate-react-cli component NombreDelComponente
```

Ejemplo:

```bash
npx generate-react-cli component Testimonial
```

Después mueve el componente a la categoría correspondiente (`ui`, `layout` o `sections`) si el generator no lo crea directamente ahí.
