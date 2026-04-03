'use client';
import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function SoilAnalysisPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const lang = searchParams.get('lang') || 'en';

  useEffect(() => {
    router.push(`/SoilQualityAnalysis?lang=${lang}`);
  }, [lang, router]);

  return null;
}
