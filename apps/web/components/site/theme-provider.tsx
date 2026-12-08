"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

/**
 * Light, dark or system theme, stored per browser.
 *
 * The light theme's class is `theme-light`, not `light`: `.light` is reserved for wrappers
 * that force light mode inside a dark page (see the `dark` variant in app/globals.css).
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      value={{ light: "theme-light", dark: "dark" }}
    >
      {children}
    </NextThemesProvider>
  );
}
