import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { analyzeProject } from "../src/analyzer.js";
import { scanProject } from "../src/scanner.js";

function withProject(run) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "code-entropy-"));

  try {
    run(root);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

function writeFile(root, relativePath, content = "const value = true;\n") {
  const fullPath = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content);
}

function fileNames(root) {
  return scanProject(root).files.map(file => file.name).sort();
}

test("ignores individual files and supports comments and blank lines", () => {
  withProject(root => {
    writeFile(root, "src/skip.js");
    writeFile(root, "src/keep.js");
    fs.writeFileSync(
      path.join(root, ".codeentropyignore"),
      "# generated source\n\nsrc/skip.js\n"
    );

    assert.deepEqual(fileNames(root), ["src/keep.js"]);
  });
});

test("ignores configured directories without scanning their contents", () => {
  withProject(root => {
    writeFile(root, "generated/deep/file.js");
    writeFile(root, "src/file.js");
    fs.writeFileSync(path.join(root, ".codeentropyignore"), "generated/\n");

    assert.deepEqual(fileNames(root), ["src/file.js"]);
  });
});

test("matches wildcard patterns in root and nested paths", () => {
  withProject(root => {
    writeFile(root, "app.min.js");
    writeFile(root, "vendor/library.min.js");
    writeFile(root, "app.js");
    fs.writeFileSync(path.join(root, ".codeentropyignore"), "*.min.js\n");

    assert.deepEqual(fileNames(root), ["app.js"]);
  });
});

test("missing ignore file preserves existing scan behavior", () => {
  withProject(root => {
    writeFile(root, "src/first.js");
    writeFile(root, "src/second.py");
    writeFile(root, "node_modules/package/index.js");

    assert.deepEqual(fileNames(root), ["src/first.js", "src/second.py"]);
  });
});

test("unreadable ignore files do not prevent analysis", () => {
  withProject(root => {
    writeFile(root, "src/file.js");
    fs.mkdirSync(path.join(root, ".codeentropyignore"));

    assert.deepEqual(fileNames(root), ["src/file.js"]);
  });
});

test("ignored source files do not affect metrics or the maintenance score", () => {
  withProject(root => {
    const retainedContent = "export const retained = true;\n";
    fs.writeFileSync(
      path.join(root, "package.json"),
      JSON.stringify({ dependencies: { "hidden-package": "1.0.0" } })
    );
    fs.writeFileSync(path.join(root, ".codeentropyignore"), "ignored/\n");
    writeFile(root, "src/retained.js", retainedContent);
    writeFile(root, "ignored/large.js", `${"const value = true;\n".repeat(301)}`);

    for (let index = 0; index < 51; index += 1) {
      writeFile(root, `ignored/file-${index}.js`, "import 'hidden-package';\n");
    }

    const scanned = scanProject(root);
    const report = analyzeProject(scanned);

    assert.equal(report.fileCount, 1);
    assert.equal(report.totalSize, Buffer.byteLength(retainedContent));
    assert.equal(report.totalLines, 2);
    assert.deepEqual(report.largeFiles, []);
    assert.deepEqual(report.potentiallyUnused, ["hidden-package"]);
    assert.equal(report.score, 98);
  });
});
