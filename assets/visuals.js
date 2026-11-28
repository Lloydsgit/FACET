/* Local SVG diagrams. No external images, so every visual works offline. */

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function mapPoint(point, width, height, pad) {
  return {
    x: pad + point.x * (width - pad * 2),
    y: pad + point.y * (height - pad * 2),
  };
}

function pathFrom(points, width, height, pad, close) {
  return points.map((point, index) => {
    const p = mapPoint(point, width, height, pad);
    return (index ? "L" : "M") + p.x.toFixed(1) + " " + p.y.toFixed(1);
  }).join(" ") + (close ? " Z" : "");
}

export function faceMapSvg(result, report) {
  const width = 360;
  const height = 300;
  const pad = 24;
  const points = (result && result.landmarks) || [];
  const hasPoints = points.length >= 68;
  const shape = report && report.shape ? report.shape.name : "Face";
  let map = "";
  if (hasPoints) {
    const jaw = pathFrom(points.slice(0, 17), width, height, pad, false);
    const leftBrow = pathFrom(points.slice(17, 22), width, height, pad, false);
    const rightBrow = pathFrom(points.slice(22, 27), width, height, pad, false);
    const leftEye = pathFrom(points.slice(36, 42), width, height, pad, true);
    const rightEye = pathFrom(points.slice(42, 48), width, height, pad, true);
    const mouth = pathFrom(points.slice(48, 60), width, height, pad, true);
    const mid = (mapPoint(points[0], width, height, pad).x + mapPoint(points[16], width, height, pad).x) / 2;
    const chin = mapPoint(points[8], width, height, pad);
    const nose = mapPoint(points[33], width, height, pad);
    const leftCheek = mapPoint(points[2], width, height, pad);
    const rightCheek = mapPoint(points[14], width, height, pad);
    const dots = [8, 19, 24, 30, 33, 36, 39, 42, 45, 48, 54].map((i) => {
      const p = mapPoint(points[i], width, height, pad);
      return '<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="2.1" fill="#ff5a1f"/>';
    }).join("");
    map =
      '<path d="' + jaw + '" fill="none" stroke="#ffe3c9" stroke-width="1.5" stroke-opacity=".7"/>' +
      '<path d="' + leftBrow + '" fill="none" stroke="#ffe3c9" stroke-width="1.1" stroke-opacity=".45"/>' +
      '<path d="' + rightBrow + '" fill="none" stroke="#ffe3c9" stroke-width="1.1" stroke-opacity=".45"/>' +
      '<path d="' + leftEye + '" fill="#ff5a1f" fill-opacity=".12" stroke="#ff5a1f" stroke-width="1.2"/>' +
      '<path d="' + rightEye + '" fill="#ff5a1f" fill-opacity=".12" stroke="#ff5a1f" stroke-width="1.2"/>' +
      '<path d="' + mouth + '" fill="#ff5a1f" fill-opacity=".1" stroke="#ff5a1f" stroke-width="1.2"/>' +
      '<path d="M' + mid.toFixed(1) + ' 38V262" stroke="#c98a5b" stroke-width="1" stroke-dasharray="3 5" stroke-opacity=".8"/>' +
      '<path d="M' + (leftCheek.x - 12).toFixed(1) + ' ' + leftCheek.y.toFixed(1) + 'h24M' + (rightCheek.x - 12).toFixed(1) + ' ' + rightCheek.y.toFixed(1) + 'h24" stroke="#c98a5b" stroke-width="1.2" stroke-opacity=".8"/>' +
      '<path d="M' + (chin.x - 13).toFixed(1) + ' ' + chin.y.toFixed(1) + 'h26" stroke="#ffe3c9" stroke-width="1.4"/>' +
      dots +
      '<text x="' + (mid + 6).toFixed(1) + '" y="50" fill="#c98a5b" font-family="monospace" font-size="7" letter-spacing="1.2">SYMMETRY</text>' +
      '<text x="' + (leftCheek.x - 34).toFixed(1) + '" y="' + (leftCheek.y - 10).toFixed(1) + '" fill="#c98a5b" font-family="monospace" font-size="7">CHEEK</text>' +
      '<text x="' + (chin.x - 12).toFixed(1) + '" y="' + (chin.y + 17).toFixed(1) + '" fill="#ffe3c9" fill-opacity=".65" font-family="monospace" font-size="7">JAW / CHIN</text>' +
      '<text x="' + (nose.x + 8).toFixed(1) + '" y="' + (nose.y + 3).toFixed(1) + '" fill="#ff5a1f" font-family="monospace" font-size="7">NOSE</text>';
  } else {
    map =
      '<ellipse cx="180" cy="150" rx="76" ry="104" fill="none" stroke="#ffe3c9" stroke-width="1.4" stroke-opacity=".55"/>' +
      '<path d="M180 60v180M118 150h124" stroke="#c98a5b" stroke-width="1" stroke-dasharray="3 5"/>' +
      '<text x="196" y="70" fill="#c98a5b" font-family="monospace" font-size="7">MAP UNAVAILABLE</text>';
  }
  return (
    '<svg class="face-map-svg" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Facial feature map for a ' + esc(shape) + ' face">' +
      '<title>Facial feature map</title>' +
      '<defs><radialGradient id="faceMapHalo" cx=".7" cy=".2" r=".8"><stop offset="0" stop-color="#ff5a1f" stop-opacity=".16"/><stop offset="1" stop-color="#ff5a1f" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="360" height="300" rx="18" fill="#1c0e07"/>' +
      '<rect width="360" height="300" rx="18" fill="url(#faceMapHalo)"/>' +
      '<path d="M18 48h24M18 48v24M342 48h-24M342 48v24" stroke="#ff5a1f" stroke-width="1.4" opacity=".65"/>' +
      '<text x="24" y="25" fill="#ffe3c9" fill-opacity=".45" font-family="monospace" font-size="8" letter-spacing="2">FACET / FEATURE MAP</text>' +
      map +
      '<text x="24" y="282" fill="#ffe3c9" fill-opacity=".5" font-family="monospace" font-size="7">68-POINT LANDMARK READ</text>' +
    '</svg>'
  );
}
