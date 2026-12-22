import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { buildNavigationRoad, ROAD_HEIGHT, roadProgress } from "../../src/lib/navigation-road.ts";

const read = path => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const css = read("src/app/globals.css");
const theme = read("src/app/theme.css");
const headerComponent = read("src/components/site-header.tsx");
const roadComponent = read("src/components/desktop-navigation-road.tsx");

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

const ids = ["home", "about", "experience", "projects", "ai-engineering", "services", "testimonials", "blogs", "contact"];
function exampleRoad(width = 850) {
  // Unequal centres reflect real labels, rather than an equal-column diagram.
  const fractions = [.028, .10, .21, .33, .46, .59, .72, .85, .96];
  return buildNavigationRoad(width, ids.map((id, index) => ({ id, x: width * fractions[index] })));
}

test("the active map pin and label stand out beyond color alone", () => {
  assert.match(roadComponent, /state === "current" \? 1\.18 : state === "travelled" \? \.82 : \.88/);
  assert.match(rule(css, ".trail-pin--current .trail-pin-body"), /stroke:var\(--nav-on-accent\)/);
  assert.match(rule(css, '.desktop-nav a[aria-current="location"]'), /text-decoration:underline/);
  assert.match(rule(css, ".mobile-menu nav a[aria-current]::before"), /outline:2px solid var\(--map-location-ink\)/);
  assert.match(rule(css, ".site-header :focus-visible,.mobile-menu :focus-visible"), /outline-color:var\(--nav-accent\)/);
  assert.match(css, /@media \(forced-colors: active\)\s*{[\s\S]*?\.desktop-nav a\.active,\.mobile-menu nav a\[aria-current\]\s*{\s*text-decoration:underline/);
  assert.match(rule(css, ".desktop-nav .trail-route"), /pointer-events:none/);
  assert.match(roadComponent, /aria-hidden="true" focusable="false"/);
});

function cubic(a, b, c, d, t) {
  return (1-t)**3*a + 3*(1-t)**2*t*b + 3*(1-t)*t*t*c + t**3*d;
}

test("a continuous road has deep alternating bends and never doubles back", () => {
  for (const width of [680, 850, 1100]) {
    const road = exampleRoad(width);
    assert.ok(road);
    assert.equal(road.points.length, ids.length);
    assert.equal(road.segments.length, ids.length - 1);
    assert.equal((road.path.match(/C /g) ?? []).length, ids.length - 1);
    assert.equal((road.path.match(/M /g) ?? []).length, 1);
    assert.deepEqual(road.points.map(p => p.id), ids);
    assert.equal(road.width, width);
    for (const [index, segment] of road.segments.entries()) {
      const { start, end, c1, c2 } = segment;
      assert.equal(start, road.points[index]);
      assert.equal(end, road.points[index + 1]);
      assert.equal(c1.y, start.y, "horizontal starting tangent");
      assert.equal(c2.y, end.y, "horizontal ending tangent");
      assert.ok(Math.abs(start.y - end.y) >= 29, "visibly deep switchback");
      assert.equal(Math.sign(end.y - start.y), index % 2 === 0 ? -1 : 1);
      let previousX = start.x;
      for (let n = 1; n <= 100; n++) {
        const t = n / 100;
        const x = cubic(start.x, c1.x, c2.x, end.x, t);
        const y = cubic(start.y, c1.y, c2.y, end.y, t);
        assert.ok(x >= previousX - .0001, "monotone x keeps route progress unambiguous");
        assert.ok(y >= 8 && y <= ROAD_HEIGHT - 8, "16px outer road stays within viewBox");
        previousX = x;
      }
    }
  }
});

test("all four road strokes share a single responsive vector path", () => {
  assert.match(roadComponent, /d=\{road.path\} stroke=\{gradient\("edge"\)\} strokeWidth=\{16\}/);
  assert.match(roadComponent, /d=\{road.path\} stroke="var\(--nav-canvas\)" strokeWidth=\{13.6\}/);
  assert.match(roadComponent, /d=\{road.path\} stroke=\{gradient\("fill"\)\} strokeWidth=\{11.4\}/);
  assert.match(roadComponent, /d=\{road.path\} stroke=\{gradient\("marking"\)\} strokeWidth=\{1.5\}/);
  assert.match(roadComponent, /strokeDasharray="6 6"/);
  assert.match(roadComponent, /gradientUnits="userSpaceOnUse"/);
  assert.match(roadComponent, /transform=\{\x60translate\(\$\{point.x\} \$\{point.y\}\)/);
  assert.match(rule(css, ".desktop-nav .trail-route"), /height:68px/);
  assert.match(rule(css, ".desktop-nav .trail-route"), /overflow:visible/);
  assert.match(rule(css, ".desktop-nav a"), /min-height:112px/);
  assert.match(css, /@media \(min-width:1280px\)\s*{\s*html\s*{\s*scroll-padding-top:158px/);
  assert.match(theme, /\.desktop-nav\s*{\s*--trail-gap: 13px;/);
});

test("a route is inactive for missing or hidden layout and resizes without stale geometry", () => {
  assert.equal(buildNavigationRoad(0, []), null);
  assert.equal(buildNavigationRoad(100, [{ id: "a", x: 50 }]), null);
  assert.equal(buildNavigationRoad(100, [{ id: "a", x: 80 }, { id: "b", x: 60 }]), null);
  assert.equal(buildNavigationRoad(100, [{ id: "a", x: 10 }, { id: "b", x: 120 }]), null);
  const small = exampleRoad(680), large = exampleRoad(1100);
  assert.notEqual(small.path, large.path);
  assert.equal(small.points[1].y, large.points[1].y);
  assert.match(roadComponent, /new ResizeObserver\(scheduleMeasure\)/);
  assert.match(roadComponent, /requestAnimationFrame\(measure\)/);
  assert.match(roadComponent, /observer\?\.disconnect\(\)/);
  assert.match(roadComponent, /cancelAnimationFrame\(frame\)/);
  assert.match(roadComponent, /document.fonts\?\.ready.then\(scheduleMeasure\)/);
});

test("route colors track the true current location, including Resume and endpoints", () => {
  const road = exampleRoad();
  const initial = roadProgress(road, "home");
  assert.equal(initial.offset, 0);
  assert.equal(initial.state(0), "current");
  assert.equal(initial.state(1), "ahead");
  for (const index of [1, 3, 5, 7]) {
    const progress = roadProgress(road, ids[index]);
    assert.equal(progress.offset, road.points[index].x / road.width);
    assert.equal(progress.state(index - 1), "travelled");
    assert.equal(progress.state(index), "current");
    assert.equal(progress.state(index + 1), "ahead");
  }
  const resume = roadProgress(road, "resume");
  assert.equal(resume.state(7), "travelled");
  assert.equal(resume.state(8), "ahead");
  assert.equal(resume.offset, road.points[7].x / road.width);
  const end = roadProgress(road, "contact");
  assert.equal(end.offset, 1);
  assert.equal(end.state(7), "travelled");
  assert.equal(end.state(8), "current");
  const aboutPage = roadProgress(road);
  assert.equal(aboutPage.offset, 0);
  assert.ok(road.points.every((_, i) => aboutPage.state(i) === "ahead"));
  assert.match(headerComponent, /aria-current=\{ariaCurrent\(item.id\)\}/);
  assert.match(headerComponent, /data-road-id=\{item.id\}/);
  assert.match(headerComponent, /<DesktopNavigationRoad navRef=\{desktopNav\} current=\{current\} \/>/);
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
});


test("fixed header and the road use all available width without overflow-prone offsets", () => {
  const header = rule(css, ".site-header");
  assert.match(header, /inset-inline:0;/);
  assert.match(header, /width:100%;/);
  assert.match(header, /max-width:none;/);
  assert.doesNotMatch(header, /left:50%|translateX\(/);
  assert.match(header, /padding:12px clamp\(16px,2.4vw,40px\)/);
  assert.match(rule(css, ".site-header::before"), /inset:-7px 0 -8px/);
  const overrides = [...css.matchAll(/\.site-header\s*\{([^}]*)\}/g)].slice(1);
  for (const [, block] of overrides) {
    assert.doesNotMatch(block, /(?:^|[;\n])\s*(?:max-)?width:/);
  }
  const nav = rule(css, ".desktop-nav");
  assert.match(nav, /flex:1 1 auto;/);
  assert.match(nav, /min-width:0;/);
  assert.match(nav, /justify-content:space-between/);
  assert.match(rule(css, ".desktop-nav .trail-route"), /width:100%/);
  assert.match(rule(theme, ".header-actions"), /flex: none/);
  assert.match(css, /@media\(width < 1280px\)\s*{\s*\.desktop-nav\s*{\s*display:none/);
});

test("hero first name retains original navy, surname uses ocean blue and animated overlays stay blue", () => {
  const page = read("src/app/page.tsx");
  assert.match(page, /\{ text: "DILSHAN" \}/);
  assert.match(page, /\{ text: "BELIGALA\." \}/);
  assert.doesNotMatch(page, /accents:\s*\[0, 8\]/);
  assert.match(rule(css, ".name"), /color:var\(--palette-navy\)/);
  assert.match(rule(css, ".name-accent"), /color:inherit/);
  assert.match(rule(css, ".name>span:nth-child(2)"), /color:var\(--palette-ocean\)/);
  contrast("--palette-navy", "--nav-canvas", 4.5);
  for (const layer of [".glitch-plane-cyan", ".glitch-plane-violet", ".glitch-plane-pixel"]) {
    assert.match(rule(css, layer), /color:\s*var\(--palette-ocean(?:-ink)?\)/);
  }
  contrast("--palette-ocean", "--nav-canvas", 3);
});

test("the requested decorative phrases are removed from the hero and mobile menu", () => {
  for (const path of ["src/app/page.tsx", "src/components/hero-stage.tsx", "src/components/site-header.tsx"]) {
    assert.doesNotMatch(read(path), /INDEPENDENT MIND|CONNECTED WORLD|ENGINEERING × IMAGINATION/i);
  }
  assert.doesNotMatch(css, /\.hero-index|\.mobile-menu-caption/);
  assert.doesNotMatch(theme, /\.mobile-menu-caption/);
  assert.match(read("src/components/hero-stage.tsx"), /<HolographicPortrait pointer=\{pointer\} \/>/);
});
