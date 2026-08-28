'use client';

import dynamic from 'next/dynamic';

const MyCountdownApp = dynamic(
  () => import('@/components/MyCountdownApp').then((mod) => mod.MyCountdownApp),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-[#F7F8FD] dark:bg-gray-950 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-600 rounded-full animate-spin" />
      </div>
    ),
  }
);

export default function Home() {
  return <MyCountdownApp />;
}
