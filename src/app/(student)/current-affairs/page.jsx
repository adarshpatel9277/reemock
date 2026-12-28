import { getCachedCurrentAffairs } from '@/lib/cachedData';
import CurrentAffairsClient from '@/components/CurrentAffairsClient';

export const revalidate = 3600;

export default async function CurrentAffairsPage() {
  const items = await getCachedCurrentAffairs();
  return <CurrentAffairsClient items={items} />;
}
