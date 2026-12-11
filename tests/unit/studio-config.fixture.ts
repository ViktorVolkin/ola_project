import { createElement as studioCreateElement } from "react";
import { readFileSync } from "node:fs";
import { dirname, resolve, relative, isAbsolute } from "node:path";
import { runInNewContext } from "node:vm";
import ts from "typescript";

export type StudioField = {
  name: string;
  type: string;
  fields?: StudioField[];
  of?: StudioField[];
  group?: string;
};

export type StudioConfig = {
  schema: { types: StudioField[] };
  legacyTypes?: StudioField[];
  document: { singletons: string[] };
  plugins: Array<{ structure?: (S: unknown) => unknown }>;
};

const identity = <T>(value: T): T => value;

const stubs: Record<string, unknown> = {
  react: { createElement: studioCreateElement },
  sanity: {
    defineConfig: identity,
    defineType: identity,
    defineField: identity,
    defineArrayMember: identity,
  },
  "sanity/structure": {
    structureTool: identity,
  },
  "sanity/presentation": {
    presentationTool: identity,
    defineLocations: identity,
  },
};

/**
 * Load the actual Studio configuration and its local modules.
 * No Studio runtime, network requests or environment-file loading.
 */
export function loadStudioConfig(): StudioConfig {
  const studioRoot = resolve("studio");
  const cache = new Map<string, Record<string, unknown>>();

  function load(file: string): Record<string, unknown> {
    const cached = cache.get(file);
    if (cached) return cached;

    const source = readFileSync(file, "utf8");
    if (file.endsWith(".json")) return {default: JSON.parse(source)};

    const { outputText } = ts.transpileModule(source, {
      // The fixture executes transpiled modules in a CommonJS VM, including .mjs sources.
      fileName: file.endsWith(".mjs") ? `${file.slice(0, -4)}.js` : file,
      compilerOptions: {
        allowJs: true,
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    });

    const loadedModule = {
      exports: {} as Record<string, unknown>,
    };

    cache.set(file, loadedModule.exports);

    runInNewContext(
      outputText,
      {
        module: loadedModule,
        exports: loadedModule.exports,
        require: (specifier: string): unknown => {
          if (Object.hasOwn(stubs, specifier)) {
            return stubs[specifier];
          }

          if (specifier.startsWith("./") || specifier.startsWith("../")) {
            const target = resolve(dirname(file), specifier);
            const path = relative(studioRoot, target);

            if (path.startsWith("..") || isAbsolute(path)) {
              throw Error(`Import outside Studio: ${specifier}`);
            }

            return load(target);
          }

          throw Error(`Unsupported Studio import: ${specifier}`);
        },
        process: { env: {} },
        URL,
      },
      { filename: file },
    );

    cache.set(file, loadedModule.exports);
    return loadedModule.exports;
  }

  const config = load(resolve(studioRoot, "sanity.config.js")).default as StudioConfig | undefined;

  if (
    !config ||
    !Array.isArray(config.schema?.types) ||
    !Array.isArray(config.document?.singletons) ||
    !Array.isArray(config.plugins)
  ) {
    throw Error("Invalid Studio fixture configuration");
  }

  const legacyTypes = ["home", "about", "weddings", "contact"].map(page =>
    load(resolve(studioRoot, `schemaTypes/pages/${page}Page.js`))[`${page}LegacyDefinition`] as StudioField);
  return {...config, legacyTypes};
}

export const studioConfig = loadStudioConfig();
