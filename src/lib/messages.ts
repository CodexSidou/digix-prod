import type { Locale } from './i18n';

export const messages = {
  en: {
    brand: { tagline: 'PLAY. BUY. UNLOCK.', name: 'DIGIX' },
    nav: {
      store: 'Store', pcGames: 'PC Games', steam: 'Steam', xbox: 'Xbox', support: 'Support',
      browseStore: 'Browse Store', searchStore: 'Search store', admin: 'Admin', account: 'Account',
      cart: 'Cart', dashboard: 'Dashboard', signIn: 'Sign in', home: 'DIGIX home', menu: 'Toggle menu'
    },
    footer: {
      description: 'Premium digital gaming marketplace for keys, gift cards and authorized top-ups. Built for Algeria and international gamers.',
      account: 'Account', legal: 'Legal', createAccount: 'Create account', orders: 'Orders', library: 'Digital library',
      terms: 'Terms & conditions', privacy: 'Privacy policy', refund: 'Refund policy', contact: 'Contact',
      rights: 'All rights reserved.', payments: 'Secure payments via Chargily Pay. Digital delivery after payment confirmation.'
    },
    home: {
      badge: 'Premium digital gaming marketplace',
      heroLine1: 'PLAY.', heroLine2: 'BUY.', heroLine3: 'UNLOCK.',
      heroDesc: 'Game keys, gift cards and top-ups — paid securely in Algerian dinars with Chargily Pay and delivered to your DIGIX library.',
      explore: 'Explore Store', steamCards: 'Steam Gift Cards',
      encryptedDelivery: 'Encrypted delivery', chargilyCheckout: 'Chargily Pay checkout', regionAware: 'Region-aware',
      smartbuy: 'DIGIX SmartBuy', bestOffer: 'Best offer. Real margin.', orderEngine: 'Order engine',
      regionCheck: 'Region check', regionCheckValue: 'EU / GLOBAL / MENA matched',
      fulfilment: 'Fulfilment', fulfilmentValue: 'Operator-purchased, manually verified',
      marginGuard: 'Margin guard', marginGuardValue: 'Minimum margin enforced',
      autoPurchase: 'Auto-purchase', autoPurchaseValue: 'Manual approval (default)',
      engineDesc: 'The engine compares authorized supplier offers, calculates real contribution, and holds risky orders for manual review.',
      shopByCategory: 'Shop by category', pickPlatform: 'Pick your platform',
      featured: 'Featured', readyToUnlock: 'Ready to unlock', viewAll: 'View all →',
      noFeatured: 'No featured products yet. Browse the full', storeLink: 'store',
      trustTitle: 'Built for trust. Designed for gamers.',
      trustDesc: 'Transparent region labels, Chargily Pay payments in DZD, encrypted delivery, and clear order updates from payment to delivery.',
      startShopping: 'Start shopping',
      catalogUnavailable: 'Store catalog not available',
      perks: [
        { title: 'Verified payments', desc: 'Card payments are processed by Chargily Pay in Algerian dinars (DZD). Orders are marked paid only after a signed payment confirmation.' },
        { title: 'Secure digital delivery', desc: 'Delivered keys are encrypted at rest and revealed only to the order owner, with an audited reveal limit.' },
        { title: 'Clear region labels', desc: 'Every product shows its platform and region so you can match it to your account before buying.' },
        { title: 'Operator-checked sourcing', desc: 'Each paid order is purchased from an authorized supplier and attached to your order before delivery.' }
      ]
    },
    common: { language: 'Language' }
  },
  ar: {
    brand: { tagline: 'العب. اشترِ. افتح.', name: 'DIGIX' },
    nav: {
      store: 'المتجر', pcGames: 'ألعاب PC', steam: 'ستيم', xbox: 'إكس بوكس', support: 'الدعم',
      browseStore: 'تصفح المتجر', searchStore: 'ابحث في المتجر', admin: 'الإدارة', account: 'الحساب',
      cart: 'السلة', dashboard: 'لوحة التحكم', signIn: 'تسجيل الدخول', home: 'الصفحة الرئيسية DIGIX', menu: 'فتح القائمة'
    },
    footer: {
      description: 'سوق رقمي مميز لمفاتيح الألعاب وبطاقات الهدايا والشحن المصرّح به. مصمم للجزائر واللاعبين حول العالم.',
      account: 'الحساب', legal: 'قانوني', createAccount: 'إنشاء حساب', orders: 'الطلبات', library: 'المكتبة الرقمية',
      terms: 'الشروط والأحكام', privacy: 'سياسة الخصوصية', refund: 'سياسة الاسترجاع', contact: 'اتصل بنا',
      rights: 'جميع الحقوق محفوظة.', payments: 'دفع آمن عبر Chargily Pay. تسليم رقمي بعد تأكيد الدفع.'
    },
    home: {
      badge: 'سوق ألعاب رقمي مميز',
      heroLine1: 'العب.', heroLine2: 'اشترِ.', heroLine3: 'افتح.',
      heroDesc: 'مفاتيح ألعاب وبطاقات هدايا وشحن — ادفع بأمان بالدينار الجزائري عبر Chargily Pay واستلم في مكتبة DIGIX الخاصة بك.',
      explore: 'استكشف المتجر', steamCards: 'بطاقات ستيم',
      encryptedDelivery: 'تسليم مشفّر', chargilyCheckout: 'دفع عبر Chargily Pay', regionAware: 'حسب المنطقة',
      smartbuy: 'DIGIX SmartBuy', bestOffer: 'أفضل عرض. ربح حقيقي.', orderEngine: 'محرك الطلبات',
      regionCheck: 'فحص المنطقة', regionCheckValue: 'مطابقة EU / GLOBAL / MENA',
      fulfilment: 'التنفيذ', fulfilmentValue: 'شراء من المورّد وتحقق يدوي',
      marginGuard: 'حماية الهامش', marginGuardValue: 'تطبيق الحد الأدنى للهامش',
      autoPurchase: 'الشراء التلقائي', autoPurchaseValue: 'موافقة يدوية (افتراضي)',
      engineDesc: 'يقارن المحرك عروض المورّدين المصرّح بهم، ويحسب الربح الحقيقي، ويوقف الطلبات الخطرة للمراجعة اليدوية.',
      shopByCategory: 'تسوق حسب الفئة', pickPlatform: 'اختر منصتك',
      featured: 'مميز', readyToUnlock: 'جاهز للفتح', viewAll: 'عرض الكل ←',
      noFeatured: 'لا توجد منتجات مميزة بعد. تصفح', storeLink: 'المتجر',
      trustTitle: 'مبني على الثقة. مصمم للاعبين.',
      trustDesc: 'تسميات منطقة واضحة، دفع بالدينار الجزائري عبر Chargily Pay، تسليم مشفّر، وتحديثات واضحة للطلب من الدفع حتى التسليم.',
      startShopping: 'ابدأ التسوق',
      catalogUnavailable: 'كتالوج المتجر غير متاح',
      perks: [
        { title: 'مدفوعات موثّقة', desc: 'تتم معالجة المدفوعات عبر Chargily Pay بالدينار الجزائري (DZD). يتم تأكيد الطلب كمدفوع فقط بعد تأكيد دفع موقّع.' },
        { title: 'تسليم رقمي آمن', desc: 'يتم تشفير المفاتيح المسلّمة عند التخزين ولا يمكن كشفها إلا لصاحب الطلب، مع حد كشف مسجّل.' },
        { title: 'تسميات منطقة واضحة', desc: 'يعرض كل منتج منصته ومنطقته لتطابقه مع حسابك قبل الشراء.' },
        { title: 'توريد بمراجعة المشغّل', desc: 'يتم شراء كل طلب مدفوع من مورّد مصرّح به وربطه بطلبك قبل التسليم.' }
      ]
    },
    common: { language: 'اللغة' }
  }
} as const;

export type Messages = (typeof messages)['en'];
export function getMessages(locale: Locale): Messages {
  return messages[locale] as Messages;
}
