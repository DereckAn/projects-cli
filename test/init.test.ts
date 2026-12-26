import { afterEach, beforeEach, expect, test } from "bun:test";
import matter from "gray-matter";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";

const CLI = join(import.meta.dir, "../src/index.ts");
let dir: string;

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "da-proj-"));
  Bun.spawnSync(["git", "init", "-q"], { cwd: dir });
});
afterEach(() => rmSync(dir, { recursive: true }));

function run(answers: unknown, args = ["--init", "--yes", "--from", "a.json"]) {
  writeFileSync(join(dir, "a.json"), JSON.stringify(answers));
  const out = Bun.spawnSync([process.execPath, CLI, ...args], { cwd: dir, stdin: "ignore" });
  return { code: out.exitCode, stderr: out.stderr.toString() };
}
const metadataPath = () => join(dir, ".project-metadata.mdx");

const minimal = {
  title: 'My "best": app # 1',
  category: "Tools",
  type: "small",
  status: "active",
  technologies: ["C#", "key: value", "- dash"],
};

test("writes the files from the answers, whatever characters they hold", () => {
  const answers = { ...minimal, age: "+2 months", videos: [], modrinth: "my-mod" };
  expect(run(answers)).toEqual({ code: 0, stderr: "" });
  const { data, content } = matter(readFileSync(metadataPath(), "utf-8"));
  expect(data).toMatchObject({
    ...answers,
    images: { cover: "/proj-images/cover.png", gallery: [] },
  });
  expect(content).toContain(`# ${minimal.title}`);
  for (const file of [".project-schema.json", ".github/workflows/sync-portfolio.yml", "README.md", "proj-images/README.md", "proj-images/progress/.gitkeep"]) {
    expect(existsSync(join(dir, file))).toBe(true);
  }
  expect(readFileSync(join(dir, "proj-images/README.md"), "utf-8")).toContain("`YYYY-MM-DD-<slug>.webp`");
});

test("exits 2 naming every bad field and writes nothing", () => {
  const { code, stderr } = run({ ...minimal, title: undefined, status: "done", demo: 5 });
  expect(code).toBe(2);
  expect(stderr).toContain("missing field: title");
  expect(stderr).toContain("invalid field: status must be active, archived, in-progress");
  expect(stderr).toContain("invalid field: demo");
  expect(existsSync(metadataPath())).toBe(false);
  expect(run([]).code).toBe(2);
  expect(run(minimal, ["--init", "--yes"]).code).toBe(2);
  expect(run(minimal, ["--init", "--yes", "--from", "nope.json"]).code).toBe(2);
});

test("exits 1 and keeps metadata that already exists", () => {
  writeFileSync(metadataPath(), "mine");
  expect(run(minimal).code).toBe(1);
  expect(readFileSync(metadataPath(), "utf-8")).toBe("mine");
});
