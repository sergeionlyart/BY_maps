'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useId, useRef, useState } from 'react';
import BelarusOutline from '@/components/BelarusOutline';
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

function MenuLinks({ id, search = '', hash = '' }: { id: string; search?: string; hash?: string }) {
  const path = usePathname();
  const lang = useLang();
  const t = useT();
  const selected = new URLSearchParams(search).get('sel');
  return (
    <>
      <div id={id} className="site-links">
        {NAV.map(it => {
          const route = localizedHref(it.href, lang);
          const active = path === route || path.startsWith(route + '/');
          const href = it.href === '/map' && selected ? mapHref(selected, lang) : route;
          return (
            <Link
              key={it.href} href={href}
              aria-current={path === route ? 'page' : active ? 'location' : undefined}
              data-initial-focus={it === NAV[0] ? '' : undefined}
            >
              {t(it.label)}
            </Link>
          );
        })}
      </div>
      <span className="lang-switch" role="group" aria-label={t('Язык')}>
        <Link href={languageHref(path, 'ru', search, hash)} hrefLang="ru" lang="ru"
          aria-label="RU — Русский" aria-current={lang === 'ru' || undefined}>RU</Link>
        <Link href={languageHref(path, 'be', search, hash)} hrefLang="be" lang="be"
          aria-label="BY — Беларуская" aria-current={lang === 'be' || undefined}>BY</Link>
      </span>
    </>
  );
}

function CurrentMenuLinks({ id }: { id: string }) {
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
  return <MenuLinks id={id} search={search.toString()} hash={hash} />;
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
    <nav className={`site-nav ${open ? 'nav-open' : ''}`} aria-label={t('Меню')}>
      <Link href={home} className="site-brand" aria-label={`BY Maps · ${t('Главная')}`} inert={open}>
        <BelarusOutline className="site-logo" fill="currentColor" strokeWidth={0} />
        BY&nbsp;Maps
      </Link>

      <div
        ref={panel} className="nav-panel" role={open ? 'dialog' : undefined}
        aria-modal={open || undefined} aria-label={open ? t('Меню') : undefined}
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
        }}
      >
        {/* Обе группы ссылок доступны в статическом HTML. Переключатель
            языка остаётся на виду и внутри диалога при открытии меню. */}
        <Suspense fallback={<MenuLinks id={linksId} />}>
          <CurrentMenuLinks id={linksId} />
        </Suspense>
        <button
          ref={burger} type="button" className="nav-burger"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? t('закрыть меню') : t('открыть меню')}
          aria-expanded={open} aria-controls={linksId} aria-haspopup="dialog"
        >
          {open ? '✕' : t('Меню')}
        </button>

        {open && <div className="nav-backdrop" aria-hidden="true" onClick={() => setOpen(false)} />}
      </div>
    </nav>
  );
}
