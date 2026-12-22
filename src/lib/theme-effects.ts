import type { ResolvedTheme } from "./theme";

export const effectPalettes = {
  dark: {
    field: {
      cyan: "#49e5ff", violet: "#ae91ff", mixed: "#9cb5ff", signal: "#dcf9ff",
      idle: ["#8c83b2", "#78a5bd", "#bfd0dd"],
    },
    code: {
      keyword: "#b99bff", function: "#49e5ff", type: "#d9f7ff",
      string: "#a2a7ff", symbol: "#829cb6", variable: "#8bc9ea",
    },
    codeOpacity: 1,
  },
  light: {
    field: {
      cyan: "#197992", violet: "#41634F", mixed: "#64716F", signal: "#146177",
      idle: ["#A9B6A0", "#64716F", "#D9D2C5"],
    },
    code: {
      keyword: "#41634F", function: "#146177", type: "#162632",
      string: "#304D3C", symbol: "#596860", variable: "#146177",
    },
    codeOpacity: .81,
  },
} as const satisfies Record<ResolvedTheme, {
  field: Record<"cyan" | "violet" | "mixed" | "signal", string> & { idle: readonly [string, string, string] };
  code: Record<"keyword" | "function" | "type" | "string" | "symbol" | "variable", string>;
  codeOpacity: number;
}>;

export type FieldPalette = (typeof effectPalettes)[ResolvedTheme]["field"];
export type CodePalette = (typeof effectPalettes)[ResolvedTheme]["code"];
