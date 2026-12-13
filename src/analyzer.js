
export function analyzeProject(data) {
  const dependencyCount = data.dependencies.length;
  const devDependencyCount = data.devDependencies.length;
  const fileCount = data.files.length;

  const totalSize = data.files.reduce(
    (total, file) => total + file.size,
    0
  );

  const totalLines = data.files.reduce(
    (total, file) => total + file.lines,
    0
  );

  const largeFiles = data.files
    .filter(file => file.lines > 300)
    .sort((a, b) => b.lines - a.lines);

  const deductions = {
    dependencies: Math.max(0, dependencyCount - 5) * 2,
    devDependencies: Math.max(0, devDependencyCount - 10),
    sourceFiles: Math.max(0, fileCount - 50),
    largeFiles: largeFiles.length * 2,
    unusedDependencies: data.potentiallyUnused.length * 2
  };

  const totalDeductions = Object.values(deductions)
    .reduce((sum, value) => sum + value, 0);

  const score = Math.max(0, 100 - totalDeductions);

  let rating = "Healthy";

  if (score < 50) {
    rating = "Heavy";
  } else if (score < 75) {
    rating = "Moderate";
  }

  return {
    score,
    rating,
    dependencyCount,
    devDependencyCount,
    fileCount,
    totalSize,
    totalLines,
    largeFiles,
    potentiallyUnused: data.potentiallyUnused,
    scripts: data.scripts,
    deductions
  };
}
