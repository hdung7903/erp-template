'use client';

import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { toast } from 'sonner';
import { useI18n } from '@/lib/i18n';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export function ApiStatusIndicator() {
  const { t } = useI18n();
  const [isOnline, setIsOnline] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(false);

  const checkApiStatus = async () => {
    if (isChecking) return;
    
    setIsChecking(true);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const response = await fetch(`${API_BASE_URL}/api/v1/actuator/health`, {
        method: 'GET',
        signal: controller.signal,
      }).catch(() => null);

      clearTimeout(timeoutId);

      const newStatus = response?.ok || false;
      
      if (isOnline === false && newStatus === true) {
        toast.success(t('common.apiConnection'), {
          description: t('common.successfullyConnectedToThe'),
        });
      } else if (isOnline === true && newStatus === false) {
        toast.error(t('common.apiConnectionLost'), {
          description: t('common.cannotConnectToThe'),
        });
      } else if (isOnline === null && newStatus === false) {
        toast.error(t('common.backendUnavailable'), {
          description: t('common.cannotConnectToPlease', { API_BASE_URL }),
          duration: 10000,
        });
      }

      setIsOnline(newStatus);
    } catch (error) {
      setIsOnline(false);
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    const first = setTimeout(checkApiStatus, 0);
    const interval = setInterval(checkApiStatus, 30000); // Check every 30s
    return () => {
      clearTimeout(first);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- poll with the initial closure
  }, []);

  if (isOnline === null) {
    return null; // Don't show anything while initial check
  }

  if (isOnline) {
    return null; // Don't show indicator when online
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-5 duration-300">
      <div className="bg-rose-600 text-white rounded-xl px-4 py-3 shadow-lg flex items-center gap-3 border border-rose-700">
        <WifiOff className="h-5 w-5 animate-pulse" />
        <div className="text-sm">
          <p className="font-semibold">{t('common.backendUnavailable')}</p>
          <p className="text-xs text-rose-100">{t('common.pleaseStartTheServer')}</p>
        </div>
      </div>
    </div>
  );
}
