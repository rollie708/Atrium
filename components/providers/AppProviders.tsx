'use client';

import '@rainbow-me/rainbowkit/styles.css';

import { darkTheme, RainbowKitProvider, type Theme } from '@rainbow-me/rainbowkit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { WagmiProvider } from 'wagmi';
import { ConnectGate } from '@/components/layout/ConnectGate';
import { Toaster } from '@/components/ui/Toaster';
import { wagmiConfig } from '@/lib/wagmi';
import { useAtriumStore } from '@/store/useAtriumStore';
import { WalletSync } from './WalletSync';

const baseTheme = darkTheme({
  accentColor: '#0D9488',
  accentColorForeground: '#0A0A0A',
  borderRadius: 'medium',
  overlayBlur: 'small',
  fontStack: 'system',
});

/** RainbowKit in the terminal palette: #141414 sheet, #2A2A2A hairlines, teal accent with near-black text. */
const atriumTheme: Theme = {
  ...baseTheme,
  colors: {
    ...baseTheme.colors,
    modalBackground: '#141414',
    modalBorder: '#2A2A2A',
    generalBorder: '#2A2A2A',
    generalBorderDim: '#1F1F1F',
    menuItemBackground: '#1A1A1A',
    modalBackdrop: 'rgba(0, 0, 0, 0.66)',
    modalText: '#F5F5F5',
    modalTextSecondary: '#A3A3A3',
    modalTextDim: '#808080',
    actionButtonSecondaryBackground: '#1A1A1A',
    actionButtonBorder: '#2A2A2A',
    actionButtonBorderMobile: '#2A2A2A',
    closeButtonBackground: '#1A1A1A',
    closeButton: '#A3A3A3',
    profileForeground: '#141414',
    profileAction: '#1A1A1A',
    profileActionHover: '#222222',
    connectButtonBackground: '#141414',
    connectButtonInnerBackground: '#1A1A1A',
    connectButtonText: '#F5F5F5',
    downloadTopCardBackground: '#1A1A1A',
    downloadBottomCardBackground: '#141414',
    selectedOptionBorder: 'rgba(13, 148, 136, 0.6)',
    connectionIndicator: '#2DD4BF',
    standby: '#A3A3A3',
  },
  fonts: { body: 'var(--font-geist-sans), Inter, ui-sans-serif, system-ui, sans-serif' },
  radii: { ...baseTheme.radii, modal: '16px', modalMobile: '16px', actionButton: '10px', menuButton: '10px' },
  shadows: {
    ...baseTheme.shadows,
    dialog: '0 1px 0 rgba(255, 255, 255, 0.04) inset, 0 40px 100px -30px rgba(0, 0, 0, 0.9)',
    profileDetailsAction: 'none',
  },
};

export default function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(useAtriumStore.persist.rehydrate()).then(() => {
      if (cancelled) return;
      useAtriumStore.setState({ hydrated: true });
      const s = useAtriumStore.getState();
      if (s.isConnected && s.deskStatus === 'idle') s.loadDesk();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider
          theme={atriumTheme}
          modalSize="compact"
          appInfo={{
            appName: 'Atrium',
            disclaimer: ({ Text }) => (
              <Text>Connecting shares your address only. Atrium never signs or executes anything without your approval.</Text>
            ),
          }}
        >
          <MotionConfig reducedMotion="user">
            <WalletSync />
            <ConnectGate>{children}</ConnectGate>
            <Toaster />
          </MotionConfig>
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  );
}
