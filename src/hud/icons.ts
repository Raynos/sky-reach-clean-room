/** Hand-drawn SVG icons (24×24, currentColor). */
const svg = (body: string, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${extra}>${body}</svg>`;

export const ICON: Record<string, string> = {
  // war fan: ribs spreading from a pivot
  fan: svg('<path d="M12 20.5 2.8 9.2A12.4 12.4 0 0 1 21.2 9.2Z" fill="currentColor" fill-opacity=".28"/><path d="M12 20.5 7 5.4M12 20.5 12 3.9M12 20.5 17 5.4"/><circle cx="12" cy="20.5" r="1.3" fill="currentColor"/>'),
  glaive: svg('<path d="M4 20 15 9"/><path d="M14 10c0-4 2.5-6.5 6.5-6.5C20.5 7.5 18 10 14 10Z" fill="currentColor" fill-opacity=".3"/><path d="m6.5 15 2.5 2.5"/>'),
  maul: svg('<path d="M5 20 13.5 11.5"/><rect x="11.5" y="3.5" width="9" height="7" rx="1.6" transform="rotate(45 16 7)" fill="currentColor" fill-opacity=".3"/>'),
  gust: svg('<path d="M3 8.5h9.5a3 3 0 1 0-3-3"/><path d="M3 12.5h14.5a3.2 3.2 0 1 1-3.2 3.2"/><path d="M3 16.5h6"/>'),
  whirl: svg('<path d="M12 4a8 8 0 1 1-8 8"/><path d="M12 8a4 4 0 1 1-4 4"/><path d="m4 7.5.2 4.6 4.3-1.4"/>'),
  slam: svg('<path d="M12 3v10M7.5 9 12 13.5 16.5 9"/><path d="M3.5 19.5 7 16l2.5 3 2.5-4 2.5 4 2.5-3 3.5 3.5"/>'),
  dodge: svg('<path d="m5 6 6 6-6 6M12.5 6l6 6-6 6"/>'),
  boost: svg('<path d="M13 2.5 5.5 13.5H11l-1.5 8 8.5-12H12.5Z" fill="currentColor" fill-opacity=".3"/>'),
  jump: svg('<path d="m5.5 12.5 6.5-7 6.5 7"/><path d="m8 18.5 4-4.2 4 4.2"/>'),
  board: svg('<path d="M2.5 14.5c3.2 2.4 15 2.6 19-1.2-3.5-.4-6.5-1.4-9-3.2C9 12.6 6 14 2.5 14.5Z" fill="currentColor" fill-opacity=".3"/><path d="M6 19h7M16 19h2.5"/>'),
  swap: svg('<path d="M4 8.5h13.5l-3.2-3.3M20 15.5H6.5l3.2 3.3"/>'),
  bolt: svg('<path d="M3.5 20.5 17 7"/><path d="m14 4 6 .1.1 5.9" /><path d="m3.5 16.5.2 4 3.8.2"/>'),
  hawk: svg('<path d="M2.5 9.5 12 13l9.5-7.5L14.5 20 12 13" fill="currentColor" fill-opacity=".28"/>'),
  pistol: svg('<path d="M3 7.5h14.5l3 2.2H13l-2 3.8H7.5l-1 5.5H3Z" fill="currentColor" fill-opacity=".28"/>'),
  aim: svg('<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v4M12 17.5v4M2.5 12h4M17.5 12h4"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
  tonic: svg('<path d="M9.5 3.5h5M10.5 3.5v4.2L6 16.5a3 3 0 0 0 2.7 4.3h6.6A3 3 0 0 0 18 16.5l-4.5-8.8V3.5"/><path d="M7.4 14.5h9.2l1.4 3-1 2.5H7l-1-2.5Z" fill="currentColor" fill-opacity=".4" stroke="none"/>'),
  talk: svg('<path d="M4 5.5h16v10.5H11l-4.5 3.5V16H4Z" fill="currentColor" fill-opacity=".25"/><path d="M8 9.5h8M8 12.5h5"/>'),
  hand: svg('<path d="M8 12.5V6a1.6 1.6 0 0 1 3.2 0v5M11.2 10V4.6a1.6 1.6 0 0 1 3.2 0V10M14.4 10.5V6.2a1.6 1.6 0 0 1 3.2 0V14c0 4-2.2 6.5-6 6.5-3 0-4.6-1.6-6.2-4.6L4 13.2a1.5 1.5 0 0 1 2.5-1.6L8 13.5"/>'),
  bag: svg('<path d="M5 9.5h14l1 9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19Z" fill="currentColor" fill-opacity=".25"/><path d="M8.5 9.5V7a3.5 3.5 0 0 1 7 0v2.5M9.5 14h5"/>'),
  scroll: svg('<path d="M7 4h11.5v13.5a2.5 2.5 0 0 1-2.5 2.5H5.5A2.5 2.5 0 0 0 8 17.5V6.5A2.5 2.5 0 0 0 5.5 4 2 2 0 0 0 3.5 6v1.5H8" fill="currentColor" fill-opacity=".2"/><path d="M11 9h4.5M11 12.5h4.5"/>'),
  map: svg('<path d="m3.5 6.5 5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2Z" fill="currentColor" fill-opacity=".22"/><path d="M9 4.5v13M15 6.5v13"/>'),
  gear: svg('<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M18.5 5.5l-1.8 1.8M7.3 16.7l-1.8 1.8"/>'),
  char: svg('<circle cx="12" cy="7.5" r="3.6" fill="currentColor" fill-opacity=".25"/><path d="M4.5 20.5c.6-4.2 3.4-6.5 7.5-6.5s6.9 2.3 7.5 6.5"/>'),
  bell: svg('<path d="M6 16.5c1-1.4 1.2-3 1.2-5.5a4.8 4.8 0 0 1 9.6 0c0 2.5.2 4.1 1.2 5.5Z" fill="currentColor" fill-opacity=".25"/><path d="M10 19.5a2 2 0 0 0 4 0"/>'),
  shrine: svg('<path d="M12 3c2.4 3 3.6 5 3.6 7a3.6 3.6 0 0 1-7.2 0c0-2 1.2-4 3.6-7Z" fill="currentColor" fill-opacity=".3"/><path d="M6 20.5h12M8 20.5v-4h8v4"/>'),
  chest: svg('<path d="M4 10.5a4.5 4.5 0 0 1 4.5-4.5h7A4.5 4.5 0 0 1 20 10.5V19H4Z" fill="currentColor" fill-opacity=".25"/><path d="M4 12h16M12 10.5v3.5"/>'),
  catch: svg('<path d="M12 3v9M8 8.5l4 4 4-4"/><path d="M2.5 16.5c3.2 2.4 15 2.6 19-1.2" /><path d="M5 20.5h14"/>'),
};
