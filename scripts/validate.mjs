#!/usr/bin/env node
/**
 * Validates the OpenCode kit: config, agents, skills, and commands.
 * No dependencies. Run with: node scripts/validate.mjs
 */
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OPENCODE = path.join(ROOT, ".opencode");

const BUILTIN_AGENTS = new Set(["build", "plan", "general", "explore"]);
const VALID_MODES = new Set(["primary", "subagent", "all"]);
const VALID_EFFECTS = new Set(["allow", "ask", "deny"]);
const SKILL_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function unquote(value) {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

function parseFrontmatter(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { data: null, body: text.trim() };

  const lines = match[1].split(/\r?\n/);
  const data = {};

  for (let index = 0; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const entry = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(lines[index]);
    if (!entry) continue;

    let value = entry[2].trim();

    // Support simple block scalars (`description: >` / `description: |`).
    if (value === ">" || value === "|") {
      const parts = [];
      let cursor = index + 1;
      while (
        cursor < lines.length &&
        (/^\s+/.test(lines[cursor]) || lines[cursor].trim() === "")
      ) {
        parts.push(lines[cursor].trim());
        cursor += 1;
      }
      value = parts.join(value === ">" ? " " : "\n").trim();
      index = cursor - 1;
    } else {
      value = unquote(value);
    }

    data[entry[1]] = value;
  }

  return { data, body: text.slice(match[0].length).trim() };
}

/**
 * Parses the nested YAML list used by agent frontmatter:
 *
 * permissions:
 *   - action: edit
 *     resource: "*"
 *     effect: deny
 */
function parsePermissions(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!match) return [];

  const lines = match[1].split(/\r?\n/);
  const start = lines.findIndex((line) => /^permissions:\s*$/.test(line));
  if (start === -1) return [];

  const rules = [];
  let current = null;

  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (/^\S/.test(line)) break; // next top-level key
    if (!line.trim()) continue;

    const item = /^\s*-\s+([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (item) {
      current = { [item[1]]: unquote(item[2].trim()) };
      rules.push(current);
      continue;
    }

    const property = /^\s+([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (property && current) {
      current[property[1]] = unquote(property[2].trim());
    }
  }

  return rules;
}

async function pathExists(target) {
  try {
    await stat(target);
    return true;
  } catch {
    return false;
  }
}

async function listMarkdown(dir) {
  if (!(await pathExists(dir))) return [];
  const entries = await readdir(dir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => path.join(dir, entry.name))
    .sort();
}

async function listSkillDirs(dir) {
  if (!(await pathExists(dir))) return [];
  const entries = await readdir(dir, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(dir, entry.name))
    .sort();
}

function relative(target) {
  return path.relative(ROOT, target).replaceAll("\\", "/");
}

export async function validateKit() {
  const errors = [];
  const warnings = [];
  const info = { agents: [], skills: [], commands: [] };

  // Config -----------------------------------------------------------------
  const configPath = path.join(OPENCODE, "opencode.json");
  if (!(await pathExists(configPath))) {
    errors.push("Missing .opencode/opencode.json");
  } else {
    let config;
    try {
      config = JSON.parse(await readFile(configPath, "utf8"));
    } catch (error) {
      errors.push(`.opencode/opencode.json is not valid JSON: ${error.message}`);
    }

    if (config) {
      if (!config.$schema) warnings.push("opencode.json has no $schema");
      if (config.agent) {
        errors.push(
          'opencode.json uses V1 "agent"; use "agents" or Markdown files in .opencode/agents/',
        );
      }
      if (config.command) {
        errors.push(
          'opencode.json uses V1 "command"; use "commands" or Markdown files in .opencode/commands/',
        );
      }
      if (config.plugin) {
        warnings.push('opencode.json uses V1 "plugin"; V2 field is "plugins"');
      }

      for (const instruction of config.instructions ?? []) {
        if (/^https?:\/\//.test(instruction)) continue;
        const resolved = path.resolve(ROOT, instruction);
        if (!(await pathExists(resolved))) {
          errors.push(`Instruction file not found: ${instruction}`);
        }
      }

      for (const rule of config.permissions ?? []) {
        if (!VALID_EFFECTS.has(rule.effect)) {
          errors.push(`Invalid permission effect "${rule.effect}"`);
        }
        if (!rule.action || !rule.resource) {
          errors.push("Permission rule is missing action or resource");
        }
      }
    }
  }

  // Agents -----------------------------------------------------------------
  const agentFiles = await listMarkdown(path.join(OPENCODE, "agents"));
  const agentIds = new Set();

  for (const file of agentFiles) {
    const text = await readFile(file, "utf8");
    const { data, body } = parseFrontmatter(text);
    const id = path.basename(file, ".md");
    info.agents.push(id);

    if (!data) {
      errors.push(`${relative(file)}: missing YAML frontmatter`);
      continue;
    }
    agentIds.add(id);

    if (!data.description) {
      errors.push(`${relative(file)}: missing description`);
    }
    if (!data.mode) {
      errors.push(`${relative(file)}: missing mode`);
    } else if (!VALID_MODES.has(data.mode)) {
      errors.push(`${relative(file)}: invalid mode "${data.mode}"`);
    }
    if (!body) {
      errors.push(`${relative(file)}: empty prompt body`);
    }

    for (const deprecated of [
      "prompt",
      "tools",
      "permission",
      "temperature",
      "top_p",
      "maxSteps",
      "disable",
    ]) {
      if (deprecated in data) {
        errors.push(`${relative(file)}: deprecated V1 field "${deprecated}"`);
      }
    }

    for (const rule of parsePermissions(text)) {
      if (!VALID_EFFECTS.has(rule.effect)) {
        errors.push(
          `${relative(file)}: invalid permission effect "${rule.effect}"`,
        );
      }
      if (!rule.action || !rule.resource) {
        errors.push(`${relative(file)}: permission rule is missing action or resource`);
      }
    }
  }

  if (agentFiles.length === 0) errors.push("No agents found in .opencode/agents/");

  // Skills -----------------------------------------------------------------
  const skillDirs = await listSkillDirs(path.join(OPENCODE, "skills"));
  const skillIds = new Set();

  for (const dir of skillDirs) {
    const file = path.join(dir, "SKILL.md");
    const id = path.basename(dir);

    if (!(await pathExists(file))) {
      errors.push(`${relative(dir)}: missing SKILL.md`);
      continue;
    }
    if (!SKILL_ID.test(id)) {
      errors.push(`${relative(dir)}: skill id must be lowercase kebab-case`);
    }
    if (skillIds.has(id)) {
      errors.push(`Duplicate skill id: ${id}`);
    }
    skillIds.add(id);
    info.skills.push(id);

    const text = await readFile(file, "utf8");
    const { data, body } = parseFrontmatter(text);

    if (!data) {
      errors.push(`${relative(file)}: missing YAML frontmatter`);
      continue;
    }
    if (!data.name) errors.push(`${relative(file)}: missing name`);
    if (!data.description) {
      errors.push(`${relative(file)}: missing description (skill will not be advertised)`);
    } else if (data.description.length > 1024) {
      warnings.push(`${relative(file)}: description is longer than 1024 characters`);
    }
    if (!body) errors.push(`${relative(file)}: empty skill body`);
  }

  if (skillDirs.length === 0) errors.push("No skills found in .opencode/skills/");

  // Commands ---------------------------------------------------------------
  const commandFiles = await listMarkdown(path.join(OPENCODE, "commands"));
  const knownAgents = new Set([...BUILTIN_AGENTS, ...agentIds]);

  for (const file of commandFiles) {
    const text = await readFile(file, "utf8");
    const { data, body } = parseFrontmatter(text);
    const id = path.basename(file, ".md");
    info.commands.push(id);

    if (!body) errors.push(`${relative(file)}: empty command template`);
    if (!data) continue;

    if (data.agent && !knownAgents.has(data.agent)) {
      errors.push(`${relative(file)}: unknown agent "${data.agent}"`);
    }
    if (data.subtask) {
      warnings.push(`${relative(file)}: "subtask" is deprecated; use "subagent"`);
    }
    if (data.template) {
      errors.push(`${relative(file)}: do not put "template" in frontmatter`);
    }
  }

  if (commandFiles.length === 0) errors.push("No commands found in .opencode/commands/");

  return { errors, warnings, info };
}

async function main() {
  const { errors, warnings, info } = await validateKit();

  console.log("OpenCode kit validation");
  console.log("=======================");
  console.log(`Agents:   ${info.agents.length}  ${info.agents.join(", ")}`);
  console.log(`Skills:   ${info.skills.length}  ${info.skills.join(", ")}`);
  console.log(`Commands: ${info.commands.length}  ${info.commands.join(", ")}`);
  console.log("");

  if (warnings.length > 0) {
    console.log(`Warnings (${warnings.length}):`);
    for (const warning of warnings) console.log(`  - ${warning}`);
    console.log("");
  }

  if (errors.length > 0) {
    console.error(`Errors (${errors.length}):`);
    for (const error of errors) console.error(`  - ${error}`);
    process.exitCode = 1;
    return;
  }

  console.log("Result: PASS");
}

const isMain =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
