import DistrictPage, { districtMetadata } from '@/components/DistrictPage';

export const metadata = districtMetadata('minski', 'ru');

export default function Page() {
  return <DistrictPage slug="minski" lang="ru" />;
}
