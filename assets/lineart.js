/* Local single-line generators for outfit icons and the body outline.
   Every shape is drawn with thin strokes; no photos, fills or requests. */

const ACCENT = "#ffb27a";
const MID = "#c98a5b";
const INK = "#ffe3c9";

const ICONS = {
  minimal: [
    [
      "M16 12L20 9L24 12L28 9L32 12L35 17L31 20L31 38L17 38L17 20L13 17Z",
      "M20 12Q24 17 28 12",
    ],
    [
      "M16 12L20 9L24 12L28 9L32 12L34 18L31 21L32 38L16 38L17 21L14 18Z",
      "M24 12V38",
      "M20 18H28",
    ],
    [
      "M16 13L20 10L24 13L28 10L32 13L35 18L31 21L31 38L17 38L17 21L13 18Z",
      "M19 13Q24 20 29 13",
      "M18 27H30",
    ],
  ],
  classic: [
    [
      "M17 11L24 9L31 11L34 18L31 21L33 38L24 34L15 38L17 21L14 18Z",
      "M24 10L20 22L24 27L28 22Z",
    ],
    [
      "M18 11L24 9L30 11L32 18L31 38L24 35L17 38L16 18Z",
      "M24 10V35",
      "M20 20L24 24L28 20",
    ],
    [
      "M16 10L24 8L32 10L35 17L32 21L34 41L24 37L14 41L16 21L13 17Z",
      "M24 9V37",
      "M18 24H30",
    ],
  ],
  street: [
    [
      "M17 13Q24 8 31 13L34 19L31 22L33 38L15 38L17 22L14 19Z",
      "M18 14Q24 24 30 14",
      "M19 29H29",
    ],
    [
      "M16 12L21 9L24 12L27 9L32 12L35 18L31 21L32 34L16 34L17 21L13 18Z",
      "M24 13V34",
      "M18 28H30",
    ],
    [
      "M16 12L20 9L24 12L28 9L32 12L35 17L31 20L33 39L15 39L17 20L13 17Z",
      "M24 12V39",
      "M18 17H30",
      "M20 26H28V31H20Z",
    ],
  ],
  creative: [
    [
      "M17 10L24 8L31 10L34 17L32 21L34 41L24 37L14 41L16 21L14 17Z",
      "M24 9V37",
      "M18 23H30",
      "M20 31H28",
    ],
    [
      "M16 12L24 9L32 12L36 20L31 23L34 40L24 36L14 40L17 23L12 20Z",
      "M24 10V36",
      "M17 23L24 28L31 23",
    ],
    [
      "M16 11L24 8L32 11L35 18L31 21L33 39L15 39L17 21L13 18Z",
      "M24 9V39",
      "M18 19H22V25H18Z",
      "M26 19H30V25H26Z",
    ],
  ],
  athletic: [
    [
      "M16 12L21 9L24 12L27 9L32 12L35 18L31 21L32 38L16 38L17 21L13 18Z",
      "M24 13V38",
      "M19 17L24 20L29 17",
    ],
    [
      "M17 12L21 9L24 12L27 9L31 12L34 18L31 21L32 38L16 38L17 21L14 18Z",
      "M24 12V38",
      "M20 18H28",
    ],
    [
      "M16 12L20 9L24 12L28 9L32 12L35 17L31 20L31 38L17 38L17 20L13 17Z",
      "M20 12L24 18L28 12",
      "M20 12V16H28V12",
    ],
  ],
};

function iconSvg(paths) {
  return (
    '<svg class="outfit-icon-svg" viewBox="0 0 48 48" aria-hidden="true" focusable="false">' +
      '<g fill="none" stroke="currentColor" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke">' +
        paths.map((d) => '<path d="' + d + '"/>').join("") +
      "</g>" +
    "</svg>"
  );
}

export function outfitIcon(styleKey, index = 0) {
  const set = ICONS[styleKey] || ICONS.minimal;
  return iconSvg(set[index % set.length]);
}

export function bodyOutlineSvg(gender = "unspecified", build = "average") {
  const shoulder = { slim: 18, average: 22, athletic: 26, broad: 30 }[build] || 22;
  const hip = { slim: 18, average: 21, athletic: 23, broad: 25 }[build] || 21;
  const shift = gender === "man" ? 1 : gender === "woman" ? -1 : 0;
  const s = shoulder + shift;
  const h = hip + shift;
  const L = 120 - s;
  const R = 120 + s;
  const HL = 120 - h;
  const HR = 120 + h;
  const guide = (y, label) =>
    '<path d="M' + (L - 18) + ' ' + y + 'H' + (R + 18) + '" opacity=".35"/>' +
    '<text x="' + (L - 22) + '" y="' + (y - 5) + '" text-anchor="end" fill="' + MID + '" font-family="monospace" font-size="6" letter-spacing="1.1">' + label + "</text>";

  return (
    '<svg class="body-outline-svg" viewBox="0 0 240 360" role="img" aria-label="Single-line body outline">' +
      '<rect width="240" height="360" fill="#100805"/>' +
      '<g fill="none" stroke="' + ACCENT + '" stroke-width="0.9" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke">' +
        '<path d="M120 28a22 22 0 1 0 0 44a22 22 0 1 0 0-44"/>' +
        '<path d="M110 72V90M130 72V90"/>' +
        '<path d="M' + L + ' 104C' + (L + 12) + ' 96 ' + (R - 12) + ' 96 ' + R + ' 104L' + (R + 6) + ' 170C' + (R + 8) + ' 194 ' + (R + 4) + ' 214 ' + HR + ' 232H' + HL + 'C' + (L - 4) + ' 214 ' + (L - 8) + ' 194 ' + (L - 6) + ' 170Z"/>' +
        '<path d="M' + L + ' 104C' + (L - 10) + ' 132 ' + (L - 14) + ' 168 ' + (L - 16) + ' 206L' + (L - 8) + ' 208C' + (L - 4) + ' 170 ' + (L + 2) + ' 136 ' + (L + 10) + ' 108"/>' +
        '<path d="M' + R + ' 104C' + (R + 10) + ' 132 ' + (R + 14) + ' 168 ' + (R + 16) + ' 206L' + (R + 8) + ' 208C' + (R + 4) + ' 170 ' + (R - 2) + ' 136 ' + (R - 10) + ' 108"/>' +
        '<path d="M' + HL + ' 232L' + (HL - 2) + ' 330H' + (HL + 20) + 'L120 254L' + (HR - 20) + ' 330H' + (HR + 2) + 'L' + HR + ' 232"/>' +
        '<path d="M' + (HL - 6) + ' 338H' + (HL + 22) + 'M' + (HR - 22) + ' 338H' + (HR + 6) + '"/>' +
        '<path d="M120 94V226" opacity=".3"/>' +
      "</g>" +
      '<g fill="none" stroke="' + MID + '" stroke-width="0.65" stroke-linecap="round" vector-effect="non-scaling-stroke">' +
        guide(104, "SHOULDER") + guide(190, "WAIST") + guide(232, "HIP") +
      "</g>" +
      '<text x="16" y="20" fill="' + INK + '" fill-opacity=".55" font-family="monospace" font-size="7" letter-spacing="1.6">FACET / BODY LINE</text>' +
    "</svg>"
  );
}
