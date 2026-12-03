import { afterEach } from "vitest";

// The DOM matchers load only where there is a DOM: importing them costs a second or two
// per test file, which Node-environment tests do not need.
if (typeof document !== "undefined")
  await import("@testing-library/jest-dom/vitest");

if (typeof window !== "undefined") {
  Object.defineProperty(window, "scrollTo", {
    writable: true,
    value: () => {},
  });

  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => {},
    }),
  });
}

// The language choice is mirrored in a cookie; clear it so one test's choice never leaks.
if (typeof document !== "undefined") {
  afterEach(() => {
    document.cookie = "e20e-language=; Path=/; Max-Age=0";
  });
}
