import type { ComponentType } from 'react'

export type Bench = {
  id: string
  chapters: number[]
  title: string
  subtitle: string
  icon: string
  phase: number
  tags: string[]
  load?: () => Promise<{ default: ComponentType }>
}

export const PHASES: Record<number, string> = {
  1: 'فاز ۱: شبکهٔ دفاعی',
  2: 'فاز ۲: امنیت وب',
  3: 'فاز ۳: رمزنگاری',
  4: 'فاز ۴: هویت و ریسک',
  5: 'فاز ۵: دسترسی و پاسخ به رخداد',
  6: 'فاز ۶: مفاهیم و حمله'
}

export const BENCHES: Bench[] = [
  {
    id: 'network',
    chapters: [9],
    title: 'میز کار شبکهٔ دفاعی',
    subtitle: 'توپولوژی را بچین، قاعدهٔ فایروال بنویس، IDS/IPS بگذار و حملهٔ پویش، حدس رمز، DDoS، حرکت جانبی و خروج داده را اجرا کن.',
    icon: '🧱',
    phase: 1,
    tags: ['فایروال', 'IDS/IPS', 'بخش‌بندی', 'DDoS'],
    load: () => import('./network')
  },
  {
    id: 'portal',
    chapters: [10],
    title: 'پرتال آسیب‌پذیر',
    subtitle: 'یک پرتال دانشگاه ساختگی را به‌عنوان مهاجم بررسی کن (SQLi، XSS، IDOR، CSRF)، سپس خودت وصله کن.',
    icon: '🕷️',
    phase: 2,
    tags: ['SQLi', 'XSS', 'IDOR', 'CSRF'],
    load: () => import('./portal')
  },
  {
    id: 'crypto',
    chapters: [4, 5],
    title: 'میز کار رمزنگاری',
    subtitle: 'رمز، MAC، امضا و تبادل کلید را کنار هم بگذار، بسته را روی سیم ببین و شنود، دستکاری، بازپخش و مرد میانی را اجرا کن.',
    icon: '🔐',
    phase: 3,
    tags: ['AES-GCM', 'RSA', 'ECDSA', 'TLS'],
    load: () => import('./crypto')
  },
  {
    id: 'password',
    chapters: [6, 7],
    title: 'میز کار گذرواژه و احراز هویت',
    subtitle: 'موتور حدس رمز با فهرست کلمه، هزینهٔ KDF، سیاست گذرواژه و MFA.',
    icon: '🔑',
    phase: 4,
    tags: ['KDF', 'Salt', 'TOTP', 'MFA'],
    load: () => import('./password')
  },
  {
    id: 'risk',
    chapters: [2],
    title: 'میز کار ریسک و آسیب‌پذیری',
    subtitle: 'دارایی، تهدید و آسیب‌پذیری را ثبت کن، ریسک را حساب کن و اولویت وصله را بچین.',
    icon: '🎯',
    phase: 4,
    tags: ['CVSS', 'ریسک', 'اولویت‌بندی'],
    load: () => import('./risk')
  },
  {
    id: 'access',
    chapters: [8],
    title: 'میز کار کنترل دسترسی',
    subtitle: 'سیاست‌های ACL، RBAC و ABAC را بنویس و روی درخواست‌های واقعی آزمون کن.',
    icon: '🗝️',
    phase: 5,
    tags: ['RBAC', 'ABAC', 'حداقل اختیار'],
    load: () => import('./access')
  },
  {
    id: 'incident',
    chapters: [11, 12],
    title: 'میز کار پاسخ به رخداد',
    subtitle: 'لاگ‌ها را تحلیل کن، رخداد را مهار کن و گزارش بنویس.',
    icon: '🚨',
    phase: 5,
    tags: ['لاگ', 'پاسخ به رخداد', 'پشتیبان'],
    load: () => import('./incident')
  },
  {
    id: 'cia',
    chapters: [1],
    title: 'میز کار مثلث CIA',
    subtitle: 'رخدادها را روی محرمانگی، یکپارچگی و دسترس‌پذیری بسنج، کنترل‌ها را بچین و ببین کدام ضلع می‌شکند.',
    icon: '🛡️',
    phase: 6,
    tags: ['CIA', 'حداقل اختیار', 'دفاع در عمق'],
    load: () => import('./cia')
  },
  {
    id: 'attack',
    chapters: [3],
    title: 'میز کار زنجیرهٔ حمله و بدافزار',
    subtitle: 'مراحل یک حمله را ببین و با دفاع‌های لایه‌ای زنجیره را بشکن: فیشینگ، باج‌افزار، کرم، DDoS و مرد میانی.',
    icon: '🦠',
    phase: 6,
    tags: ['Kill chain', 'بدافزار', 'فیشینگ', 'DDoS'],
    load: () => import('./attack')
  }
]

export const benchById = (id: string): Bench | undefined => BENCHES.find((b) => b.id === id)
