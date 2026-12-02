function cssVar(name, fallback) {
  if (typeof window === "undefined") return fallback;
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export const BLUE = cssVar("--color-blue", "#312986");
export const BACKGROUND = "#ffffff";
