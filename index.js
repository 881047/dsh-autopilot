/**
 * dsh-autopilot-skill — Host plugin that exposes the `autopilot` skill.
 *
 * It registers the skill on `ctx.skills` from the `autopilot/SKILL.md` that
 * ships next to this file. The body is read once when the plugin activates;
 * editing the file then needs a plugin re-activation (or a restart).
 *
 * @module dsh-autopilot-skill
 */

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** Plugin identity for the Loader. */
export const name = 'autopilot'

/** Hard dependency: the skill registry. */
export const inject = ['skills']

const HERE = dirname(fileURLToPath(import.meta.url))
const SKILL_DIR = join(HERE, 'autopilot')
const SKILL_FILE = join(SKILL_DIR, 'SKILL.md')

/**
 * Split a leading YAML frontmatter block from a Markdown body.
 * Only flat `key: value` scalars are needed for a skill manifest.
 * @param {string} text - raw file contents.
 * @returns {{ fields: Record<string, string>, body: string }}
 */
export function splitFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  if (!normalized.startsWith('---\n')) return { fields: {}, body: normalized }
  const end = normalized.indexOf('\n---', 3)
  if (end === -1) return { fields: {}, body: normalized }

  /** @type {Record<string, string>} */
  const fields = {}
  for (const line of normalized.slice(4, end).split('\n')) {
    if (line.trim() === '' || /^\s/.test(line) || line.trimStart().startsWith('#')) continue
    const match = /^([A-Za-z0-9_.-]+):(.*)$/.exec(line)
    if (!match) continue
    const key = match[1]
    let value = match[2].trim()
    const quoted = (value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))
    if (quoted && value.length >= 2) value = value.slice(1, -1)
    fields[key] = value
  }
  return { fields, body: normalized.slice(end + 4).replace(/^\n+/, '') }
}

/**
 * Read and parse the shipped skill.
 * @returns {{ name: string, description: string, whenToUse?: string, content: string }}
 */
export function readSkill() {
  const { fields, body } = splitFrontmatter(readFileSync(SKILL_FILE, 'utf8'))
  if (!fields.name) throw new Error('SKILL.md has no name')
  if (!fields.description) throw new Error('SKILL.md has no description')
  return {
    name: fields.name,
    description: fields.description,
    ...(fields.whenToUse === undefined ? {} : { whenToUse: fields.whenToUse }),
    content: body,
  }
}

/**
 * Cordis plugin entry.
 * @param {any} ctx - plugin context.
 */
export function apply(ctx) {
  if (ctx?.skills === undefined) {
    ctx?.logger?.warn?.('[autopilot] skill registry unavailable; plugin inactive')
    return
  }

  let skill
  try {
    skill = readSkill()
  } catch (error) {
    ctx.logger?.warn?.(`[autopilot] cannot read ${SKILL_FILE}: ${error?.message ?? error}`)
    return
  }

  try {
    const dispose = ctx.skills.register({
      name: skill.name,
      description: skill.description,
      ...(skill.whenToUse === undefined ? {} : { whenToUse: skill.whenToUse }),
      source: 'bundled',
      content: skill.content,
      resourceBase: { kind: 'directory', path: SKILL_DIR },
      invocation: { modelInvocable: true, userInvocable: true },
    })
    if (typeof ctx.effect === 'function') ctx.effect(() => () => dispose())
  } catch (error) {
    ctx.logger?.warn?.(`[autopilot] skill registration failed: ${error?.message ?? error}`)
  }
}