import DistrictPage, { districtMetadata } from '@/components/DistrictPage';

export const metadata = districtMetadata('pinski', 'be');

export default function Page() {
  return <DistrictPage slug="pinski" lang="be" />;
}
