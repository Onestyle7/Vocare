import AssistantSkeleton from '@/features/assistant/components/AssistantSkeleton';

export default function Loading() {
  return (
    <div role="status" aria-label="Wczytywanie">
      <AssistantSkeleton />
    </div>
  );
}
