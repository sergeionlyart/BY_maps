import DistrictPage, { districtMetadata } from '@/components/DistrictPage';

export const metadata = districtMetadata('minski', 'be');

export default function Page() {
  return <DistrictPage slug="minski" lang="be" />;
}
