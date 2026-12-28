import type { ComponentType } from 'react';
import { PageDictionary, type Lang } from './i18n';
import dictionary from './be-dict';
import { SEAM_LEAD, SEAM_QUESTION } from './seam';
import keys from './messages.generated.json';

// Только серверные компоненты. В браузер передаём переводы одной темы.
export function translateFor(lang: Lang) {
  return (key: string) => lang === 'be' ? dictionary[key] ?? key : key;
}

export function messagesFor(topic: keyof typeof keys) {
  // Эти две строки собраны из шаблонов с числовыми параметрами модели.
  const computed = topic === '/research' ? [SEAM_QUESTION.ru] :
    topic === '/research/seam' ? [SEAM_LEAD.ru] : [];
  return Object.fromEntries([...keys[topic], ...computed]
    .filter(s => Object.hasOwn(dictionary, s)).map(s => [s, dictionary[s]]));
}

export function withMessages(topic: keyof typeof keys, Page: ComponentType) {
  const messages = messagesFor(topic);
  return function LocalizedPage() {
    return <PageDictionary messages={messages}><Page /></PageDictionary>;
  };
}
