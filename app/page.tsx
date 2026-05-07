"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/avatar');
  }, [router]);

  return (
    <div className="w-screen h-screen flex items-center justify-center bg-white">
      <div className="text-gray-900">Redirecting to Call Configuration...</div>
    </div>
  );
}
