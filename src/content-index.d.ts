/** Inhaltsindex aus dem Build (scripts/content-plugin.ts); Form siehe `CompiledContent` in core/content/serialize.ts. */
declare module 'virtual:content-index' {
  const compiled: { index: unknown; errors: { file: string; message: string }[] }
  export default compiled
}
