// constants/theme.js
/**
 * Throwmetrix Unified Semantic Design Tokens (2027 Bento & Field-Mode Standard)
 * Single source of truth for colors, typography, spacing, border radii, elevation, motion, and field-mode ergonomics.
 */

export const colors = {
  // Base Canvas & Surfaces
  background: "#080B11",
  backgroundSecondary: "#0B111E",
  surface: "#0F172A",
  surfaceElevated: "#1E293B",
  surfaceHighlight: "#334155",

  // Brand Accents & Neon Gradients
  primary: "#0284C7",
  primaryHover: "#0369A1",
  primaryGlow: "rgba(2, 132, 199, 0.35)",
  cyan: "#00F2FE",
  cyanMuted: "#38BDF8",
  cyanGlow: "rgba(0, 242, 254, 0.25)",

  // Field-Mode High-Contrast Outdoor Tokens (Sunlight readability)
  fieldAccent: "#FACC15", // High-visibility amber/yellow for outdoor ring markings
  fieldTarget: "#38BDF8",
  fieldActive: "#22D3EE",
  fieldWarning: "#FB923C",

  // Typography Tokens
  textPrimary: "#F8FAFC",
  textSecondary: "#94A3B8",
  textMuted: "#64748B",
  textInverse: "#040711",
  textOnPrimary: "#FFFFFF",

  // Status & Feedback Tokens
  success: "#10B981",
  successSurface: "rgba(16, 185, 129, 0.12)",
  danger: "#EF4444",
  dangerSurface: "rgba(239, 68, 68, 0.14)",
  warning: "#F59E0B",
  warningSurface: "rgba(245, 158, 11, 0.12)",
  info: "#00F2FE",
  infoSurface: "rgba(0, 242, 254, 0.12)",

  // Bento Card Borders & Structural Outlines
  card: "#0F172A",
  cardBorder: "rgba(56, 189, 248, 0.2)",
  cardBorderSubtle: "rgba(255, 255, 255, 0.08)",
  cardBorderActive: "#00F2FE",
  divider: "rgba(255, 255, 255, 0.06)",

  // Neutrals
  white: "#FFFFFF",
  black: "#000000",
  lightGray: "#1E293B",
  darkGray: "#0F172A",
  gray: "#64748B",
};

export const typography = {
  sizes: {
    xxs: 10,
    xs: 12,
    sm: 14,
    md: 16,
    lg: 18,
    xl: 20,
    xxl: 24,
    displaySm: 28,
    displayMd: 32,
    displayLg: 40,
    displayXl: 48,
  },
  weights: {
    regular: "400",
    medium: "500",
    semibold: "600",
    bold: "700",
    heavy: "800",
    black: "900",
  },
  lineHeights: {
    tight: 1.15,
    snug: 1.25,
    normal: 1.4,
    relaxed: 1.6,
  },
};

export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  quad: 64,
};

export const radii = {
  none: 0,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  full: 9999,
};

export const elevation = {
  card: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 4,
  },
  glow: {
    shadowColor: "#00F2FE",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 6,
  },
  modal: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.55,
    shadowRadius: 24,
    elevation: 12,
  },
  fieldButton: {
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 8,
    elevation: 8,
  },
};

export const motion = {
  fast: 150,
  normal: 250,
  slow: 400,
};

export const fieldMode = {
  minTouchTarget: 56,
  largeTouchTarget: 68,
  sunlightContrastBorder: "rgba(255, 255, 255, 0.22)",
  touchActiveOpacity: 0.72,
  hapticConfirmDuration: 50,
};

export const theme = {
  colors,
  typography,
  spacing,
  radii,
  elevation,
  motion,
  fieldMode,
};

export default theme;
