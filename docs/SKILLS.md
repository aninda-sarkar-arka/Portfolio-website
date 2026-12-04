# Skills: what they are and how to install them

A skill is a folder with a `SKILL.md` file that teaches Claude a way of working.
The design skills used on this site are included in this project.

## What is included

| Skill          | Used here for                        | Author                            | Licence   | Source                                           |
| -------------- | ------------------------------------ | --------------------------------- | --------- | ------------------------------------------------ |
| `apple-design` | Motion, press feedback, materials    | Emil Kowalski                     | MIT       | https://github.com/emilkowalski/skills           |
| `taste-skill`  | Layout and colour restraint          | Leonxlnx (Taste Skill v1)         | MIT       | https://github.com/Leonxlnx/taste-skill-classics |
| `unslop`       | Audit for generic, AI-looking design | Damir Sokolovsky (condensed copy) | CC BY 4.0 | https://github.com/heydamir/unslop               |

Each file keeps its own licence or credit text. Keep that text if you copy or share the skill.
The `unslop` file here is a shortened one-file adaptation, not the full original.

The first build also used Anthropic's built-in `web-artifacts-builder` skill.
It is not copied here and you do not need it to run or edit the project.

## Option 1: use them in this project (nothing to copy)

The files are already in the right place:

```
.claude/skills/
├── apple-design/SKILL.md
├── taste-skill/SKILL.md
└── unslop/SKILL.md
```

1. In VS Code, open Extensions (`Ctrl+Shift+X`, or `Cmd+Shift+X` on Mac), search **Claude Code**
   (by Anthropic) and install it. Sign in with a paid Claude plan or a Console account.
2. **File > Open Folder** and choose this project. Accept the trust prompt.
3. In the Claude Code panel, start a message with the skill name:

```
/apple-design review the header and cards
/taste-skill check the spacing on the first screen
/unslop audit the contact section
```

If the same skills are also saved in your claude.ai account, you may see them listed a second time as
`/anthropic-skills:<name>`. The short `/<name>` runs the copy in this project.

## Option 2: install them for all your projects

Run one of these from the project folder.

**macOS or Linux**

```bash
mkdir -p ~/.claude/skills
cp -r .claude/skills/* ~/.claude/skills/
```

**Windows PowerShell**

```powershell
New-Item -ItemType Directory -Force "$HOME\.claude\skills"
Copy-Item -Recurse -Force ".claude\skills\*" "$HOME\.claude\skills\"
```

Then type `/` in Claude Code and check the names appear. If they do not, run `/reload-skills`.

## Adding or updating a skill

1. Make a folder: `.claude/skills/<skill-name>/`
2. Put a `SKILL.md` inside it, starting with:

```markdown
---
name: skill-name
description: One sentence on when to use it.
---
```

3. Write the instructions under that. Read any skill you download before using it, because Claude will follow it.

Official guide: https://code.claude.com/docs/en/skills

## When a skill and this project disagree

These skills are general. Some of their advice does not fit this site (for example, other fonts,
Tailwind, or constant looping animation). `docs/DESIGN.md` and `CLAUDE.md` win.
