import Link from 'next/link';
import type { ReactNode } from 'react';
import { SCENARIO_STYLE } from '@/lib/forecast';
import { useLocalizedHref, useT } from '@/lib/i18n';
import type { LandingFacts } from '@/lib/publicationFacts';

type Series = { years: number[]; pop: number[] };

function Curve({ series, min = Math.min(...series.pop), max = Math.max(...series.pop),
  color = 'var(--accent)', dash, endColor = 'var(--neg)' }: {
  series: Series; min?: number; max?: number; color?: string; dash?: string; endColor?: string;
}) {
  const { years, pop } = series;
  const x = (year: number) => 4 + 208 * (year - years[0]) / (years.at(-1)! - years[0]);
  const y = (value: number) => 44 - 40 * (value - min) / (max - min || 1);
  const points = pop.map((v, i) => `${x(years[i]).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return (
    <>
      <polyline points={points} fill="none" stroke={color} strokeWidth="2"
        strokeDasharray={dash} strokeLinejoin="round" />
      <circle cx="212" cy={y(pop.at(-1)!)} r="3.5" fill={endColor} />
    </>
  );
}

function Indicator({ href, tone, value, caption, children }: {
  href: string; tone: 'neg' | 'accent' | 'multi'; value: string; caption: string; children: ReactNode;
}) {
  return (
    <Link href={href} className={`land-sujet sj-${tone}`}>
      <svg className="land-sujet-chart" viewBox="0 0 216 50" aria-hidden="true">
        <path d="M0 49H216" stroke="var(--grid)" />
        {children}
      </svg>
      <span className="land-sujet-num">{value}</span>
      <span className="land-sujet-cap">{caption}</span>
    </Link>
  );
}

export default function LandingIndicators({ facts }: { facts: LandingFacts }) {
  const t = useT();
  const href = useLocalizedHref();
  const { population, rural, forecast } = facts.indicators;
  const peak = Math.max(...facts.points);
  const step = 216 / facts.points.length;
  // Общая шкала сохраняет разницу между тремя сценариями.
  const values = Object.values(forecast.series).flatMap(s => s.pop);
  const min = Math.min(...values);
  const max = Math.max(...values);
  return (
    <section className="land-sujets">
      <h2>{t('Что показывают данные')}</h2>
      <div className="land-sujet-grid">
        <Indicator href={href('/map')} tone="neg" value={population.value} caption={population.caption}>
          <Curve series={population.series} />
        </Indicator>
        <Indicator href={href('/research/aging')} tone="neg" value={rural.value} caption={rural.caption}>
          <Curve series={rural.series} />
        </Indicator>
        <Indicator href={href('/research/zipf')} tone="accent" value={facts.minskLabel} caption={facts.minskCaption}>
          {facts.points.map((value, i) => {
            const height = 44 * value / peak;
            return <rect key={i} x={4 + i * step} y={47 - height} width={step - 8} height={height}
              rx="2" fill="var(--accent)" />;
          })}
        </Indicator>
        <Indicator href={href('/map')} tone="multi" value={t('3 сценария')} caption={forecast.caption}>
          {(['optimistic', 'base', 'negative'] as const).map(id => (
            <Curve key={id} series={forecast.series[id]} min={min} max={max}
              {...SCENARIO_STYLE[id]} endColor={SCENARIO_STYLE[id].color} />
          ))}
        </Indicator>
      </div>
    </section>
  );
}
