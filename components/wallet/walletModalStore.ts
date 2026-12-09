'use client';

import { create } from 'zustand';

/** Whether Atrium's connect modal is open. Any trigger can open it; the modal lives in AppProviders. */
export const useWalletModal = create<{ open: boolean }>(() => ({ open: false }));

export const openWalletModal = () => useWalletModal.setState({ open: true });
export const closeWalletModal = () => useWalletModal.setState({ open: false });
