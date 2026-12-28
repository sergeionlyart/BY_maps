import Markdown from '@/components/Markdown';
import { headings } from '@/lib/content';
import { slugify } from '@/lib/slug';

/** Статическая контентная страница: оглавление (по желанию) + markdown.
 *  Серверный компонент — весь текст попадает в статический HTML. */
export default function ContentDoc({ body, toc = false, lang = 'ru', footer, articlesNav }: {
  body: string;
  toc?: boolean;
  lang?: 'ru' | 'be';
  /** Доп. блок после статьи в той же читаемой колонке (напр. AuthorCard). */
  footer?: React.ReactNode;
  /** Список статей (ArticlesMenu) - встаёт в ту же боковую колонку, над
   *  оглавлением текущей страницы. Используется только страницами /article/*. */
  articlesNav?: React.ReactNode;
}) {
  const h2 = toc ? headings(body) : [];
  // В статье H1 идёт перед навигацией, в остальных документах остаётся в Markdown.
  const title = articlesNav ? body.match(/^\s*#[ \t]+(.+)/) : null;
  return (
    <main className={articlesNav ? 'page content-page article-page' : 'page content-page'} lang={lang}>
      {title && <h1 id="article-title" className="article-title">{title[1]}</h1>}
      {(articlesNav || h2.length > 1) && (
        <nav className="content-toc" aria-label={lang === 'be' ? 'Артыкулы і змест' : 'Статьи и содержание'}>
          {articlesNav}
          {h2.length > 1 && (
            <details>
              <summary>{lang === 'be' ? 'Змест' : 'Содержание'} ({h2.length})</summary>
              <ul className="content-toc-headings">
                {h2.map((h) => (
                  <li key={h.text}><a href={`#${slugify(h.text)}`}>{h.text}</a></li>
                ))}
              </ul>
            </details>
          )}
        </nav>
      )}
      <article className="content" aria-labelledby={title ? 'article-title' : undefined}>
        <Markdown text={title ? body.slice(title[0].length) : body} />
      </article>
      {footer}
    </main>
  );
}
