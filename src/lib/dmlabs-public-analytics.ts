export type Visit = { hostname: string; pathname: string; search: string; hash: string; consent: boolean; dnt: string | null; gpc: boolean; language: string; screen: string };
export const endpoint = 'https://analytics.dmlabs.stream/api/send';
export const website = 'f676990c-3eeb-4a71-8248-8faf0559337d';
export function eligible(v: Visit) {
  return v.hostname === 'www.foodpriceglobal.com' && v.pathname === '/' && !v.search && !v.hash && v.dnt !== '1' && v.dnt !== 'yes' && !v.gpc;
}
export function payload(v: Visit) {
  if (!v.consent || !eligible(v)) return null;
  return {type:'event',payload:{website,hostname:'www.foodpriceglobal.com',url:'/',title:'FoodPrice Global public entry',referrer:'',language:v.language,screen:v.screen}};
}
export type DeliveryStatus = 'idle' | 'sending' | 'accepted' | 'network-error' | 'invocation-error' | `http-${number}`;
export function createTracker(send: typeof fetch = (...args) => globalThis.fetch(...args)) {
  let attempted = false;
  return async (v: Visit, report: (status: DeliveryStatus) => void = () => {}) => {
    const body = payload(v);
    if (!body || attempted) return false;
    attempted = true;
    report('sending');
    try {
      const result = await send(endpoint,{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',headers:{'Content-Type':'application/json'},keepalive:true,body:JSON.stringify(body)});
      report(result.ok ? 'accepted' : `http-${result.status}`);
      return result.ok;
    } catch (error) {
      report(error instanceof TypeError && /illegal invocation/i.test(error.message) ? 'invocation-error' : 'network-error');
      return false;
    }
  };
}
