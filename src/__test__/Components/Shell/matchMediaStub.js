/* eslint-env vitest */
// jsdom lacks matchMedia, which react-bootstrap Offcanvas needs.
if (!window.matchMedia) {
  window.matchMedia = (query) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  });
}

// Silence known, harmless library warnings that would otherwise flood the test output.
const realWarn = console.warn;
console.warn = (...args) => {
  const first = String(args[0] ?? "");
  if (first.includes("returned the root state") || first.includes("No routes matched") || first.includes("Failed prop type") || first.includes("React Router Future Flag")) return;
  realWarn(...args);
};

const realError = console.error;
console.error = (...args) => {
  const first = String(args[0] ?? "");
  // SidebarProfile declares accountList as an array of shapes but it is an object (source oddity).
  if (first.includes("Failed prop type") && args.join(" ").includes("SidebarProfile")) return;
  realError(...args);
};
