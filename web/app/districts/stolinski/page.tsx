import DistrictPage, { districtMetadata } from '@/components/DistrictPage';

export const metadata = districtMetadata('stolinski', 'ru');

export default function Page() {
  return <DistrictPage slug="stolinski" lang="ru" />;
}
