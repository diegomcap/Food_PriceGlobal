"use client";
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useTranslation } from '@/context/TranslationContext';
import { createTracker, eligible, type DeliveryStatus, type Visit } from '@/lib/dmlabs-public-analytics';
const key = 'dmlabs_umami_consent_v1';
const track = createTracker();
type Choice = 'accepted' | 'declined' | null;
function choice(): Choice {
  try { const v = localStorage.getItem(key); return v === 'accepted' || v === 'declined' ? v : null; }
  catch { return null; }
}
function snapshot(): Visit {
  return {hostname:location.hostname,pathname:location.pathname,search:location.search,hash:location.hash,consent:choice()==='accepted',dnt:navigator.doNotTrack,gpc:(navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl===true,language:navigator.language,screen:`${screen.width}x${screen.height}`};
}
const copy = {
 pt: ['Privacidade de analytics','Analytics opcional (Umami/DMLabs): conta visitas à página pública e processa IP, navegador, idioma, tamanho da tela e localização aproximada. Não coleta formulários, negociações ou dados de conta. Você pode alterar sua escolha aqui.','Permitir analytics','Recusar analytics','Desativado até sua autorização','Envio Umami: '],
 en: ['Analytics privacy','Optional analytics (Umami/DMLabs): counts visits to the public homepage and processes IP, browser, language, screen size and approximate location. No form, trading or account data is collected. You can change your choice here.','Allow analytics','Decline analytics','Off until you opt in','Umami delivery: '],
 es: ['Privacidad de analytics','Analytics opcional (Umami/DMLabs): cuenta visitas a la página pública y procesa IP, navegador, idioma, tamaño de pantalla y ubicación aproximada. No recopila formularios, operaciones ni datos de cuenta. Puede cambiar su elección aquí.','Permitir analytics','Rechazar analytics','Desactivado hasta su autorización','Envío Umami: '],
 ru: ['Конфиденциальность аналитики','Необязательная аналитика (Umami/DMLabs) учитывает посещения публичной страницы и обрабатывает IP, браузер, язык, размер экрана и примерное местоположение. Данные форм, сделок и аккаунта не собираются. Вы можете изменить выбор здесь.','Разрешить аналитику','Отклонить аналитику','Отключено до согласия','Отправка Umami: '],
 ar: ['خصوصية التحليلات','تحليلات اختيارية (Umami/DMLabs) تحصي زيارات الصفحة العامة وتعالج عنوان IP والمتصفح واللغة وحجم الشاشة والموقع التقريبي. لا تجمع بيانات النماذج أو التداول أو الحساب. يمكنك تغيير اختيارك هنا.','السماح بالتحليلات','رفض التحليلات','معطلة حتى الموافقة','إرسال Umami: '],
 zh: ['分析隐私','可选分析（Umami/DMLabs）统计公共主页访问，处理 IP、浏览器、语言、屏幕大小及大致位置。不收集表单、交易或账户数据。您可以在此更改选择。','允许分析','拒绝分析','同意前关闭','Umami 发送状态：'],
} as const;
export function PublicAnalytics() {
  const pathname = usePathname();
  const { language } = useTranslation();
  const [allowed,setAllowed] = useState(false);
  const [current,setCurrent] = useState<Choice>(null);
  const [delivery,setDelivery] = useState<DeliveryStatus>('idle');
  useEffect(() => {
    function refresh() {
      const v = snapshot();
      setAllowed(eligible(v)); setCurrent(choice());
      if (eligible(v)) void track(v,setDelivery);
    }
    refresh();
    window.addEventListener('storage',refresh);
    window.addEventListener('hashchange',refresh);
    window.addEventListener('popstate',refresh);
    return () => {
      window.removeEventListener('storage',refresh);
      window.removeEventListener('hashchange',refresh);
      window.removeEventListener('popstate',refresh);
    };
  },[pathname]);
  function decide(value: Exclude<Choice,null>) {
    if (!eligible(snapshot())) return;
    try { localStorage.setItem(key,value); } catch { return; }
    setCurrent(value);
    if (value==='accepted') void track(snapshot(),setDelivery);
  }
  if (!allowed) return null;
  const [label,body,allow,decline,off,status] = copy[language];
  return <section aria-label={label} className="mx-auto my-6 max-w-3xl rounded-lg border border-slate-300 bg-white p-4 text-sm text-slate-800">
    <p>{body}</p>
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" aria-pressed={current==='accepted'} onClick={()=>decide('accepted')} className="rounded border px-3 py-2">{allow}</button>
      <button type="button" aria-pressed={current==='declined'} onClick={()=>decide('declined')} className="rounded border px-3 py-2">{decline}</button>
    </div>
    <p aria-live="polite" className="mt-2">{current==='accepted'?allow:current==='declined'?decline:off}</p>
    {current==='accepted' && <p aria-live="polite" data-dmlabs-analytics-status={delivery}>{status}{delivery}</p>}
  </section>;
}
