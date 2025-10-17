# Manejo estandarizado de respuestas en NestJS

Este proyecto utiliza una estrategia global para unificar la estructura de las respuestas de la API, tanto en casos exitosos como en errores. Esto se logra mediante el uso de:

- Un **Interceptor global** para formatear respuestas exitosas.
- Un **Filtro global de excepciones** para capturar y transformar errores.

---

## Configuración global (`main.ts`)

```ts
app.useGlobalInterceptors(new ResponseInterceptor());
app.useGlobalFilters(new AllExceptionsFilter());
```

---

## Interceptor de respuestas: `ResponseInterceptor`

Este interceptor transforma todas las respuestas exitosas de los controladores para devolver el siguiente formato unificado:

### Formato de éxito:
```json
{
  "status": true,
  "data": { ... },
  "timestamp": "2025-07-22T17:00:45.123Z"
}
```

### Formato con paginación (si aplica):
```json
{
  "status": true,
  "data": [ ... ],
  "meta": {
    "total": 50,
    "page": 1,
    "limit": 10,
    "totalPages": 5
  },
  "timestamp": "2025-07-22T17:00:45.123Z"
}
```

El interceptor detecta si el servicio devuelve una estructura `{ data, meta }` y la mantiene. De lo contrario, lo envuelve como `{ status: true, data: ... }`. En ambos casos, se agrega automáticamente un campo `timestamp` con la hora exacta de la respuesta.

---

## Filtro global de errores: `AllExceptionsFilter`

Este filtro captura cualquier excepción lanzada por los controladores o servicios (como `NotFoundException`, `BadRequestException`, `QueryFailedError`, etc.) y transforma la respuesta a un formato unificado de error:

### Formato de error:
```json
{
  "status": false,
  "message": "Entidad no encontrada",
  "timestamp": "2025-07-22T17:00:45.123Z"
}
```

Extrae el mensaje del error (`exception.message` o `exception.getResponse()`) y lo traduce si aplica. También agrega el campo `timestamp` para facilitar el seguimiento temporal.

---

## Beneficios de esta estrategia

- **Consistencia**: Todas las respuestas siguen el mismo formato (`status + data` o `status + message`), incluyendo un `timestamp`.
- **Simplicidad en el Frontend**: El cliente puede hacer siempre:
  ```js
  if (response.status) {
    // usar response.data
  } else {
    // mostrar response.message
  }
  ```
- **Compatibilidad con paginación**: Se incluye el bloque `meta` para facilitar la visualización de tablas paginadas o scroll infinito.
- **Trazabilidad**: El `timestamp` permite relacionar respuestas con logs del backend, analizar tiempos de respuesta o validar si un dato está desactualizado.

---