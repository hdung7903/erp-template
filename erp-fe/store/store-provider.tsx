'use client';

import React, { useEffect } from 'react';
import { Provider } from 'react-redux';
import { store } from './index';
import { initializeAuth } from './auth-slice';

export const StoreProvider = ({ children }: { children: React.ReactNode }) => {
  useEffect(() => {
    // Initialize Auth state from LocalStorage on mount
    store.dispatch(initializeAuth());
  }, []);

  return <Provider store={store}>{children}</Provider>;
};
