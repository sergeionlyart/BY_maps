import type { Metadata } from 'next';
import { ogBase, ogImage } from '@/lib/seo';

// Страницы без собственных настроек Open Graph наследуют язык раздела.
export const metadata: Metadata = {
  openGraph: { ...ogBase, locale: 'be_BY', images: [ogImage] },
};

export default function BelarusianLayout({ children }: { children: React.ReactNode }) {
  return children;
}
