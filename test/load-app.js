/* global URL */
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");

function fileForSpecifier(absPath) {
  const candidates = [
    absPath,
    `${absPath}.tsx`,
    `${absPath}.ts`,
    join(absPath, "index.ts"),
    join(absPath, "index.tsx"),
  ];
  return candidates.find((candidate) => existsSync(candidate));
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("~/")) {
      const file = fileForSpecifier(join(rootDir, "app", specifier.slice(2)));
      if (!file) {
        throw new Error(`Cannot resolve ${specifier}`);
      }
      return {
        url: pathToFileURL(file).href,
        shortCircuit: true,
      };
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.endsWith(".ts") && !url.endsWith(".tsx")) {
      return nextLoad(url, context);
    }
    const source = readFileSync(new URL(url), "utf8");
    const { outputText } = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.ESNext,
        target: ts.ScriptTarget.ES2022,
        jsx: ts.JsxEmit.ReactJSX,
      },
      fileName: new URL(url).pathname,
    });
    return {
      format: "module",
      source: outputText,
      shortCircuit: true,
    };
  },
});

export async function loadAppModule(relativePath) {
  const file = fileForSpecifier(join(rootDir, relativePath));
  if (!file) {
    throw new Error(`Cannot load ${relativePath}`);
  }
  return import(pathToFileURL(file).href);
}
