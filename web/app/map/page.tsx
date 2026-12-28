import { countryForecast, publicationFacts } from '@/lib/publicationFacts';
import type { Metadata } from 'next';
import MapApp from '@/components/MapApp';
import { altFor } from '@/lib/seo';

const facts = publicationFacts('ru');
export const metadata: Metadata = {
  title: `Карта населения Беларуси по районам и городам, ${facts.period}`,
  description:
    `Интерактивная карта численности и плотности населения Беларуси: страна, 6 областей, 118 районов и города. Переписи ${facts.censuses}, оценки до ${facts.end} и прогноз до ${facts.until} — уровни, показатели и годы переключаются на карте.`,
  alternates: altFor('/map'),
};

export default function Page() {
  return (
    <MapApp countryForecast={countryForecast}>
      <header className="mapapp-title">
        <h1>Карта населения · {facts.period}</h1>
        <details>
          <summary>О карте</summary>
          <p>
            Интерактивная карта изменения численности и плотности населения
            Беларуси за {facts.duration}. Уровни: страна, области, районы, города.
            Показатели: численность, плотность (чел./км²), изменение к базовому
            году. Данные: переписи {facts.censuses} годов,
            текущие оценки и прогноз до {facts.until} года. Подробнее — в разделах{' '}
            <a href="/methodology">методология</a> и{' '}
            <a href="/artifacts">данные и артефакты</a>.
          </p>
        </details>
      </header>
    </MapApp>
  );
}
