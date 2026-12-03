# AGENTS.md

Runtime Razor templates for the DNN OpenContent module, deployed to the portal OpenContent Templates directory.

Primary rules: [`OPENCONTENT-TEMPLATE-DEVELOPMENT-GUIDE.md`](OPENCONTENT-TEMPLATE-DEVELOPMENT-GUIDE.md). It overrides any skill below.

## Project Skills

| Skill | Trigger | Path |
|---|---|---|
| `opencontent-new-template` | New template, scaffold template, add Upendo template | `.claude/skills/opencontent-new-template/SKILL.md` |
| `opencontent-client-tool` | Browser-side tool, template JavaScript, vendor library | `.claude/skills/opencontent-client-tool/SKILL.md` |
| `opencontent-editor-metadata` | schema.json/options.json, helper text, ModuleAnchor, spacing, Font Awesome field | `.claude/skills/opencontent-editor-metadata/SKILL.md` |
| `opencontent-template-review` | Review, audit, or QA a template change | `.claude/skills/opencontent-template-review/SKILL.md` |
