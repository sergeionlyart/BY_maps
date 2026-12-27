'use client';

import { type RefObject, useLayoutEffect, useRef } from 'react';

// Методика открывается поверх настроек карты через портал в body.
// Только верхнее окно должно ловить клавиши и возвращать фокус при закрытии.
const dialogs: HTMLElement[] = [];

function available(element: HTMLElement) {
  return element.isConnected && !element.matches(':disabled') && !element.closest('[inert], [hidden]')
    && element.getClientRects().length > 0 && getComputedStyle(element).visibility === 'visible';
}

function controls(root: HTMLElement) {
  const selector = 'button, a[href], input, select, textarea, [tabindex], [contenteditable="true"]';
  return Array.from(root.querySelectorAll<HTMLElement>(selector))
    .filter((element) => element.tabIndex >= 0 && available(element));
}

type ElementRef = RefObject<HTMLElement | null>;

/** У контейнера без кнопок нужен tabIndex={-1}. Приоритет при открытии у data-initial-focus.
 *  У немодальной панели карты остаются доступны ползунок времени и другие инструменты. */
export function useDialogFocus(
  containerRef: ElementRef,
  isOpen: boolean,
  onClose: () => void,
  returnFocusRef?: ElementRef,
  { modal = true }: { modal?: boolean } = {},
) {
  const close = useRef(onClose);
  useLayoutEffect(() => { close.current = onClose; }, [onClose]);

  useLayoutEffect(() => {
    const root = containerRef.current;
    if (!isOpen || !root) return;
    const previous = document.activeElement;
    const opener = returnFocusRef?.current ?? (previous instanceof HTMLElement ? previous : null);
    // Данные карты могут прийти, пока поверх неё открыто меню.
    if (modal) dialogs.push(root);
    else dialogs.unshift(root);
    const isTop = () => dialogs.at(-1) === root;

    const focusFirst = () => {
      const initial = root.querySelector<HTMLElement>('[data-initial-focus]');
      const target = initial && available(initial) ? initial : controls(root)[0] ?? root;
      target.focus({ preventScroll: true });
    };

    const onFocus = (event: FocusEvent) => {
      if (isTop() && event.target instanceof Node && !root.contains(event.target)) focusFirst();
    };
    const onKey = (event: KeyboardEvent) => {
      // React может синхронно закрыть верхний слой посреди обработки
      // события. Не передаём то же нажатие следующей панели.
      if (event.defaultPrevented || !isTop() || event.isComposing) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        close.current();
      } else if (modal && event.key === 'Tab') {
        // Ссылки и элементы управления могут появиться после загрузки данных.
        const items = controls(root);
        const first = items[0] ?? root;
        const last = items.at(-1) ?? root;
        const active = document.activeElement;
        if (active === (event.shiftKey ? first : last) || !items.some((item) => item === active)) {
          event.preventDefault();
          (event.shiftKey ? last : first).focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    if (modal) document.addEventListener('focusin', onFocus, true);
    if (isTop()) focusFirst();
    return () => {
      document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('focusin', onFocus, true);
      const restore = isTop() && (modal || root.contains(document.activeElement));
      dialogs.splice(dialogs.indexOf(root), 1);
      const target = opener && available(opener) ? opener : returnFocusRef?.current;
      if (restore && target && available(target)) target.focus({ preventScroll: true });
    };
  }, [containerRef, isOpen, returnFocusRef, modal]);
}
