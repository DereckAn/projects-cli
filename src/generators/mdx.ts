import matter from "gray-matter";
import type { ProjectMetadata } from "../types/index.js";

// Generar el contenido del MDX
export function generateMDX(
  metadata: ProjectMetadata,
  content: string
): string {
  const today = new Date().toISOString().split("T")[0];
  // Sin campos vacíos: YAML no puede escribir undefined
  const frontmatter = Object.fromEntries(
    Object.entries({ ...metadata, lastUpdated: today }).filter(
      ([, value]) => value !== undefined && value !== null && value !== ""
    )
  );
  return matter.stringify(content, frontmatter);
}
