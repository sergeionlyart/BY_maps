'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useId, useRef, useState } from 'react';
import { useLang, useT } from '@/lib/i18n';
import { languageHref, localizedHref, mapHref } from '@/lib/navigation';
import { useDialogFocus } from '@/lib/useDialogFocus';
import { useMedia } from '@/lib/useMedia';

const NAV = [
  { href: '/map', label: 'Карта' },
  { href: '/pyramid', label: 'Пирамида' },
  { href: '/research', label: 'Исследования' },
  { href: '/article', label: 'Статьи' },
  { href: '/methodology', label: 'Методология' },
  { href: '/artifacts', label: 'Данные и артефакты' },
  { href: '/about', label: 'О проекте' },
];

function MenuLinks({ search = '', hash = '' }: { search?: string; hash?: string }) {
  const path = usePathname();
  const lang = useLang();
  const t = useT();
  const selected = new URLSearchParams(search).get('sel');
  return (
    <>
      {NAV.map(it => {
        const route = localizedHref(it.href, lang);
        const active = path === route || path.startsWith(route + '/');
        const href = it.href === '/map' && selected ? mapHref(selected, lang) : route;
        return (
          <Link
            key={it.href} href={href} className={active ? 'on' : ''}
            aria-current={path === route ? 'page' : active ? 'location' : undefined}
            data-initial-focus={it === NAV[0] ? '' : undefined}
          >
            {t(it.label)}
          </Link>
        );
      })}
      <span className="lang-switch" role="group" aria-label={t('Язык')}>
        <Link href={languageHref(path, 'ru', search, hash)} hrefLang="ru" className={lang === 'ru' ? 'on' : ''}>RU</Link>
        <span className="lang-sep">|</span>
        <Link href={languageHref(path, 'be', search, hash)} hrefLang="be" className={lang === 'be' ? 'on' : ''}>BY</Link>
      </span>
    </>
  );
}

function CurrentMenuLinks() {
  // Next отслеживает в том числе replaceState у карты и шагов истории.
  const search = useSearchParams();
  const path = usePathname();
  const [hash, setHash] = useState('');
  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [path]);
  return <MenuLinks search={search.toString()} hash={hash} />;
}

export default function SiteNav() {
  const path = usePathname();
  const lang = useLang();
  const t = useT();
  const [open, setOpen] = useState(false);
  const mobile = useMedia('(max-width: 980px)');
  const panel = useRef<HTMLDivElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const linksId = useId();
  useDialogFocus(panel, open, () => setOpen(false), burger);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => { if (!mobile) setOpen(false); }, [mobile]);

  const home = localizedHref('/', lang);

  return (
    <nav className={`site-nav ${open ? 'nav-open' : ''}`}>
      <Link href={home} className="site-brand site-brand-full">{t('Население Беларуси, 1897–2026')}</Link>
      <Link href={home} className="site-brand site-brand-short">BY&nbsp;Maps</Link>

      <div
        ref={panel} className="nav-panel" role={open ? 'dialog' : undefined}
        aria-modal={open || undefined} aria-label={open ? t('Меню') : undefined}
      >
        <button
          ref={burger} type="button" className="nav-burger"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? t('закрыть меню') : t('открыть меню')}
          aria-expanded={open} aria-controls={linksId} aria-haspopup="dialog"
        >
          {open ? '✕' : '☰'}
        </button>

        <div
          id={linksId} className="site-links"
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
          }}
        >
          {/* В статическом HTML доступны все ссылки даже без JavaScript. */}
          <Suspense fallback={<MenuLinks />}>
            <CurrentMenuLinks />
          </Suspense>
        </div>

        {open && <div className="nav-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />}
      </div>
    </nav>
  );
}
