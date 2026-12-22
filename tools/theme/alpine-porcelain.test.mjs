import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { effectPalettes } from "../../src/lib/theme-effects.ts";

const read = path => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const css = read("src/app/theme.css");

function tokens(selector) {
  const start = css.indexOf(selector + " {");
  assert.notEqual(start, -1, selector);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(Array.from(block.matchAll(/(--[\w-]+):\s*([^;]+);/g), ([, name, value]) => [name, value.trim()]));
}

const root = tokens(":root");
const hiking = { ...root, ...tokens('[data-journey="hiking"]') };

function resolve(name, theme = root) {
  const value = theme[name];
  assert.ok(value, name);
  const alias = /^var\((--[\w-]+)\)$/.exec(value);
  return alias ? resolve(alias[1], theme) : value;
}

function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
}

function contrast(a, b, ratio, theme = root) {
  const values = [luminance(resolve(a, theme)), luminance(resolve(b, theme))];
  const actual = (Math.max(...values) + 0.05) / (Math.min(...values) + 0.05);
  assert.ok(actual >= ratio, `${a} / ${b}: ${actual.toFixed(2)} < ${ratio}`);
}

test("Alpine Porcelain brand colors and light-only neutral surfaces", () => {
  const expected = {
    "--background": "#F8F7F4", "--surface": "#FFFFFF", "--foreground": "#162632",
    "--accent": "#197992", "--accent-secondary": "#41634F", "--palette-sage": "#A9B6A0",
    "--border": "#D9D2C5", "--muted": "#64716F",
  };
  for (const [name, value] of Object.entries(expected)) assert.equal(resolve(name), value);
  assert.match(css, /:root\s*{\s*color-scheme:\s*light;/);
  assert.match(read("src/app/layout.tsx"), /data-theme="light"/);
});

test("engineering and hiking inks meet 4.5:1 on all intended light surfaces", () => {
  for (const theme of [root, hiking]) {
    for (const surface of ["--background", "--surface", "--surface-soft", "--surface-hover", "--surface-accent", "--surface-violet"]) {
      for (const ink of ["--foreground", "--text-support", "--foreground-subtle", "--foreground-accent", "--heading-secondary", "--stat-accent"]) {
        contrast(ink, surface, 4.5, theme);
      }
      contrast("--focus-ring", surface, 3, theme);
      contrast("--border-control", surface, 3, theme);
    }
    contrast("--muted", "--background", 4.5, theme);
    contrast("--muted", "--surface", 4.5, theme);
    contrast("--primary-ink", "--primary", 4.5, theme);
    contrast("--primary-ink", "--primary-hover", 4.5, theme);
    contrast("--selection-foreground", "--selection-background", 4.5, theme);
  }
});

test("hiking accent is scoped and keeps shared canvas, text and card colors", () => {
  assert.equal(resolve("--accent", root), "#197992");
  for (const name of ["--accent", "--primary", "--border-accent", "--focus-ring"]) {
    assert.equal(resolve(name, hiking), "#41634F");
  }
  for (const name of ["--background", "--foreground", "--surface", "--border"]) {
    assert.equal(resolve(name, hiking), resolve(name, root));
  }
});

test("hologram retains independent dark colors and light-field accents follow the brand", () => {
  const portrait = tokens(".hologram-visual");
  assert.equal(portrait["--background"], "#05060b");
  assert.equal(portrait["--foreground"], "#f4f7ff");
  assert.equal(portrait["--accent"], "#49e5ff");
  assert.equal(portrait["--accent-secondary"], "#8b5cf6");
  assert.equal(effectPalettes.dark.field.cyan, "#49e5ff");
  assert.equal(effectPalettes.dark.field.violet, "#ae91ff");
  assert.equal(effectPalettes.dark.code.function, "#49e5ff");
  assert.equal(effectPalettes.light.field.cyan, resolve("--palette-ocean"));
  assert.equal(effectPalettes.light.field.violet, resolve("--palette-forest"));
  assert.match(read("src/components/hologram/code-rain.tsx"), /effectPalettes\.dark/);
});

test("intro and walking stage share the portfolio canvas", () => {
  const loader = read("src/components/portfolio-loader.css");
  assert.match(loader, /background:\s*var\(--background,\s*#F8F7F4\)/);
  assert.match(loader, /linear-gradient\(90deg, var\(--foreground, #162632\), var\(--accent, #197992\)\)/);
  assert.match(read("src/components/digital-twin/digital-twin.css"), /\.twin-chapter\s*{[^}]*background:\s*var\(--background\)/);
});
