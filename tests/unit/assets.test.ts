import {createHash} from "node:crypto";
import {existsSync, readFileSync, readdirSync} from "node:fs";
import {resolve} from "node:path";
import {expect, test} from "vitest";

// This baseline records the approved current checkout, not a historical or rights audit.
// Re-evaluate and explicitly update it only when an asset change is approved.
test("current checkout assets exist and match the versioned integrity baseline", () => {
  const manifestPath = resolve("tests/fixtures/assets-manifest.json");
  expect(existsSync(manifestPath), "Asset manifest must ship with the project").toBe(true);
  const manifest: {path: string; bytes: number; sha256: string}[] =
    JSON.parse(readFileSync(manifestPath, "utf8"));
  expect(manifest.length).toBeGreaterThan(0);
  expect(new Set(manifest.map((asset) => asset.path)).size).toBe(manifest.length);
  function collect(directory: string): string[] {
    return readdirSync(resolve("public", directory), {withFileTypes: true}).flatMap((entry) => {
      const name = `${directory}/${entry.name}`;
      if (entry.isDirectory()) return collect(name);
      if (!entry.isFile()) throw new Error(`Unexpected non-file asset: ${name}`);
      return [name];
    });
  }
  expect(collect("assets").sort()).toEqual(manifest.map((asset) => asset.path).sort());

  for (const asset of manifest) {
    expect(asset.path).toMatch(/^assets\//);
    expect(asset.path).not.toContain("..");
    const path = resolve("public", asset.path);
    expect(existsSync(path), asset.path).toBe(true);
    const bytes = readFileSync(path);
    expect(bytes.length, asset.path).toBe(asset.bytes);
    expect(createHash("sha256").update(bytes).digest("hex"), asset.path).toBe(asset.sha256);
  }
});
