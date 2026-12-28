import { languageOf } from './navigation';

export const DISTRICT_SELECTED = 'by-maps:district-selected';

type Action = 'district_select' | 'data_click' | 'zip_click';

// Различаем намерение открыть пакет и запрос файла. Выдачу знает только сервер.
export function linkAction(path: string): Action | null {
  if (/^\/artifacts\/by-maps-[a-z-]+-v\d+\.\d+\.\d+\.zip$/.test(path)) return 'zip_click';
  if (/^\/(?:be\/)?artifacts(?:\/[a-z-]+)?\/?$/.test(path)) return 'data_click';
  return null;
}

// Вызывается только после согласия. До него нет ни подписки, ни очереди.
export function listenForActions() {
  function send(action: Action) {
    const { origin, pathname } = window.location;
    const tag = (window as Window & { gtag?: (...args: unknown[]) => void }).gtag;
    tag?.('event', action, {
      page_location: origin + pathname,
      page_language: languageOf(pathname),
    });
  }
  function district() {
    send('district_select');
  }
  function link(event: MouseEvent) {
    if (event.button !== (event.type === 'auxclick' ? 1 : 0)) return;
    const a = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(a instanceof HTMLAnchorElement) || a.hreflang || a.origin !== location.origin) return;
    const action = linkAction(a.pathname);
    if (action) send(action);
  }
  document.addEventListener(DISTRICT_SELECTED, district);
  document.addEventListener('click', link, true);
  document.addEventListener('auxclick', link, true);
  return () => {
    document.removeEventListener(DISTRICT_SELECTED, district);
    document.removeEventListener('click', link, true);
    document.removeEventListener('auxclick', link, true);
  };
}
