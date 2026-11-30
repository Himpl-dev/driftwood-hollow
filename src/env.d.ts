// Vite features used in the code (the project doesn't load vite/client types).
interface ImportMeta {
  glob(pattern: string, options?: { eager?: boolean; import?: string }): Record<string, any>;
  readonly env: Record<string, any>;
}
