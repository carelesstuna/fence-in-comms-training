/**
 * Der Inhaltsindex als JSON: Der Build (scripts/content-plugin.ts) baut und prüft ihn einmal und legt ihn als JSON in
 * die App; beim Start wird er nur noch eingelesen (`JSON.parse`, Maps neu aufgebaut) – ohne YAML, Schemas und
 * Querverweise.
 */
import type { ContentError, ContentIndex } from './index'

/** Felder des Index, die eine Map sind; im JSON stehen sie als Liste von [Schlüssel, Wert]. */
const MAP_FIELDS = [
  'lessons',
  'hangar',
  'topics',
  'drills',
  'exchanges',
  'scenarios',
  'maps',
  'roles',
] as const
type MapField = (typeof MAP_FIELDS)[number]
type MapValue<M> = M extends Map<string, infer V> ? V : never

/** `modules` fehlt: Die Module sind dieselben Objekte wie `curriculum.modules` und werden daraus neu verknüpft. */
export type SerializedIndex = Omit<ContentIndex, MapField | 'modules'> & {
  [K in MapField]: [string, MapValue<ContentIndex[K]>][]
}

/** Was der Build in die App legt: der Index (bei Fehlern null) und die Fehlerliste (nur im Dev-Server nicht leer). */
export interface CompiledContent {
  index: SerializedIndex | null
  errors: ContentError[]
}

// Jede Map im Index muss in MAP_FIELDS stehen (oder `modules` sein) – sonst würde sie im JSON zu {}
type MapFieldsOf<T> = { [K in keyof T]: T[K] extends Map<string, unknown> ? K : never }[keyof T]
const allMapsCovered: Exclude<MapFieldsOf<ContentIndex>, MapField | 'modules'> extends never
  ? true
  : never = true
void allMapsCovered

export function serializeIndex(index: ContentIndex): SerializedIndex {
  const out: Record<string, unknown> = { ...index }
  delete out.modules
  for (const field of MAP_FIELDS) out[field] = [...index[field]]
  return out as unknown as SerializedIndex
}

export function deserializeIndex(data: SerializedIndex): ContentIndex {
  const out: Record<string, unknown> = { ...data }
  for (const field of MAP_FIELDS) out[field] = new Map(data[field] as [string, unknown][])
  out.modules = new Map(data.curriculum.modules.map((m) => [m.id, m]))
  return out as unknown as ContentIndex
}
