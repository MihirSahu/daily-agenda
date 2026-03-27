"use client";

import { useEffect, useState } from "react";

export function useTheme() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const nextThemeIsDark = stored ? stored === "dark" : prefersDark;

    setIsDark(nextThemeIsDark);
    document.documentElement.classList.toggle("dark", nextThemeIsDark);
  }, []);

  function toggleTheme() {
    setIsDark((currentValue) => {
      const nextValue = !currentValue;
      document.documentElement.classList.toggle("dark", nextValue);
      localStorage.setItem("theme", nextValue ? "dark" : "light");
      return nextValue;
    });
  }

  return { isDark, toggleTheme };
}
