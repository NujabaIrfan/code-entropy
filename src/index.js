#!/usr/bin/env node

import path from "node:path";
import { scanProject } from "./scanner.js";
import { analyzeProject } from "./analyzer.js";

const target = process.argv[2] || ".";

function formatSize(bytes) {
  return (bytes / 1024).toFixed(2) + " KB";
}

function run() {
  try {
    const projectPath = path.resolve(target);

    console.log("\n");
    console.log("  DEV FOOTPRINT");
    console.log("  Project maintenance analyzer");
    console.log("  ----------------------------");

    const scanned = scanProject(projectPath);
    const report = analyzeProject(scanned);

    console.log(`\n  Project: ${scanned.projectName}`);
    console.log(`  Score:   ${report.score}/100`);
    console.log(`  Status:  ${report.rating}`);

    console.log("\n  PROJECT OVERVIEW");
    console.log(`  Dependencies:     ${report.dependencyCount}`);
    console.log(`  Dev dependencies: ${report.devDependencyCount}`);
    console.log(`  Source files:     ${report.fileCount}`);
    console.log(`  Total lines:      ${report.totalLines}`);
    console.log(`  Source size:      ${formatSize(report.totalSize)}`);
    console.log(`  NPM scripts:      ${report.scripts.length}`);

    console.log("\n  POTENTIALLY UNUSED DEPENDENCIES");

    if (report.potentiallyUnused.length === 0) {
      console.log("  None detected.");
    } else {
      report.potentiallyUnused.forEach(dep => {
        console.log(`  - ${dep}`);
      });
    }

    console.log("\n  LARGE SOURCE FILES (>300 lines)");

    if (report.largeFiles.length === 0) {
      console.log("  None detected.");
    } else {
      report.largeFiles.forEach(file => {
        console.log(`  - ${file.name}: ${file.lines} lines`);
      });
    }

    console.log("\n  SCORE BREAKDOWN");

    Object.entries(report.deductions).forEach(
      ([name, value]) => {
        console.log(`  ${name}: -${value} points`);
      }
    );

    console.log("\n  Analysis complete!\n");

  } catch (error) {
    console.error("\n  Analysis failed:", error.message);
    process.exitCode = 1;
  }
}

run();
