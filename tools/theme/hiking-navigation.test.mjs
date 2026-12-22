import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = path => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const css = read("src/app/globals.css");
const theme = read("src/app/theme.css");
const headerComponent = read("src/components/site-header.tsx");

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

test("map colors distinguish travelled, upcoming and current route states", () => {
  for (const ink of ["--map-travelled-edge", "--map-travelled-fill", "--map-ahead-edge", "--map-location", "--map-location-ink"]) {
    contrast(ink, "--nav-canvas", 3);
  }
  contrast("--map-travelled-marking", "--map-travelled-fill", 3);
  contrast("--map-ahead-marking", "--map-ahead-fill", 3);
  contrast("--map-ahead-edge", "--map-ahead-fill", 3);
  contrast("--map-location", "--nav-on-accent", 3);
  contrast("--map-location-ink", "--nav-canvas", 4.5);
  assert.notEqual(resolve("--map-travelled-fill"), resolve("--map-ahead-fill"));
  assert.notEqual(resolve("--map-location"), resolve("--map-travelled-fill"));
});

test("the active waypoint is clear without relying on color alone", () => {
  const current = rule(css, '.desktop-nav a[aria-current="location"]::after');
  assert.match(current, /outline:2px solid var\(--map-location-ink\)/);
  assert.match(current, /scale\(1\.25\)/);
  assert.match(current, /border-color:var\(--nav-on-accent\)/);
  assert.match(rule(css, '.desktop-nav a[aria-current="location"]'), /text-decoration:underline/);
  assert.match(rule(css, ".mobile-menu nav a[aria-current]::before"), /outline:2px solid var\(--map-location-ink\)/);
  assert.match(rule(css, ".desktop-nav a::after"), /background:var\(--nav-canvas\)/);
  assert.match(rule(css, ".site-header :focus-visible,.mobile-menu :focus-visible"), /outline-color:var\(--nav-accent\)/);
  assert.match(css, /@media \(forced-colors: active\)\s*{[\s\S]*?\.desktop-nav a\.active,\.mobile-menu nav a\[aria-current\]\s*{\s*text-decoration:underline/);
});

function vectorMask(name, width, dashed) {
  const value = tokens(rule(css, ".desktop-nav"))[name];
  assert.ok(value, name);
  const encoded = /^url\("data:image\/svg\+xml,(.*)"\)$/.exec(value);
  assert.ok(encoded, name);
  const svg = decodeURIComponent(encoded[1]);
  assert.match(svg, /viewBox="0 0 100 28"/);
  assert.ok(svg.includes('stroke="white" stroke-width="' + width + '"'), name);
  assert.match(svg, /vector-effect="non-scaling-stroke"/);
  if (dashed) assert.match(svg, /stroke-dasharray="4 5"/);
  else assert.doesNotMatch(svg, /stroke-dasharray/);
  const path = /<path d="([^"]+)"/.exec(svg)?.[1];
  assert.ok(path, name);
  return path.match(/-?\d+(?:\.\d+)?/g).map(Number);
}

