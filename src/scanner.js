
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

function loadIgnorePatterns(root) {
  try {
    return fs.readFileSync(path.join(root, ".codeentropyignore"), "utf8")
      .split(/\r\n?|\n/)
      .map(line => line.trim())
      .filter(line => line && !line.startsWith("#"))
      .map(pattern => {
        const anchored = pattern.startsWith("/");
        const normalized = pattern.replace(/\\/g, "/").replace(/^\/|\/$/g, "");
        const hasSlash = normalized.includes("/");
        let expression = "^";

        for (let index = 0; index < normalized.length; index += 1) {
          const character = normalized[index];

          if (character === "*" && normalized[index + 1] === "*") {
            expression += ".*";
            index += 1;
          } else if (character === "*") {
            expression += "[^/]*";
          } else if (character === "?") {
            expression += "[^/]";
          } else {
            expression += character.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          }
        }

        try {
          return {
            anchored,
            hasSlash,
            expression: new RegExp(`${expression}$`)
          };
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  } catch {
    return [];
  }
}

function matchesIgnorePattern(relativePath, pattern) {
  const segments = relativePath.split("/");
  const candidates = pattern.hasSlash
    ? segments.map((_, index) => segments.slice(0, index + 1).join("/"))
    : pattern.anchored
      ? [segments[0]]
      : segments;

  return candidates.some(candidate => pattern.expression.test(
    pattern.hasSlash ? candidate : candidate.split("/").pop()
  ));
}

export function scanProject(projectPath) {
  const root = path.resolve(projectPath);
  const packagePath = path.join(root, "package.json");
  const ignorePatterns = loadIgnorePatterns(root);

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
      const relativePath = path.relative(root, fullPath)
        .split(path.sep)
        .join("/");

      if (ignorePatterns.some(pattern =>
        matchesIgnorePattern(relativePath, pattern)
      )) {
        continue;
      }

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
