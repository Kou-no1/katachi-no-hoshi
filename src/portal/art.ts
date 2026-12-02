/** Geometry illustrations are local vector diagrams, also used in the catalogue. */
const forms: Record<string, string> = {
  angle:
    '<path d="M26 78h98M26 78l72-53" fill="none" stroke="#245c53" stroke-width="5"/><path d="M53 78a27 27 0 0 0-5-16" fill="none" stroke="#ce6b43" stroke-width="4"/><circle cx="26" cy="78" r="5" fill="#245c53"/>',
  turn: '<path d="M28 73V21h19v34h28v18Z" fill="#66a993"/><path d="M80 78h44V37h-16v23H80Z" fill="#e7a17c"/><path d="M62 26q25-17 43 2l-9-1m9 1-2-9" fill="none" stroke="#28564c" stroke-width="2"/>',
  net: '<g fill="#9bbfae" stroke="#325c52" stroke-width="2"><path d="M22 39h24v24H22zM46 39h24v24H46zM70 39h24v24H70zM94 39h24v24H94z"/><path d="M46 15h24v24H46zM46 63h24v24H46z" fill="#ecc58b"/></g>',
  tiles:
    '<g stroke="#f7f4e8" stroke-width="2"><path fill="#2c7969" d="M25 40h46v23H25zM48 63h46v23H48z"/><path fill="#75b5a1" d="M71 40h46v23H71zM48 17h23v23H48z"/><path fill="#e4af6b" d="M71 17h23v23H71zM94 63h23v23H94z"/></g>',
  lines:
    '<g stroke="#438976" stroke-width="6"><path d="m19 66 85-51m-70 69 85-51"/></g><path d="m53 45 22 37" stroke="#ca7953" stroke-width="4"/>',
  view: '<path fill="#d7c58c" d="m40 38 35-20 35 20-35 20Z"/><path fill="#80ac99" d="m40 38 35 20v35L40 73Z"/><path fill="#4e8a78" d="m75 58 35-20v35L75 93Z"/>',
  mirror:
    '<path d="M70 10v80" stroke="#355c54" stroke-dasharray="3 4"/><path d="M22 67 57 23v44Z" fill="#83b4a3"/><path d="M118 67 83 23v44Z" fill="#d9a27e"/>',
  quad: '<path d="M20 72 43 24h80L99 72Z" fill="#9ac4b3" stroke="#37695e" stroke-width="2"/><path d="m20 72 103-48" stroke="#fff9e9" stroke-dasharray="4 3"/>',
  position:
    '<path d="M15 69h42V27h63" fill="none" stroke="#a0bb91" stroke-width="8"/><circle cx="15" cy="69" r="8" fill="#286454"/><path d="m109 17 13 10-13 10" fill="none" stroke="#bd754c" stroke-width="4"/>',
};
const keys: Record<string, string> = {
  P08: 'turn',
  P09: 'mirror',
  P10: 'position',
  P13: 'view',
  E08: 'quad',
  E09: 'angle',
  E10: 'lines',
  E11: 'net',
  E12: 'tiles',
  hirosa: 'tiles',
};
export function diagram(unit: string) {
  return (
    '<svg class="portal-diagram" aria-hidden="true" viewBox="0 0 144 100">' +
    forms[keys[unit] ?? 'turn'] +
    '</svg>'
  );
}
