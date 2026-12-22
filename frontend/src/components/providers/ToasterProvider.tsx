'use client';

import { useState, useEffect } from 'react';
import { Toaster } from 'react-hot-toast';

export default function ToasterProvider() {
  const [isMobile, setIsMobile] = useState(false);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsClient(true);
    
    // Check initial viewport size
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    
    checkMobile();
    
    // Listen for resize events
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Only render after client-side hydration
  if (!isClient) {
    return null;
  }

  return (
    <Toaster
      position={isMobile ? 'top-center' : 'bottom-center'}
      toastOptions={{
        duration: 3000,
        style: {
          background: 'hsl(var(--foreground))',
          color: 'hsl(var(--background))',
          borderRadius: 'var(--radius-lg)',
          fontWeight: 600,
        },
        success: {
          duration: 3000,
          iconTheme: {
            primary: 'hsl(var(--background))',
            secondary: 'hsl(var(--foreground))',
          },
        },
        error: {
          duration: 4000,
          iconTheme: {
            primary: 'hsl(var(--background))',
            secondary: 'hsl(var(--foreground))',
          },
        },
      }}
    />
  );
}
