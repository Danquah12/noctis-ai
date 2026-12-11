import { registerHooks } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const srcRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..", "src");

function resolveCandidate(filePath) {
  const tryPaths = [
    filePath,
    `${filePath}.ts`,
    `${filePath}.tsx`,
    `${filePath}.mts`,
    `${filePath}.mjs`,
    `${filePath}.js`,
    path.join(filePath, "index.ts"),
    path.join(filePath, "index.tsx"),
    path.join(filePath, "index.js"),
  ];
  for (const p of tryPaths) {
    if (fs.existsSync(p) && fs.statSync(p).isFile()) {
      return pathToFileURL(p).href;
    }
  }
  return null;
}

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = path.join(srcRoot, specifier.slice(2));
      const resolvedUrl = resolveCandidate(target);
      if (resolvedUrl) {
        return { url: resolvedUrl, shortCircuit: true };
      }
    }
    if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL?.startsWith("file:")) {
      const ext = path.extname(specifier);
      if (!ext) {
        const parentDir = path.dirname(new URL(context.parentURL).pathname.replace(/^\/([A-Za-z]:)/, "$1"));
        const target = path.resolve(parentDir, specifier);
        const resolvedUrl = resolveCandidate(target);
        if (resolvedUrl) {
          return { url: resolvedUrl, shortCircuit: true };
        }
      }
    }
    return nextResolve(specifier, context);
  },
});
