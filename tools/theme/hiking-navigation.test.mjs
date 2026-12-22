import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = path => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const css = read("src/app/globals.css");
const theme = read("src/app/theme.css");

function rule(source, selector) {
  const start = source.indexOf(selector + " {");
  assert.notEqual(start, -1, selector);
  return source.slice(start, source.indexOf("}", start));
}

function tokens(block) {
  return Object.fromEntries(Array.from(block.matchAll(/(--[\w-]+):\s*([^;]+);/g),
    ([, name, value]) => [name, value.trim()]));
}

const colors = {
  ...tokens(rule(theme, ":root")),
  ...tokens(rule(css, ".site-header,\n.mobile-menu")),
};

function resolve(name) {
  const value = colors[name];
  assert.ok(value, name);
  const alias = /^var\((--[\w-]+)\)$/.exec(value);
  return alias ? resolve(alias[1]) : value;
}

function luminance(hex) {
  assert.match(hex, /^#[0-9a-f]{6}$/i);
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
    .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
}

function contrast(foreground, background, minimum) {
  const a = luminance(resolve(foreground));
  const b = luminance(resolve(background));
  const ratio = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
  assert.ok(ratio >= minimum, `${foreground} / ${background}: ${ratio.toFixed(2)} < ${minimum}`);
}

test("navigation uses the approved Alpine Porcelain hiking colors", () => {
  assert.equal(resolve("--nav-canvas"), "#F8F7F4");
  assert.equal(resolve("--nav-accent"), "#41634F");
  assert.equal(resolve("--nav-ink"), "#162632");
  assert.equal(resolve("--nav-rule"), "#D9D2C5");
  assert.equal(resolve("--nav-on-accent"), "#FFFFFF");
  assert.match(rule(css, ".header-cta"), /background:var\(--nav-accent\)/);
  assert.match(rule(css, ".header-cta"), /color:var\(--nav-on-accent\)/);
  assert.match(css, /\.mobile-menu\s*{\s*background:var\(--nav-canvas\)/);
});

test("navigation text, CTA states and control outlines maintain contrast", () => {
  for (const surface of ["--nav-canvas", "--nav-tint"]) {
    for (const ink of ["--nav-ink", "--nav-accent-ink", "--foreground-subtle"]) {
      contrast(ink, surface, 4.5);
    }
    contrast("--nav-accent", surface, 3);
    contrast("--nav-control", surface, 3);
  }
  contrast("--nav-on-accent", "--nav-accent", 4.5);
  contrast("--nav-on-accent", "--nav-accent-ink", 4.5);
});

test("selected navigation is visible without relying on color alone", () => {
  assert.match(rule(css, ".desktop-nav a.active:after"), /opacity:1/);
  assert.match(rule(css, ".mobile-menu nav a[aria-current]"), /box-shadow:inset 0 -2px/);
  assert.match(rule(css, ".site-header :focus-visible,.mobile-menu :focus-visible"), /outline-color:var\(--nav-accent\)/);
  assert.match(css, /@media \(forced-colors: active\)\s*{[\s\S]*?\.desktop-nav a\.active,\.mobile-menu nav a\[aria-current\]\s*{\s*text-decoration:underline/);
});

test("the mountain silhouette is decorative and does not clip interactive links", () => {
  assert.match(css, /\.site-header\s*\{[^}]*background:transparent;[^}]*--ridge-shape:polygon\(/s);
  assert.doesNotMatch(rule(css, ".site-header"), /clip-path:/);
  assert.match(css, /\.site-header::before,\s*\.site-header::after\s*\{[^}]*pointer-events:none;[^}]*clip-path:var\(--ridge-shape\)/s);
  assert.match(css, /--ridge-top:11px;[\s\S]*?--ridge-shape:polygon\(/);
  assert.match(css, /\.site-header::before\s*\{\s*background:CanvasText; forced-color-adjust:none;/);
});
