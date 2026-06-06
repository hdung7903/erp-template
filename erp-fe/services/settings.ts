'use client';

import { apiFetch } from '@/lib/api-client';

export const settingsService = {
  getConfigs: () => {
    return apiFetch<Record<string, string>>('/api/settings', {
      method: 'GET',
      showErrorToast: false,
    });
  },

  updateConfigs: (configs: Record<string, string>) => {
    return apiFetch<void>('/api/settings', {
      method: 'POST',
      body: JSON.stringify(configs),
    });
  },
};
