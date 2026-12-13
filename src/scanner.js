
import fs from "node:fs";
import path from "node:path";

const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "build",
  "coverage",
  ".next",
  ".nuxt",
  "vendor"
]);

const SOURCE_EXTENSIONS = new Set([
  ".js", ".jsx", ".ts", ".tsx",
  ".mjs", ".cjs",
  ".py", ".java", ".cs",
  ".go", ".php", ".rb"
]);

export function scanProject(projectPath) {
  const root = path.resolve(projectPath);
  const packagePath = path.join(root, "package.json");

  let packageData = {};

  if (fs.existsSync(packagePath)) {
    packageData = JSON.parse(
      fs.readFileSync(packagePath, "utf8")
    );
  }

  const dependencies = Object.keys(
    packageData.dependencies || {}
  );

  const devDependencies = Object.keys(
    packageData.devDependencies || {}
  );

  const files = [];

  function walk(directory) {
    const entries = fs.readdirSync(directory, {
      withFileTypes: true
    });

    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;

      const fullPath = path.join(directory, entry.name);

      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) {
          walk(fullPath);
        }
        continue;
      }

      if (!SOURCE_EXTENSIONS.has(path.extname(entry.name))) {
        continue;
      }

      const content = fs.readFileSync(fullPath, "utf8");

      files.push({
        name: path.relative(root, fullPath),
        size: Buffer.byteLength(content, "utf8"),
        lines: content.split(/\r\n|\r|\n/).length,
        content
      });
    }
  }

  walk(root);

  const allContent = files
    .map(file => file.content)
    .join("\n");

  const scripts = packageData.scripts || {};

  const scriptContent = Object.values(scripts).join("\n");

  const potentiallyUnused = dependencies.filter(dep => {
    const escaped = dep.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const pattern = new RegExp(
      `(?:from\\s*|require\\s*\\(|import\\s*\\()\\s*["']${escaped}(?:/[^"']*)?["']`
    );

    return !pattern.test(allContent + "\n" + scriptContent);
  });

  return {
    projectName: packageData.name || path.basename(root),
    dependencies,
    devDependencies,
    potentiallyUnused,
    files,
    scripts: Object.keys(scripts)
  };
}
