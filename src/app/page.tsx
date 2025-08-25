'use client';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';

export default function HomePage() {
  const router = useRouter();
  const { loading, user, role } = useAuth();

  useEffect(() => {
    if (!loading) {
      if (user && role) {
        router.replace(`/dashboard/${role}`);
      } else {
        router.replace('/login');
      }
    }
  }, [loading, user, role, router]);

  return (
    <div className="flex h-screen w-full items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-primary border-t-transparent"></div>
        <p className="text-muted-foreground">Loading EduAI...</p>
      </div>
    </div>
  );
}
