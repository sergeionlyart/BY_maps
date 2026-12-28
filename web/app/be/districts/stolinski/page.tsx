import DistrictPage, { districtMetadata } from '@/components/DistrictPage';

export const metadata = districtMetadata('stolinski', 'be');

export default function Page() {
  return <DistrictPage slug="stolinski" lang="be" />;
}
