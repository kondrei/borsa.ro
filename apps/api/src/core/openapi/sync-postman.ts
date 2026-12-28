import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

interface OpenApiSchemaObject {
  readonly type?: string;
  readonly example?: unknown;
  readonly default?: unknown;
  readonly enum?: readonly unknown[];
  readonly format?: string;
  readonly properties?: Readonly<Record<string, OpenApiSchemaObject>>;
  readonly items?: OpenApiSchemaObject;
  readonly $ref?: string;
}

interface OpenApiOperation {
  readonly summary?: string;
  readonly tags?: readonly string[];
  readonly security?: readonly Readonly<Record<string, readonly string[]>>[];
  readonly requestBody?: {
    readonly content?: {
      readonly 'application/json'?: {
        readonly schema?: OpenApiSchemaObject;
      };
    };
  };
}

interface OpenApiDocument {
  readonly paths?: Readonly<Record<string, Readonly<Record<string, OpenApiOperation>>>>;
  readonly components?: {
    readonly schemas?: Readonly<Record<string, OpenApiSchemaObject>>;
  };
}

interface PostmanHeader {
  readonly key: string;
  readonly value: string;
}

interface PostmanEvent {
  readonly listen: 'prerequest' | 'test';
  readonly script: {
    readonly type: 'text/javascript';
    readonly exec: string[];
  };
}

interface PostmanRequest {
  readonly method: string;
  readonly header: PostmanHeader[];
  readonly body?: {
    readonly mode: 'raw';
    readonly raw: string;
  };
  readonly url: string;
}

interface PostmanItem {
  readonly name: string;
  readonly item?: PostmanItem[];
  readonly event?: PostmanEvent[];
  readonly request?: PostmanRequest;
}

interface PostmanCollection {
  readonly info: Record<string, unknown>;
  readonly variable?: readonly { readonly key: string; readonly value: string }[];
  readonly item: PostmanItem[];
}

const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'options']);
const KNOWN_LITERAL_PARAMS =
  /\/(google|facebook|weather|snow|road_prislop|stripe|netopia|euplatesc)(?=\/|$)/g;

function normalizeOpenApiPath(rawPath: string): string {
  return rawPath.replace(/\{[^}]+\}/g, ':param');
}

function normalizePostmanPath(rawUrl: string): string {
  const withoutBase = rawUrl.replace('{{baseUrl}}', '');
  const withoutQuery = withoutBase.split('?')[0] ?? withoutBase;
  return withoutQuery.replace(/\{\{[^}]+\}\}/g, ':param').replace(KNOWN_LITERAL_PARAMS, '/:param');
}

function resolveSchema(
  schema: OpenApiSchemaObject | undefined,
  components: Readonly<Record<string, OpenApiSchemaObject>>,
  depth: number,
): OpenApiSchemaObject | undefined {
  if (!schema || depth > 5) {
    return undefined;
  }
  if (schema.$ref && schema.$ref.startsWith('#/components/schemas/')) {
    const name = schema.$ref.slice('#/components/schemas/'.length);
    return resolveSchema(components[name], components, depth + 1);
  }
  return schema;
}

function buildSampleValue(
  schema: OpenApiSchemaObject | undefined,
  components: Readonly<Record<string, OpenApiSchemaObject>>,
  depth = 0,
): unknown {
  const resolved = resolveSchema(schema, components, depth);
  if (!resolved) {
    return {};
  }
  if (resolved.example !== undefined) {
    return resolved.example;
  }
  if (resolved.default !== undefined) {
    return resolved.default;
  }
  if (resolved.enum && resolved.enum.length > 0) {
    return resolved.enum[0];
  }
  if (resolved.type === 'object' || resolved.properties) {
    const obj: Record<string, unknown> = {};
    for (const [key, prop] of Object.entries(resolved.properties ?? {})) {
      obj[key] = buildSampleValue(prop, components, depth + 1);
    }
    return obj;
  }
  if (resolved.type === 'array') {
    return resolved.items ? [buildSampleValue(resolved.items, components, depth + 1)] : [];
  }
  if (resolved.type === 'integer' || resolved.type === 'number') {
    return 1;
  }
  if (resolved.type === 'boolean') {
    return true;
  }
  if (resolved.format === 'email') {
    return 'demo@borsa.ro';
  }
  if (resolved.format === 'date-time') {
    return '2027-01-01T10:00:00Z';
  }
  if (resolved.format === 'uri' || resolved.format === 'url') {
    return 'https://borsa.ro';
  }
  return 'sample';
}

function collectPostmanOps(items: readonly PostmanItem[], target: Set<string>): void {
  for (const entry of items) {
    if (entry.item) {
      collectPostmanOps(entry.item, target);
    }
    if (entry.request) {
      const method = entry.request.method.toUpperCase();
      const normalizedPath = normalizePostmanPath(entry.request.url);
      target.add(`${method} ${normalizedPath}`);
    }
  }
}

