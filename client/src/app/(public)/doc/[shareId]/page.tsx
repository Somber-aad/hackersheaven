'use client';

import dynamic from 'next/dynamic';
import { useParams } from 'next/navigation';

const PublicDocViewer = dynamic(() => import('@/components/public/PublicDocViewer'), {
  ssr: false,
});

export default function PublicDocPage() {
  const params = useParams();
  const shareId = params.shareId as string;

  if (!shareId) return null;
  return <PublicDocViewer shareId={shareId} />;
}
