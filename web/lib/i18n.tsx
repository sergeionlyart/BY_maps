'use client';

import { createContext, useCallback, useContext, useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
import { languageOf, localizedHref } from './navigation';

export type Lang = 'ru' | 'be';

type Messages = Record<string, string>;
const Dictionary = createContext<Messages>({});

export function PageDictionary({ children, messages }: { children: React.ReactNode; messages: Messages }) {
  return <Dictionary.Provider value={messages}>{children}</Dictionary.Provider>;
}

const LangContext = createContext<Lang>('ru');

/** Провайдер языка для клиентского поддерева: определяет язык по маршруту
 *  (/be/* → be). Оборачивает всё приложение в layout. */
export function LangProvider({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const lang = languageOf(path);
  // При клиентском переходе корневой layout остаётся смонтированным.
  useLayoutEffect(() => { document.documentElement.lang = lang; }, [lang]);
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

export function useLang(): Lang {
  return useContext(LangContext);
}

export function useLocalizedHref() {
  const lang = useLang();
  return (href: string) => localizedHref(href, lang);
}

/** Хук для клиентских компонентов: t('Показатель') → бел./рус. */
export function useT(): (s: string) => string {
  const lang = useLang();
  const messages = useContext(Dictionary);
  return useCallback((s: string) => lang === 'be' ? messages[s] ?? s : s, [lang, messages]);
}
