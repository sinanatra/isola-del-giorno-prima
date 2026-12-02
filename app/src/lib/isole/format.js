// Canvas aspect ratios (width / height). The height stays fixed.
export const FORMATS = {
  "3:4": 3 / 4,
  "9:16": 9 / 16,
};
export const DEFAULT_FORMAT = "3:4";

// Non-default formats use suffixed data files: contours1_916.json, image1_916.jpg
export const fileSuffix = (format) =>
  format === DEFAULT_FORMAT ? "" : `_${format.replace(":", "")}`;

// Sizes are calibrated against the height, so only the width changes
export function canvasSize(format, height) {
  const ratio = FORMATS[format] ?? FORMATS[DEFAULT_FORMAT];
  return { W: Math.round(height * ratio), H: height };
}

export function nextFormat(format) {
  const keys = Object.keys(FORMATS);
  return keys[(keys.indexOf(format) + 1) % keys.length];
}
