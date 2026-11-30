# CI/CD · GitHub Actions y Vercel

## Flujo

- Los pull requests hacia `master` ejecutan `.github/workflows/ci.yml`.
- CI comprueba ESLint, TypeScript, todas las pruebas unitarias, las reglas en el emulador de Firestore y el build de Next.js.
- Un push a `master` vuelve a ejecutar CI. También se admite ejecución manual y merge queue.
- Vercel conserva su integración Git: previews para ramas y producción automática para la rama de producción (`master` en este repositorio).
- Actions **no despliega**: no hay dobles despliegues, tokens de Vercel ni credenciales de producción en GitHub.

El workflow usa Node.js 24, como la configuración consultada de Vercel. Las actions están fijadas a commits y Firebase CLI a una versión exacta; actualízalos de forma revisada.

## Activación (configuración remota)

Agregar el workflow al repositorio no crea automáticamente las siguientes protecciones:

1. Publica los archivos mediante un pull request a `master` y comprueba la primera ejecución en **Actions → CI**.
2. En GitHub, **Settings → Rules → Rulesets**, protege `master`: exige pull request, el check **CI passed**, la rama actualizada antes del merge (o merge queue), y bloquea force pushes y borrado. Evita bypasses si necesitas garantizar que todo cambio se valide.
3. En Vercel, **Settings → Git**, verifica la conexión con `josealmz1921/ingenix` y que **Production Branch** sea `master`. Mantén activada la asignación automática de dominios.
4. Para que Vercel también espere las pruebas del commit de producción, agrega el check de GitHub **CI passed** en **Settings → Build and Deployment → Deployment Checks**, para Production. Selecciona el check de este workflow después de su primera ejecución. Si la función no está disponible en el plan, la protección de `master` sigue siendo necesaria: no permitas pushes directos ni bypasses.

**Importante:** Actions y Vercel corren de manera independiente. Sin Deployment Checks, Vercel no espera por sí solo el resultado de CI del push. Proteger `master` valida el PR antes del merge; Deployment Checks además bloquea la asignación del despliegue de producción hasta que pase el check del commit desplegado. No uses Force Promote para saltarlo.

Una vez activado, el uso habitual es: rama → pull request → CI correcto → merge a `master` → producción automática, sin aprobación manual del despliegue.

## Seguridad y pruebas locales

CI no lee `.env.local` ni descarga variables de Vercel. Las pruebas unitarias sustituyen los servicios externos; las reglas usan exclusivamente `demo-ingenix-security` en un emulador local. No se ejecutan migraciones, asignaciones de claims ni despliegues de reglas.

```bash
npm ci
npm run lint
npm run typecheck
npm run test:unit
npm run build
```

Para las reglas necesitas Java 21 o posterior:

```bash
npm exec --yes --package=firebase-tools@15.37.0 -- firebase emulators:exec --only firestore --project demo-ingenix-security --non-interactive "npm run test:rules"
```

`npm run test:unit` descubre los archivos `tests/*.test.cjs` y `tests/*.test.mjs`, salvo las reglas, que se ejecutan en su propio job. Las variables reales permanecen en Vercel para sus builds y runtime; el build de CI no es el artefacto de producción.