test("three cartographic layers follow identical smooth continuous route geometry", () => {
  const trail = rule(css, ".desktop-nav .trail-road");
  assert.match(rule(css, ".desktop-nav"), /gap:var\(--trail-gap\)/);
  assert.match(trail, /inset-inline:calc\(var\(--trail-gap\) \/ -2 - \.5px\)/);
  assert.match(trail, /mask-image:var\(--road-edge-mask\)/);
  assert.match(trail, /mask-mode:alpha/);
  assert.match(trail, /height:28px/);
  assert.match(trail, /pointer-events:none/);
  assert.match(rule(css, ".desktop-nav .trail-road::before"), /mask-image:var\(--road-fill-mask\)/);
  assert.match(css, /\.desktop-nav \.trail-road::after\s*{\s*background:var\(--road-marking\);\s*mask-image:var\(--road-marking-mask\)/);
  assert.match(rule(css, ".desktop-nav a::after"), /bottom:calc\(33px - var\(--waypoint-y\)\)/);
  assert.match(rule(css, ".desktop-nav a::after"), /translate\(-50%,50%\)/);
  assert.match(rule(css, ".desktop-nav a::after"), /left:50%/);
  assert.match(rule(css, ".desktop-nav a"), /--waypoint-y:6px/);
  assert.match(rule(css, ".desktop-nav a:nth-child(even)"), /--waypoint-y:22px/);
  assert.match(rule(css, ".desktop-nav a:first-child .trail-road"), /inset-inline-start:50%/);
  assert.match(rule(css, ".desktop-nav a:last-child .trail-road"), /inset-inline-end:50%/);
  assert.match(theme, /\.desktop-nav\s*{\s*--trail-gap: 13px;/);
  const paths = {};
  for (const name of ["crest", "valley", "start", "end-crest", "end-valley"]) {
    const edge = vectorMask("--trail-" + name + "-edge", 9.5, false);
    assert.deepEqual(vectorMask("--trail-" + name + "-fill", 6.5, false), edge);
    assert.deepEqual(vectorMask("--trail-" + name + "-marking", 1.2, true), edge);
    paths[name] = edge;
  }
  for (const path of [paths.crest, paths.valley]) {
    assert.deepEqual(path.slice(0, 2), [0, 14]);
    assert.deepEqual(path.slice(-2), [100, 14]);
    assert.equal(path[3], 14, "horizontal starting tangent");
    assert.equal(path.at(-3), 14, "horizontal ending tangent");
  }
  assert.deepEqual(paths.crest.slice(6, 8), [50, 6]);
  assert.deepEqual(paths.valley.slice(6, 8), [50, 22]);
  assert.deepEqual(paths.start.slice(0, 2), [0, 6]);
  assert.deepEqual(paths.start.slice(-2), [100, 14]);
  assert.deepEqual(paths["end-crest"].slice(0, 2), [0, 14]);
  assert.deepEqual(paths["end-crest"].slice(-2), [100, 6]);
  assert.deepEqual(paths["end-valley"].slice(-2), [100, 22]);
});

test("past, current, first and last stops color the road at correct endpoints", () => {
  const travelled = rule(css, '.desktop-nav a:has(~ a:is([aria-current="location"],[data-route-stop="passed"]))');
  const split = rule(css, '.desktop-nav a:is([aria-current="location"],[data-route-stop="passed"])');
  const first = rule(css, '.desktop-nav a:first-child[aria-current="location"]');
  const last = rule(css, '.desktop-nav a:last-child[aria-current="location"]');
  for (const layer of ["edge", "fill", "marking"]) {
    assert.ok(travelled.includes("--road-" + layer + ":var(--map-travelled-" + layer + ")"));
    assert.ok(split.includes("var(--map-travelled-" + layer + ") 50%,var(--map-ahead-" + layer + ") 50%"));
    assert.ok(first.includes("--road-" + layer + ":var(--map-ahead-" + layer + ")"));
    assert.ok(last.includes("--road-" + layer + ":var(--map-travelled-" + layer + ")"));
  }
  // Resume has no desktop waypoint: don't reset the route or expose a false aria-current.
  assert.match(headerComponent, /data-route-stop=\{current === "resume" && item.id === "blogs" \? "passed" : undefined\}/);
  assert.match(headerComponent, /aria-current=\{ariaCurrent\(item.id\)\}/);
  assert.match(headerComponent, /<span className="trail-road" aria-hidden="true" \/>/);
});

test("navigation is borderless and compact screens retain accessible trail markers", () => {
  const header = rule(css, ".site-header");
  assert.match(header, /background:transparent;/);
  assert.match(header, /border:1px solid transparent;/);
  assert.doesNotMatch(header, /clip-path|--ridge-shape/);
  assert.match(rule(css, ".site-header::before"), /pointer-events:none/);
  assert.match(css, /@media\(width < 1280px\)\s*{[\s\S]*?\.site-header::after\s*{[\s\S]*?mask-image:url\("data:image\/svg\+xml,/);
  assert.match(rule(css, ".mobile-menu nav a::after"), /var\(--map-ahead-fill\)/);
  assert.match(rule(css, ".mobile-menu nav a:has(~ a[aria-current])::after"), /var\(--map-travelled-fill\)/);
  assert.match(rule(css, ".mobile-menu nav a[aria-current]::after"), /top \/ 100% 50% no-repeat/);
  assert.match(rule(css, ".mobile-menu nav a::before"), /pointer-events:none/);
  assert.match(css, /@supports not \(mask-image: linear-gradient\(black,black\)\)\s*{/);
});
