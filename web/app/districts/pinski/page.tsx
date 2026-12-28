import DistrictPage, { districtMetadata } from '@/components/DistrictPage';

export const metadata = districtMetadata('pinski', 'ru');

export default function Page() {
  return <DistrictPage slug="pinski" lang="ru" />;
}
