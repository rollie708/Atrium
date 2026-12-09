'use client';

import { useEffect, useLayoutEffect } from 'react';

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/**
 * Switches the whole document to the dark terminal theme while the app is mounted, so the page
 * background, native controls and anything portalled to <body> (dialogs, toasts, the wallet
 * modal) match the app. Leaving the app restores the light site.
 */
export function TerminalTheme() {
  useIsoLayoutEffect(() => {
    const html = document.documentElement;
    const previous = html.dataset.theme;
    html.dataset.theme = 'terminal';
    const meta = document.querySelector('meta[name="theme-color"]');
    const previousColor = meta?.getAttribute('content');
    meta?.setAttribute('content', '#0A0A0A');
    return () => {
      if (previous) html.dataset.theme = previous;
      else delete html.dataset.theme;
      if (meta && previousColor) meta.setAttribute('content', previousColor);
    };
  }, []);
  return null;
}
