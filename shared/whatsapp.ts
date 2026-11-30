import { wazeLink } from './waze';

// israeli number to wa.me format, or null when invalid
export function normalizeIlPhone(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('0')) d = '972' + d.slice(1);
  return /^972\d{8,9}$/.test(d) ? d : null;
}

type JobDetails = {
  contactPerson?: string | null;
  contactPhone?: string | null;
  siteName: string;
  siteAddress: string;
  forms: string[];
  note?: string | null;
  link: string;
};

const filled = (xs: (string | null | undefined)[]) => xs.filter((x): x is string => !!x && !!x.trim());

function messageDate(plannedDate: string, weekday?: 'long') {
  const d = new Date(`${plannedDate}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? plannedDate : d.toLocaleDateString('he-IL', { timeZone: 'Asia/Jerusalem', weekday, day: 'numeric', month: 'long', year: 'numeric' });
}

const siteText = (j: JobDetails) => filled([j.siteName, j.siteAddress]).join(', ');

function detailLines(j: JobDetails): string[] {
  const contact = filled([j.contactPerson, j.contactPhone]).join(' ');
  return filled([
    contact && `איש קשר: ${contact}`,
    j.forms.length ? `טפסים: ${j.forms.join(', ')}` : '',
    j.note && j.note.trim() ? `הערה: ${j.note.trim()}` : '',
    j.siteAddress && j.siteAddress.trim() ? `ניווט בוויז: ${wazeLink(j.siteAddress)}` : '',
    `לפתיחה: ${j.link}`,
  ]);
}

export function jobMessage(j: JobDetails & { inspectorName: string; clientName: string; plannedDate: string }): string {
  return [
    `שלום ${j.inspectorName},`,
    `נקבעה לך בדיקה אצל ${j.clientName}`,
    `אתר: ${siteText(j)}`,
    `תאריך: ${messageDate(j.plannedDate)}`,
    ...detailLines(j),
  ].join('\n');
}

// shortcut: all text travels in the link, use the WhatsApp API if long days get cut
export function dayMessage(d: { inspectorName: string; plannedDate: string; jobs: (JobDetails & { clientName: string })[] }): string {
  return [
    `שלום ${d.inspectorName},\nהעבודות שלך ל${messageDate(d.plannedDate, 'long')} (${d.jobs.length}):`,
    ...d.jobs.map((j, i) => [`${i + 1}. ${j.clientName}`, `אתר: ${siteText(j)}`, ...detailLines(j)].join('\n')),
  ].join('\n\n');
}

export function waLink(phone: string, text: string): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}
