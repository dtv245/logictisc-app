/** Mọi đường dẫn `/api/...` trong mã nguồn phải có trong hợp đồng OpenAPI đã chụp của backend. */
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";

const contract = JSON.parse(readFileSync("src/tests/fixtures/handoff/openapi.json", "utf8")) as { paths: Record<string, unknown> };
const known = Object.keys(contract.paths).map((path) => path.split("/"));
const isParam = (segment: string) => segment.includes("{");

/** `${id}` và `{id}` đều được coi là tham số và khớp với mọi đoạn. */
const inContract = (path: string) => {
  const segments = path.split("/");
  return known.some((candidate) => candidate.length === segments.length &&
    candidate.every((segment, index) => isParam(segment) || isParam(segments[index]!) || segment === segments[index]));
};

const sourceFiles = (readdirSync("src", { recursive: true }) as string[])
  .filter((file) => /\.tsx?$/.test(file) && !/\.test\.|^tests\/|\.generated\./.test(file));

const apiPaths = (source: string) => [...source
  .replace(/\/\*[\s\S]*?\*\//g, "")
  .replace(/^\s*\/\/.*$/gm, "")
  .matchAll(/(["'`])(\/api\/(?:(?!\1)[\s\S])*)\1/g)]
  .map((match) => match[2]!.replace(/\$\{(?:[^{}]|\{[^{}]*\})*\}/g, "{}").split("?")[0]!.replace(/\/$/, ""));

describe("API paths used by the frontend", () => {
  it("recognises a path that the backend does not have", () => {
    expect(inContract("/api/loads/{}/eta")).toBe(true);
    expect(inContract("/api/loads/{}/does-not-exist")).toBe(false);
  });

  it("only calls paths that exist in the backend contract", () => {
    const found = sourceFiles.flatMap((file) => apiPaths(readFileSync(`src/${file}`, "utf8")).map((path) => ({ file, path })));
    expect(found.length).toBeGreaterThan(100);
    expect(found.filter(({ path }) => !inContract(path))).toEqual([]);
  });
});
