/** A 90° clockwise turn about O, in SVG's downward-positive coordinate system. */
export function rotationChart(): string {
  const ticks = Array.from({ length: 72 }, (_, i) => {
    const major = i % 6 === 0;
    return `<path d="M0 -103v${major ? 7 : 3}" transform="rotate(${5 * i})"/>`;
  }).join('');
  return `<svg class="rotation-chart" viewBox="0 0 412 236" aria-hidden="true" fill="none">
    <g transform="translate(204 118)">
      <g class="chart-grid"><circle r="104"/><circle r="94"/><circle r="53" stroke-dasharray="2 6"/>
        <path d="M-184 0h368M0 -115v230M-86 -86 86 86M-86 86 86 -86" stroke-dasharray="2 7"/>${ticks}</g>
      <g class="chart-stars"><path d="M-160 -44h8m-4 -4v8m264 72h8m-4 -4v8m22 -89h6m-3 -3v6"/>
        <circle cx="-128" cy="52" r="1.7"/><circle cx="145" cy="57" r="1.5"/><circle cx="-135" cy="-72" r="1.3"/></g>
      <path class="chart-original" d="M0 0 -62 -61 -14 -75Z"/>
      <path class="chart-turned" d="M0 0 61 -62 75 -14Z"/>
      <path class="chart-angle" d="M-24.2 -23.9A34 34 0 0 1 23.9 -24.2m-5 -.8 5 .8 -.5 -5"/>
      <circle class="chart-vertex" cx="-62" cy="-61" r="3.6"/>
      <circle class="chart-target" cx="61" cy="-62" r="4.1"/>
      <path class="chart-origin" d="M-6 0H6M0 -6V6"/><text x="-18" y="18">O</text><text x="-12" y="-41">90°</text>
    </g></svg>`;
}
