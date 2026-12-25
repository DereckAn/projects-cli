import { readFile } from "fs/promises";
import type { ProjectMetadata } from "../types/index.js";

// Respuestas de --from que no se pueden usar. index.ts sale con código 2.
export class AnswersError extends Error {}

// Lee y valida las respuestas de --from: los mismos campos que el frontmatter.
// Los campos extra se conservan, igual que en el schema.
export async function readAnswers(path: string): Promise<ProjectMetadata> {
  let data: any;
  try {
    data = JSON.parse(await readFile(path, "utf-8"));
  } catch (error: any) {
    throw new AnswersError(`Can't read ${path}: ${error.message}`);
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new AnswersError(`${path} must contain a JSON object`);
  }

  const problems: string[] = [];
  const check = (field: string, value: any, ok: boolean, expected: string) => {
    if (value === undefined) problems.push(`missing field: ${field}`);
    else if (!ok) problems.push(`invalid field: ${field} must be ${expected}`);
  };
  const isText = (v: any) => typeof v === "string" && v.trim() !== "";
  const isList = (v: any) => Array.isArray(v) && v.every(isText);
  const oneOf = (field: string, values: string[]) =>
    check(field, data[field], values.includes(data[field]), values.join(", "));

  for (const field of ["title", "category"]) {
    check(field, data[field], isText(data[field]), "a non-empty string");
  }
  oneOf("type", ["featured", "small"]);
  oneOf("status", ["active", "archived", "in-progress"]);
  check("technologies", data.technologies, isList(data.technologies), "a list of strings");

  for (const field of ["age", "repository", "demo", "industry", "timeline"]) {
    check(field, data[field] ?? "", typeof (data[field] ?? "") === "string", "a string");
  }
  for (const field of ["videos", "details"]) {
    check(field, data[field] ?? [], isList(data[field] ?? []), "a list of strings");
  }
  const images = data.images ?? {};
  const cover = images.cover ?? "/proj-images/cover.png";
  const gallery = images.gallery ?? [];
  check("images.cover", cover, isText(cover), "a non-empty string");
  check("images.gallery", gallery, isList(gallery), "a list of strings");

  if (problems.length > 0) {
    throw new AnswersError(`${path}:\n  - ${problems.join("\n  - ")}`);
  }
  return { ...data, images: { cover, gallery } };
}
