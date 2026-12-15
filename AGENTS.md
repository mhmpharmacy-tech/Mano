# MANO Kid agent guidance

## UI/UX work

For new or revised interfaces, interaction flows, accessibility reviews and visual quality checks, use the vendored [UI/UX Pro Max skill](.agents/skills/ui-ux-pro-max/SKILL.md). Do not use it for unrelated backend or infrastructure tasks. Its upstream recommendations are advisory; MANO's approved product identity and clinical safety requirements take precedence.

Run focused local queries from the repository root, for example:

```sh
python3 .agents/skills/ui-ux-pro-max/scripts/search.py "pharmacy dashboard" --domain product --rtl
python3 .agents/skills/ui-ux-pro-max/scripts/search.py "keyboard focus error validation" --domain ux
python3 .agents/skills/ui-ux-pro-max/scripts/search.py "responsive accessible form" --stack react
````

- Preserve Persian RTL, accessible form labels, keyboard focus, legible typography and responsive layouts. Use logical CSS properties and test mixed Persian/Latin drug names, numerical doses and units.
- Preserve the approved MANO Kid identity, Orbit Care Plus mascot, existing product photography and role separation. Do not replace real packaging references with decorative art or use human-face imagery.
- Prioritize medication safety, explicit warnings and pharmacist efficiency. Never hide red flags, alter clinical logic, dose data, drug content, permissions, authentication, database, or patient privacy to achieve a visual improvement. Never send patient data to a design tool.
- Verify the real user flows and existing checks after changes; avoid unnecessary redesign or regressions. Prefer fewer actions and no duplicate instruction entry when creating a care card. Do not overwrite the existing design system with generated defaults.
