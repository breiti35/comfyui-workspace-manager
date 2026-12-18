/**
 * Resolve-Hook fuer Node's Testlauf.
 *
 * Der Anwendungscode importiert wie in Vite ueblich ohne Dateiendung
 * (`import { fetchApi } from "../Api"`). Node loest das von sich aus nicht auf,
 * weil es in ESM keine Endungs-Ergaenzung gibt. Dieser Hook haengt die
 * passende TypeScript-Endung an, sodass die ui/src-Module im Test ohne
 * Bundler ladbar sind.
 *
 * Der Load-Hook uebersetzt TypeScript mit dem esbuild aus ui/node_modules.
 * Node selbst kann nur Typannotationen entfernen; `enum` und `namespace`
 * brauchten den Schalter fuer "transform types", den es in Node 26 nicht
 * mehr gibt.
 */

import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const { transform } = createRequire(
  new URL("../../ui/package.json", import.meta.url),
)("esbuild");

const KANDIDATEN = [".ts", ".tsx", "/index.ts", "/index.tsx"];

export async function resolve(specifier, context, nextResolve) {
  const hatEndung = /\.(ts|tsx|js|mjs|cjs|json|css)$/.test(specifier);
  if (specifier.startsWith(".") && !hatEndung && context.parentURL) {
    for (const endung of KANDIDATEN) {
      const kandidat = new URL(specifier + endung, context.parentURL);
      if (existsSync(fileURLToPath(kandidat))) {
        return nextResolve(specifier + endung, context);
      }
    }
  }
  return nextResolve(specifier, context);
}

export async function load(url, context, nextLoad) {
  const pfad = url.split("?")[0];
  if (!/\.tsx?$/.test(pfad) || !url.startsWith("file:")) {
    return nextLoad(url, context);
  }
  const { code } = await transform(await readFile(fileURLToPath(pfad), "utf8"), {
    loader: pfad.endsWith("x") ? "tsx" : "ts",
    format: "esm",
    target: "es2022",
    jsx: "automatic",
    sourcemap: "inline",
    sourcefile: fileURLToPath(pfad),
  });
  return { format: "module", source: code, shortCircuit: true };
}