function findOrCreateTagFolder(collection: PostmanCollection, tag: string): PostmanItem {
  const lowerTag = tag.toLowerCase();
  const existing = collection.item.find(
    (folder) => Array.isArray(folder.item) && folder.name.toLowerCase().includes(lowerTag),
  );
  if (existing && existing.item) {
    return existing;
  }

  const nextIndex = String(collection.item.length + 1).padStart(2, '0');
  const created: PostmanItem = {
    name: `${nextIndex}. ${tag}`,
    item: [],
  };
  collection.item.push(created);
  return created;
}

function createPostmanRequestItem(
  method: string,
  openApiPath: string,
  operation: OpenApiOperation,
  components: Readonly<Record<string, OpenApiSchemaObject>>,
): PostmanItem {
  const upperMethod = method.toUpperCase();
  const postmanPath = openApiPath.replace(/\{([^}]+)\}/g, '{{$1}}');
  const headers: PostmanHeader[] = [];

  const bodySchema = operation.requestBody?.content?.['application/json']?.schema;
  const hasJsonBody =
    bodySchema !== undefined ||
    upperMethod === 'POST' ||
    upperMethod === 'PUT' ||
    upperMethod === 'PATCH';

  if (hasJsonBody && bodySchema !== undefined) {
    headers.push({ key: 'Content-Type', value: 'application/json' });
  }

  const requiresBearer = (operation.security ?? []).some((sec) => 'bearer' in sec);
  if (requiresBearer) {
    headers.push({ key: 'Authorization', value: 'Bearer {{adminToken}}' });
  }

  const request: PostmanRequest = {
    method: upperMethod,
    header: headers,
    ...(bodySchema !== undefined
      ? {
          body: {
            mode: 'raw',
            raw: JSON.stringify(buildSampleValue(bodySchema, components), null, 2),
          },
        }
      : {}),
    url: `{{baseUrl}}${postmanPath}`,
  };

  return {
    name: `${upperMethod} ${openApiPath}${operation.summary ? ` — ${operation.summary}` : ''}`,
    event: [
      {
        listen: 'test',
        script: {
          type: 'text/javascript',
          exec: [
            "pm.test('Status is 2xx', () => pm.expect(pm.response.code).to.be.within(200, 299));",
          ],
        },
      },
    ],
    request,
  };
}

async function syncPostman(): Promise<void> {
  const currentDir = path.dirname(fileURLToPath(import.meta.url));
  const repoRoot = path.resolve(currentDir, '../../../../..');
  const openApiPath = path.join(repoRoot, 'docs', 'openapi.json');
  const postmanPath = path.join(repoRoot, 'docs', 'borsa-ro.postman_collection.json');

  const openApiRaw = await readFile(openApiPath, 'utf8');
  const postmanRaw = await readFile(postmanPath, 'utf8');

  const openApi = JSON.parse(openApiRaw) as OpenApiDocument;
  const collection = JSON.parse(postmanRaw) as PostmanCollection;
  const components = openApi.components?.schemas ?? {};

  const existingPostmanOps = new Set<string>();
  collectPostmanOps(collection.item, existingPostmanOps);

  const openApiOps = new Set<string>();
  const addedOperations: string[] = [];

  for (const [routePath, methods] of Object.entries(openApi.paths ?? {})) {
    for (const [method, operation] of Object.entries(methods)) {
      if (!HTTP_METHODS.has(method.toLowerCase())) {
        continue;
      }
      const key = `${method.toUpperCase()} ${normalizeOpenApiPath(routePath)}`;
      openApiOps.add(key);

      if (!existingPostmanOps.has(key)) {
        const tag = operation.tags?.[0] ?? 'misc';
        const folder = findOrCreateTagFolder(collection, tag);
        folder.item?.push(createPostmanRequestItem(method, routePath, operation, components));
        existingPostmanOps.add(key);
        addedOperations.push(`${method.toUpperCase()} ${routePath}`);
      }
    }
  }

  const staleOperations = [...existingPostmanOps].filter((op) => !openApiOps.has(op));

  if (addedOperations.length > 0) {
    await writeFile(postmanPath, `${JSON.stringify(collection, null, 2)}\n`, 'utf8');
  }

  process.stdout.write(
    `${JSON.stringify({
      event: 'postman.synced',
      openapiCount: openApiOps.size,
      postmanCount: existingPostmanOps.size,
      addedCount: addedOperations.length,
      addedOperations,
      staleOperations,
    })}\n`,
  );
}

syncPostman().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : 'Unknown Postman sync failure';
  process.stderr.write(`${JSON.stringify({ event: 'postman.sync_failed', message })}\n`);
  process.exit(1);
});
