# 白龍王 — personal site

A single-page personal site. Plain HTML / CSS / JS, no build step.

## Structure

```
index.html      All page content — edit this for text changes
styles.css      Colors, layout, typography
script.js       Scroll effects, mobile menu
assets/         Four AI-generated concept visuals (labeled "not real photos")
```

## Local preview

```bash
python -m http.server 4318
```

Then open `http://127.0.0.1:4318`.

## Editing

- **Name / bio / sections**: all text lives in `index.html`. Search for the section you want (`About`, `Research`, `Experience`, etc.).
- **Colors and spacing**: CSS variables at the top of `styles.css`.
- **Images**: drop replacements in `assets/` and update the `src` in `index.html`. Keep the "concept visual, not a real photo" captions honest.

## Content status

The three experience blocks (上海港 / 文件的競賽 / FRC 經歷) are **placeholders** with questions listed. They must be filled with real facts — do not invent details.

Contact links (email / GitHub / LinkedIn) are placeholders too.

## Contributions

1. Fork or branch.
2. Make a change.
3. Open a PR describing what changed and why.

Keep claims factual. Do not replace concept visuals with images implying they are real photos of events or work.
