import { withMessages } from '@/lib/pageMessages';
import { countryForecast, publicationFacts } from '@/lib/publicationFacts';
import type { Metadata } from 'next';
import MapApp from '@/components/MapApp';
import { altFor } from '@/lib/seo';

const facts = publicationFacts('be');
export const metadata: Metadata = {
  title: `Карта насельніцтва Беларусі па раёнах і гарадах, ${facts.period}`,
  description:
    `Інтэрактыўная карта колькасці і шчыльнасці насельніцтва Беларусі: краіна, 6 абласцей, 118 раёнаў і гарады. Перапісы ${facts.censuses}, ацэнкі да ${facts.end} і прагноз да ${facts.until} — узроўні, паказчыкі і гады пераключаюцца на карце.`,
  alternates: altFor('/be/map'),
};

function Page() {
  return (
    <MapApp countryForecast={countryForecast}>
      <header className="mapapp-title">
        <h1>Карта насельніцтва · {facts.period}</h1>
        <details>
          <summary>Пра карту</summary>
          <p>
            Інтэрактыўная карта змянення колькасці і шчыльнасці насельніцтва
            Беларусі за {facts.duration}. Узроўні: краіна, вобласці, раёны, гарады.
            Паказчыкі: колькасць, шчыльнасць (чал./км²), змяненне да базавага года.
            Даныя: перапісы {facts.censuses}, бягучыя ацэнкі і прагноз да {facts.until} года.
            Падрабязней — у раздзелах{' '}
            <a href="/be/methodology">метадалогія</a> і{' '}
            <a href="/be/artifacts">даныя і артэфакты</a>.
          </p>
        </details>
      </header>
    </MapApp>
  );
}

export default withMessages('/map', Page);
