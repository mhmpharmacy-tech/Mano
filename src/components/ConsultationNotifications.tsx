import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';

type Item = { id: string; case_id: string; created_at: string; read_at: string | null };
type Inbox = { enabled: boolean; items: Item[] };
type Props = {
  context: string;
  api: <T>(path: string, body?: object, context?: string, signal?: AbortSignal) => Promise<T>;
  onOpen: (caseId: string) => void;
};
export function ConsultationNotifications({ context, api, onOpen }: Props) {
  const [inbox, setInbox] = useState<Inbox | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const [pending, setPending] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>(() => typeof Notification === 'undefined' ? 'denied' : Notification.permission);
  const apiRef = useRef(api);
  useEffect(() => { apiRef.current = api; });
  useEffect(() => {
    let disposed = false;
    let loading = false;
    const seen = new Set<string>();
    const live = new Set<Notification>();
    const controller = new AbortController();
    const load = async () => {
      if (loading || document.visibilityState === 'hidden') return;
      loading = true;
      try {
        const value = await apiRef.current<Inbox>('notifications', undefined, context, AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]));
        if (disposed || String(document.visibilityState) === 'hidden') return;
        setInbox(value); setUnavailable(false);
        const fresh = value.items.filter(item => !item.read_at && !seen.has(item.id));
        value.items.forEach(item => seen.add(item.id));
        if (fresh.length && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          // Generic text only, including on lock screens. Never show patient details.
          try {
            const notification = new Notification('مانوکید؛ درخواست مشاوره جدید', { body: 'برای مشاهده درخواست وارد پنل داروساز شوید.', tag: 'mano-consultation' });
            live.add(notification);
            notification.onclose = () => live.delete(notification);
            notification.onclick = () => { window.focus(); notification.close(); };
          } catch { /* Mobile browsers may require a push service worker. The in-app inbox remains available. */ }
        }
      } catch {
        if (!disposed && !controller.signal.aborted) { setInbox(null); setUnavailable(true); }
      } finally { loading = false; }
    };
    const visibility = () => {
      if (document.visibilityState === 'hidden') { setInbox(null); live.forEach(item => item.close()); live.clear(); }
      else void load();
    };
    void load();
    const timer = window.setInterval(() => void load(), 10000);
    document.addEventListener('visibilitychange', visibility);
    return () => { disposed = true; controller.abort(); clearInterval(timer); document.removeEventListener('visibilitychange', visibility); live.forEach(item => item.close()); };
  }, [context]);
  const unread = inbox?.items.filter(item => !item.read_at) ?? [];
  if (inbox && !inbox.enabled) return null;
  return <section className="mano-sheet-section no-print space-y-3" aria-label="اعلان‌های مشاوره" data-testid="consultation-notifications">
    <h3 className="flex items-center gap-2 font-bold"><Bell className="h-5 w-5" />درخواست‌های جدید <span role="status">{unread.length.toLocaleString('fa-IR')}</span></h3>
    {unavailable ? <p role="status">دریافت اعلان‌ها برقرار نیست؛ صندوق داروخانه را به‌روزرسانی کنید.</p> : !inbox ? <p role="status">در حال دریافت اعلان‌ها…</p> : unread.length === 0 ? <p className="text-xs">اعلان خوانده‌نشده‌ای ندارید.</p> : <ul className="space-y-2">{unread.map(item => <li key={item.id} className="flex flex-wrap items-center gap-3 text-sm">
      <span>درخواست مشاوره جدید · {new Intl.DateTimeFormat('fa-IR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(item.created_at))}</span>
      <button type="button" className="mano-btn-outline min-h-11" disabled={pending} onClick={() => {
        setPending(true);
        void api('notifications/read', { id: item.id }, context).then(() => {
          setInbox(value => value ? { ...value, items: value.items.map(row => row.id === item.id ? { ...row, read_at: new Date().toISOString() } : row) } : value);
          onOpen(item.case_id);
        }).catch(() => setUnavailable(true)).finally(() => setPending(false));
      }}>مشاهده درخواست</button>
    </li>)}</ul>}
    {permission === 'default' && <button type="button" className="mano-btn-outline min-h-11" onClick={() => {
      void Notification.requestPermission().then(setPermission).catch(() => setPermission('denied'));
    }}>فعال‌سازی اعلان مرورگر هنگام باز بودن مانو</button>}
    <p className="text-xs text-[var(--mano-muted)]">اعلان داخل اپ هنگام باز بودن پنل، هر ۱۰ ثانیه به‌روز می‌شود. اعلان با بسته بودن اپ به فعال‌سازی پوش گوشی نیاز دارد.</p>
  </section>;
}
