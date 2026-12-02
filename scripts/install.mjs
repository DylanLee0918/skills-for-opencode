#!/usr/bin/env node
/**
 * Installs the kit into a project or the global OpenCode config.
 *
 *   yarn install:kit <target-dir> [--force] [--dry-run]
 *   yarn install:kit --global [--force] [--dry-run]
 *
 * Existing files are skipped unless --force is passed. The installer never
 * deletes anything.
 */
import { copyFile, mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OPENCODE = path.join(ROOT, ".opencode");

const args = process.argv.slice(2);
const flags = new Set(args.filter((arg) => arg.startsWith("--")));
const positional = args.filter((arg) => !arg.startsWith("--"));

const force = flags.has("--force");
const dryRun = flags.has("--dry-run");
const globalInstall = flags.has("--global");

if (flags.has("--help") || args.includes("-h")) {
  printUsage();
  process.exit(0);
}

if (!globalInstall && positional.length === 0) {
  console.error("Missing target directory.\n");
  printUsage();
  process.exit(1);
}

const copied = [];
const skipped = [];
const unchanged = [];
const backedUp = [];

function printUsage() {
  console.log(`Usage:
  yarn install:kit <target-dir> [--force] [--dry-run]
  yarn install:kit --global [--force] [--dry-run]

Options:
  --force     Overwrite existing files (a .bak copy is kept; default: skip)
  --dry-run   Show what would happen without writing
  --global    Install agents, skills, commands, AGENTS.md, and global permissions
  --help      Show this help

Examples:
  yarn install:kit ../my-app
  yarn install:kit ../my-app --force
  yarn install:kit --global --dry-run`);
}

async function exists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function copyFileSafe(source, destination) {
  if (path.basename(source) === ".DS_Store") return;

  const destinationExists = await exists(destination);

  if (destinationExists) {
    const [sourceContent, destinationContent] = await Promise.all([
      readFile(source),
      readFile(destination),
    ]);

    if (sourceContent.equals(destinationContent)) {
      unchanged.push(path.relative(ROOT, destination));
      return;
    }

    if (!force) {
      skipped.push(path.relative(ROOT, destination));
      return;
    }

    if (!dryRun) {
      const backup = `${destination}.bak`;
      await copyFile(destination, backup);
      backedUp.push(path.relative(ROOT, backup));
    }
  }

  if (dryRun) {
    copied.push(path.relative(ROOT, destination));
    return;
  }

  await mkdir(path.dirname(destination), { recursive: true });
  await copyFile(source, destination);
  copied.push(path.relative(ROOT, destination));
}

async function copyTree(sourceDir, destinationDir) {
  if (!(await exists(sourceDir))) return;

  const entries = await readdir(sourceDir, { withFileTypes: true });
  for (const entry of entries) {
    const source = path.join(sourceDir, entry.name);
    const destination = path.join(destinationDir, entry.name);

    if (entry.isDirectory()) {
      await copyTree(source, destination);
    } else if (entry.isFile()) {
      await copyFileSafe(source, destination);
    }
  }
}

async function validate() {
  try {
    execFileSync(process.execPath, [path.join(ROOT, "scripts", "validate.mjs")], {
      stdio: "inherit",
    });
  } catch {
    console.error("\nValidation failed. Fix the kit before installing.");
    process.exit(1);
  }
}

async function readKitPermissions() {
  const config = JSON.parse(
    await readFile(path.join(OPENCODE, "opencode.json"), "utf8"),
  );
  return config.permissions ?? [];
}

async function ensureGlobalPermissions(configDir) {
  const jsonPath = path.join(configDir, "opencode.json");
  const jsoncPath = path.join(configDir, "opencode.jsonc");
  const permissions = await readKitPermissions();

  if ((await exists(jsonPath)) || (await exists(jsoncPath))) {
    console.log(
      "\n  ! A global opencode.json/jsonc already exists. Permissions were not changed.",
    );
    console.log("    Add these rules manually if you want the kit guardrails:");
    console.log(
      JSON.stringify({ permissions }, null, 2)
        .split("\n")
        .map((line) => `      ${line}`)
        .join("\n"),
    );
    return;
  }

  if (dryRun) {
    console.log(`\nWould create ${jsonPath} with the kit's shell/env permissions.`);
    return;
  }

  await mkdir(configDir, { recursive: true });
  await writeFile(
    jsonPath,
    `${JSON.stringify(
      {
        $schema: "https://opencode.ai/config.json",
        permissions,
      },
      null,
      2,
    )}\n`,
    "utf8",
  );
  console.log(`\nCreated ${jsonPath} with the kit's shell/env permissions.`);
}

async function installGlobal() {
  const configDir = path.join(os.homedir(), ".config", "opencode");
  console.log(`Installing globally into ${configDir}\n`);

  await copyTree(path.join(OPENCODE, "agents"), path.join(configDir, "agents"));
  await copyTree(path.join(OPENCODE, "skills"), path.join(configDir, "skills"));
  await copyTree(path.join(OPENCODE, "commands"), path.join(configDir, "commands"));
  await copyTree(path.join(OPENCODE, "instructions"), path.join(configDir, "instructions"));
  await copyFileSafe(path.join(OPENCODE, "AGENTS.md"), path.join(configDir, "AGENTS.md"));
  await ensureGlobalPermissions(configDir);

  console.log(
    "\nGlobal installs load AGENTS.md automatically. Agents, skills, and commands are discovered from the global config directory.",
  );
}

async function installProject(targetArg) {
  const target = path.resolve(process.cwd(), targetArg);
  const destination = path.join(target, ".opencode");

  if (!(await exists(target))) {
    console.error(`Target directory does not exist: ${target}`);
    process.exit(1);
  }

  console.log(`Installing into ${destination}\n`);

  for (const name of ["opencode.json", "opencode.jsonc"]) {
    if (await exists(path.join(target, name))) {
      console.log(
        `  ! ${name} exists at the project root. A discovered .opencode config overrides it for conflicting fields.`,
      );
      console.log(
        "    Merge the kit's instructions/permissions instead of maintaining two competing configs.\n",
      );
    }
  }

  const configPath = path.join(destination, "opencode.json");
  if (await exists(configPath)) {
    if (!force) {
      console.log(
        "  ! .opencode/opencode.json already exists. It was skipped to protect your config.",
      );
      console.log(
        "    Merge these fields manually, or rerun with --force to replace it:",
      );
      console.log('      "instructions": [".opencode/AGENTS.md", ".opencode/instructions/STACK.md"]');
      console.log('      "permissions": [...]  // see the kit opencode.json\n');
    }
  }

  await copyTree(OPENCODE, destination);

  console.log(
    "\nNote: the kit's opencode.json references .opencode/AGENTS.md and .opencode/instructions/STACK.md.",
  );
  console.log("Start OpenCode from the project root so those relative paths resolve.");
}

function summarize() {
  const uniqueCopied = [...new Set(copied)];
  const uniqueSkipped = [...new Set(skipped)];
  const uniqueUnchanged = [...new Set(unchanged)];
  const uniqueBackedUp = [...new Set(backedUp)];

  if (dryRun) {
    console.log(`\nWould copy ${uniqueCopied.length} file(s).`);
  } else {
    console.log(`\nCopied ${uniqueCopied.length} file(s).`);
  }
  if (uniqueBackedUp.length > 0) {
    console.log(`Backed up ${uniqueBackedUp.length} overwritten file(s) as *.bak.`);
  }
  if (uniqueUnchanged.length > 0) {
    console.log(`Unchanged ${uniqueUnchanged.length} file(s).`);
  }
  if (uniqueSkipped.length > 0) {
    console.log(`Skipped ${uniqueSkipped.length} existing file(s) (use --force to overwrite).`);
  }
  if (dryRun) console.log("Dry run: no files were written.");
  console.log("\nNext: run `opencode` from the project root and use `/plan`, `/feature`, or `/ship`.");
}

async function main() {
  await validate();

  if (globalInstall) {
    await installGlobal();
  } else {
    await installProject(positional[0]);
  }

  summarize();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
