# code-entropy

**Understand the hidden weight of your codebase.**

`code-entropy` is a lightweight command-line tool that analyzes a project's source code and dependencies to provide a simple maintenance footprint report.

It helps developers identify potentially unused dependencies, large source files, and other indicators of codebase complexity.

## Features

- **Dependency Analysis** – Counts production and development dependencies.
- **Unused Dependency Detection** – Identifies dependencies that may not be referenced in source files.
- **Source File Analysis** – Counts supported source files across your project.
- **Code Size Measurement** – Calculates total source code size and line count.
- **Large File Detection** – Highlights source files exceeding 300 lines.
- **Maintenance Score** – Generates a heuristic score out of 100 based on detected indicators.

## Installation

Install globally:

```bash
npm install -g code-entropy
```

Or run without installing:

```bash
npx code-entropy
```

## Usage

Run the analyzer inside your project directory:

```bash
code-entropy
```

Analyze a specific project:

```bash
code-entropy ./my-project
```

## Custom Ignore Rules

Add a `.codeentropyignore` file to the project root to exclude files and directories
from source analysis:

```text
# Generated output and dependencies
node_modules/
dist/
build/
coverage/
generated/
*.min.js
```

Blank lines and lines beginning with `#` are ignored. Patterns without a slash
match file or directory names at any depth; patterns containing a slash are
relative to the project root. A trailing slash indicates a directory. `*`
matches any number of characters within a path segment, and `?` matches one
character. Ignore rules supplement the scanner's existing default exclusions.

## Example Output

```text
DEV FOOTPRINT
Project maintenance analyzer
----------------------------

Project: my-project
Score:   82/100
Status:  Moderate

PROJECT OVERVIEW
Dependencies:     8
Dev dependencies: 12
Source files:     35
Total lines:      2450
Source size:      120.50 KB

POTENTIALLY UNUSED DEPENDENCIES
- example-package

LARGE SOURCE FILES (>300 lines)
- src/app.js: 450 lines

Analysis complete!
```

*Example output is illustrative.*

## How the Score Works

The initial scoring model starts at 100 and deducts points based on:

| Indicator | Deduction |
|---|---:|
| Production dependencies above 5 | 2 per additional dependency |
| Development dependencies above 10 | 1 per additional dependency |
| Source files above 50 | 1 per additional file |
| Files above 300 lines | 2 per file |
| Potentially unused dependencies | 2 per dependency |

The score is a custom heuristic, not a standardized code-quality metric. A higher score indicates fewer of the measured footprint indicators.

## Supported File Types

JavaScript, JSX, TypeScript, TSX, MJS, CJS, Python, Java, C#, Go, PHP and Ruby.

## Limitations

- Unused dependency detection is heuristic and may produce false positives.
- Dynamic imports and dependencies referenced through configuration files may not be detected.
- The current version does not measure runtime performance or actual architectural quality.
- The score should be treated as an indicative measurement rather than an absolute assessment.

## Requirements

- Node.js 18 or later
- npm

## Contributing

Contributions, suggestions and bug reports are welcome!

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Submit a pull request.

## License

MIT License.
