'use client';

import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { toast } from 'sonner';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export function ApiStatusIndicator() {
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
        toast.success('Kết nối API', {
          description: 'Đã kết nối thành công đến máy chủ',
        });
      } else if (isOnline === true && newStatus === false) {
        toast.error('Mất kết nối API', {
          description: 'Không thể kết nối đến máy chủ',
        });
      } else if (isOnline === null && newStatus === false) {
        toast.error('Backend không khả dụng', {
          description: `Không thể kết nối đến ${API_BASE_URL}. Vui lòng khởi động backend.`,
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
          <p className="font-semibold">Backend không khả dụng</p>
          <p className="text-xs text-rose-100">Vui lòng khởi động server</p>
        </div>
      </div>
    </div>
  );
}
