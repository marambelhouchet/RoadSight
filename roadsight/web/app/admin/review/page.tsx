import { Suspense } from 'react';
import { ReviewQueue } from '@/components/admin/review/review-queue';

export default function AdminReviewPage() {
  return (
    <Suspense fallback={null}>
      <ReviewQueue />
    </Suspense>
  );
}
