'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useT, useLang } from '@/lib/i18n';
import { methodHref } from '@/lib/methodHref';
import { resolveDownloadLinks } from '@/lib/releases';
import { useDialogFocus } from '@/lib/useDialogFocus';
import Markdown from './Markdown';

/** Кнопка «О данных и методике» + выдвижная панель с методблоком
 *  (web/public/content/methods/[be/]<slug>.md, шаблон Р3 из TASK_SPEC). */
export default function MethodDrawer({ slug, label = 'О данных и методике' }: { slug: string; label?: string }) {
  const t = useT();
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<{ url: string; text: string | null } | null>(null);
  const url = methodHref(slug, lang);
  const content = result?.url === url ? result : null;
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const close = () => setOpen(false);
  useDialogFocus(drawer, open, close, trigger);

  useEffect(() => {
    if (!open || content) return;
    const controller = new AbortController();
    const { signal } = controller;
    fetch(url, { signal })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then(resolveDownloadLinks)
      .then((text) => { if (!signal.aborted) setResult({ url, text }); })
      .catch(() => { if (!signal.aborted) setResult({ url, text: null }); });
    return () => controller.abort();
  }, [open, url, content]);

  return (
    <>
      <button
        ref={trigger} type="button" className="btn" aria-haspopup="dialog"
        aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => { if (content?.text === null) setResult(null); setOpen(true); }}
      >
        <span aria-hidden="true">ⓘ</span> {t(label)}
      </button>
      {/* Портал выводит окно за пределы прокручиваемой панели карты. */}
      {open && createPortal(
        <div className="drawer-overlay" onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
          <div ref={drawer} id={id} className="drawer" role="dialog" aria-modal aria-label={t(label)} tabIndex={-1}>
            <button ref={closeButton} type="button" className="drawer-close" onClick={close} aria-label={t('закрыть')}>×</button>
            {!content ? (
              <p className="hint" role="status">{t('Загрузка…')}</p>
            ) : content.text === null ? (
              <>
                <p role="alert">{t('Не удалось загрузить методологический блок.')}</p>
                <button type="button" className="btn" onClick={() => { closeButton.current?.focus(); setResult(null); }}>
                  {t('Повторить')}
                </button>
              </>
            ) : <Markdown headingOffset={1} text={content.text} />}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
