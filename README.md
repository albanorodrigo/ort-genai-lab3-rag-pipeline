# Lic. Rodrigo Albano  
## Proyecto LAB3-RAG-Pipeline

## Índice

- [Índice](#índice)
- [Descripción](#descripción)
- [Instalación](#instalación)
- [Running the app](#running-the-app)
- [Enviorment](#enviorment)
- [Response Handling](./docs/response-handling.md)
- [Postman](#postman)

## Descripción

Proyecto basado en el framework [NestJS](https://github.com/nestjs/nest), orientado a experimentar con técnicas de **Retrieval-Augmented Generation (RAG)**.  
El sistema permite:
- Procesar archivos PDF y dividirlos en chunks configurables.
- Generar embeddings de texto con modelos de Hugging Face (por defecto `sentence-transformers/all-MiniLM-L6-v2`).
- Indexar los vectores en **Pinecone** para búsquedas semánticas.
- Consultar con un modelo **Qwen 3-4B Instruct** vía API de Hugging Face Inference.
- Analizar estrategias de chunking con diferentes tamaños y overlaps para optimizar precisión y contexto.

---

## Instalación

```bash
$ npm install --legacy-peer-deps
```

## Running the app

```bash
# watch mode
$ npm run start:dev
```

## Enviorment

```bash
NODE_ENV=development

PINECONE_API_KEY=...
PINECONE_INDEX=...
HUGGINGFACE_API_KEY=...

ALLOWED_ORIGIN=http://localhost:4200
API_PORT=3000
HOST_API=http://localhost:3000/api/v1
```

## Estrategias de Chunking

Se prueban tres configuraciones automáticas con `RecursiveCharacterTextSplitter`:

| Estrategia | Tamaño (chars) | Overlap | Uso recomendado |
|:--|:--|:--|:--|
| **Pequeños** | 250 | 15 % | Preguntas muy específicas |
| **Medianos** | 600 | 15 % | Balance entre precisión y contexto |
| **Grandes** | 1200 | 15 % | Documentos extensos o con tablas |

El benchmark imprime en consola:
- Cantidad de chunks generados  
- Tamaño promedio de cada chunk  
- Ejemplo de los dos primeros chunks (150 caracteres) para la estrategia “medianos”.

---

## Postman

En la carpeta `docs/` se incluye una colección de **Postman** (`.json`) con todos los endpoints de la API.  
Podés importarla directamente para realizar pruebas de ingesta y consulta de documentos.