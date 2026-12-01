# PetWay Admin

Fork inicial de `emv/app/Admin` (Vue 3, Vite y PrimeVue). Conserva los módulos y rutas originales para personalizarlos gradualmente.

## Desarrollo local

Iniciar primero `apps/backend` según su README. Después:

```sh
cd apps/admin
pnpm install --frozen-lockfile
cp .env.example .env
pnpm dev
```

Abrir `http://127.0.0.1:5174`. Vite envía `/api/` a `http://127.0.0.1:3001`; `VITE_BASE_URL_END_POINT` debe quedar en `/api/v1/` para ese flujo. El logo y título visibles son de PetWay. Las pantallas de negocio heredadas siguen presentes y muestran listas vacías hasta que se carguen datos propios.

Para verificar la compilación: `pnpm build`.

## Regla de filtros

En todas las pantallas del Admin, los filtros se abren con un botón **Filtrar** y se editan en un modal con **Limpiar filtros**, **Cancelar** y **Filtrar**. **Cancelar** descarta los cambios del modal sin buscar. La regla para futuras pantallas está en [AGENTS.md](AGENTS.md).
