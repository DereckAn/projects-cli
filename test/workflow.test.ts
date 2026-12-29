import { expect, test } from "bun:test";
import matter from "gray-matter";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { generateWorkflow } from "../src/generators/workflow.js";

const { data } = matter(`---\n${generateWorkflow()}\n---\n`);
const steps: any[] = data.jobs.sync.steps;

test("reads the metadata, whatever the text holds", async () => {
  const dir = mkdtempSync(join(tmpdir(), "da-proj-"));
  const text = "# Don't break\n\nEOF\n`id` $(exit 1) $HOME\n";
  writeFileSync(join(dir, ".project-metadata.mdx"), `---\ntitle: It's mine\n---\n${text}`);
  // The step installs gray-matter; the test uses the copy that's already here
  const script = steps
    .find((s) => s.id === "metadata")
    .run.replace("bun install gray-matter", "")
    .replace("'gray-matter'", `'${require.resolve("gray-matter")}'`);
  const env = {
    ...process.env,
    GITHUB_OUTPUT: join(dir, "output"),
    GITHUB_REPOSITORY: "me/app",
    GITHUB_SHA: "abc",
  };
  const run = Bun.spawn(["bash", "-e", "-c", script], { cwd: dir, env, stdout: "ignore", stderr: "pipe" });
  expect([await run.exited, await new Response(run.stderr).text()]).toEqual([0, ""]);
  const [start, json, end] = readFileSync(join(dir, "output"), "utf-8").split("\n");
  expect([start, end]).toEqual(["data<<EOF", "EOF"]);
  expect(JSON.parse(json!)).toMatchObject({
    metadata: { title: "It's mine", repository: { owner: "me", name: "app", url: "https://github.com/me/app" } },
    markdown: text,
  });
  rmSync(dir, { recursive: true });
});

test("sends the project text as it is, without running any of it", async () => {
  // GitHub pastes ${{ }} into the script before the shell reads it
  for (const step of steps) expect(step.run ?? "").not.toContain("${{");

  // Without the secrets these don't run, and the notice does
  const conditions = Object.fromEntries(steps.map((s) => [s.name, s.if]));
  expect(conditions["Skip without secrets"]).toBe("env.HAS_SECRETS != 'true'");
  expect(conditions["Notify Portfolio"]).toBe("env.HAS_SECRETS == 'true'");
  expect(conditions["Create deployment badge"]).toBe("env.HAS_SECRETS == 'true'");

  const notify = steps.find((s) => s.name === "Notify Portfolio");
  const metadata = JSON.stringify({ markdown: `it's "here" $(exit 1) \`id\` $HOME \\n ñ` });
  let received = "";
  const server = Bun.serve({
    port: 0,
    async fetch(req) {
      received = await req.text();
      return new Response("ok");
    },
  });
  const env = {
    ...process.env,
    PORTFOLIO_API_URL: `http://localhost:${server.port}`,
    PORTFOLIO_API_KEY: "key",
    METADATA: metadata,
  };
  expect(Object.keys(notify.env).every((name) => name in env)).toBe(true);
  const run = Bun.spawn(["bash", "-e", "-c", notify.run], { env, stdout: "ignore", stderr: "ignore" });
  expect(await run.exited).toBe(0);
  server.stop(true);
  expect(received).toBe(metadata);
});

test("fails when the portfolio doesn't take the data", async () => {
  const { run } = steps.find((s) => s.name === "Notify Portfolio");
  const sync = async (status: number) => {
    const headers = { Location: "/elsewhere" };
    const server = Bun.serve({ port: 0, fetch: () => new Response("answer", { status, headers }) });
    const env = { ...process.env, PORTFOLIO_API_URL: `http://localhost:${server.port}`, PORTFOLIO_API_KEY: "key", METADATA: "{}" };
    const step = Bun.spawn(["bash", "-e", "-c", run], { env, stdout: "pipe", stderr: "ignore" });
    const out = await new Response(step.stdout).text();
    server.stop(true);
    return { code: await step.exited, out };
  };
  expect((await sync(200)).code).toBe(0);
  for (const status of [308, 401, 404]) {
    const { code, out } = await sync(status);
    expect(code).toBe(1);
    expect(out).toContain(`(HTTP ${status})`);
  }
});
