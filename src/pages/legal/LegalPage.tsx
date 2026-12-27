import { ArrowLeft } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { LogoMark } from "@/components/Logo";
import { navigate } from "@/router";

type Kind = "terms" | "privacy";

const CONTENT: Record<Kind, Record<"ar" | "en", { title: string; intro: string; sections: { h: string; p: string }[] }>> = {
  terms: {
    ar: {
      title: "شروط الخدمة",
      intro: "باستخدامك TIKSYRIA فإنك توافق على هذه الشروط. هذه صياغة أولية قصيرة ويجب مراجعتها من مستشار قانوني قبل الإطلاق التجاري.",
      sections: [
        { h: "١. الحساب", p: "أنت مسؤول عن سرية كلمة مرورك وعن كل نشاط يجري عبر حسابك. يجب أن تكون بياناتك صحيحة وأن تكون بعمر يسمح لك بإبرام هذه الاتفاقية." },
        { h: "٢. الاستخدام المقبول", p: "يُمنع استخدام المنصة لانتهاك حقوق الآخرين أو إرسال محتوى ضار أو مخالف للقانون. TIKSYRIA أداة مستقلة غير تابعة لـ TikTok أو ByteDance، ويلتزم المستخدم بشروط تلك المنصات أيضاً." },
        { h: "٣. الإعدادات والبيانات", p: "نحفظ إعداداتك (الأليرتات، الأهداف، التحديات، الروابط، التركيبات) في حسابك لمزامنتها بين أجهزتك. أنت تملك هذه البيانات ويمكنك طلب حذفها." },
        { h: "٤. الخدمة «كما هي»", p: "نسعى لاستمرارية الخدمة لكن لا نضمن خلوها من الانقطاع أو الأخطاء. البيانات المباشرة تعتمد على خادم الوسيط (relay) الخاص بك." },
        { h: "٥. التغييرات", p: "قد نحدّث هذه الشروط، وسنشير إلى التغييرات الجوهرية داخل المنصة." },
      ],
    },
    en: {
      title: "Terms of Service",
      intro: "By using TIKSYRIA you accept these terms. This is a short starting text and should be reviewed by a lawyer before a commercial launch.",
      sections: [
        { h: "1. Your account", p: "You are responsible for keeping your password secret and for all activity on your account. The information you provide must be accurate." },
        { h: "2. Acceptable use", p: "Do not use the platform to infringe the rights of others, send malicious content or break the law. TIKSYRIA is independent from TikTok / ByteDance and you must also follow those platforms' terms." },
        { h: "3. Settings and data", p: "We store your settings (alerts, goals, challenges, links, integrations) on your account so they sync across devices. The data is yours and you can request deletion." },
        { h: "4. Service 'as is'", p: "We aim for continuous availability but cannot guarantee an uninterrupted service. Live data depends on your own relay backend." },
        { h: "5. Changes", p: "We may update these terms and will highlight material changes in the product." },
      ],
    },
  },
  privacy: {
    ar: {
      title: "سياسة الخصوصية",
      intro: "نوضح هنا ما نجمعه فعلياً، وأين يُخزَّن، وكيف يمكنك حذفه. هذه صياغة أولية قصيرة تُراجع قانونياً قبل الإطلاق.",
      sections: [
        { h: "١. ما نجمعه", p: "البريد الإلكتروني، الاسم الكامل، رابط الصورة الشخصية (إن رفعت صورة)، ولغة الواجهة. إضافة إلى إعدادات لوحة التحكم التي تحفظها بنفسك." },
        { h: "٢. أين تُخزَّن البيانات", p: "المصادقة والإعدادات تُخزَّن في مشروع Supabase الخاص بك (Postgres + Storage)، وحماية الصفوف (RLS) تضمن أن كل مستخدم لا يرى إلا بياناته." },
        { h: "٣. التخزين المحلي", p: "نستخدم localStorage/sessionStorage لحفظ الجلسة ونسخة سريعة من الإعدادات. لا نستخدم أي متتبعات إعلانية أو كوكيز تحليلية." },
        { h: "٤. مزودو الخدمة", p: "تسجيل الدخول عبر Google يخضع لسياسة Google، والبريد يعتمد على مزوّد SMTP الذي تعدّه في Supabase. لا نبيع بياناتك." },
        { h: "٥. حقوقك", p: "يمكنك تعديل ملفك الشخصي أو حذف حسابك وبياناتك في أي وقت من صفحة الحساب أو بالتواصل معنا." },
      ],
    },
    en: {
      title: "Privacy Policy",
      intro: "Here is exactly what we collect, where it is stored and how to delete it. This is a short starting text that should be legally reviewed before launch.",
      sections: [
        { h: "1. What we collect", p: "Your email address, full name, avatar URL (if you upload one) and the dashboard language. Plus the dashboard settings you save yourself." },
        { h: "2. Where data lives", p: "Authentication and settings are stored in your own Supabase project (Postgres + Storage). Row Level Security guarantees a user can only read their own rows." },
        { h: "3. Local storage", p: "We use localStorage/sessionStorage for the session and a fast cache of your settings. No advertising or analytics trackers." },
        { h: "4. Providers", p: "Google sign-in is governed by Google's policy, and e-mail delivery uses the SMTP provider you configure in Supabase. We never sell your data." },
        { h: "5. Your rights", p: "You can edit your profile or delete your account and data at any time from the account page, or by contacting us." },
      ],
    },
  },
};

export default function LegalPage({ kind }: { kind: Kind }) {
  const { dir, lang } = useApp();
  const doc = CONTENT[kind][lang];
  return (
    <div dir={dir} className="app-bg noise min-h-screen">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="mb-8 flex items-center justify-between gap-3">
          <button type="button" onClick={() => navigate("/")} className="flex items-center gap-2">
            <LogoMark size={34} />
            <span className="font-display text-sm font-black tracking-[0.16em] text-gold-shine" dir="ltr">TIKSYRIA</span>
          </button>
          <button
            type="button"
            onClick={() => window.history.back()}
            className="flex items-center gap-1.5 rounded-xl border border-white/8 bg-black/30 px-3 py-2 text-[12px] font-bold text-zinc-400 transition hover:text-gold-300"
          >
            <ArrowLeft size={13} className="rtl:rotate-180" /> {lang === "ar" ? "رجوع" : "Back"}
          </button>
        </div>

        <h1 className="font-display text-3xl font-black text-gold-shine">{doc.title}</h1>
        <p className="mt-3 rounded-xl border border-gold-300/20 bg-gold-300/5 px-4 py-3 text-[12.5px] leading-relaxed text-gold-100/80">{doc.intro}</p>

        <div className="mt-6 space-y-4">
          {doc.sections.map((s) => (
            <section key={s.h} className="glass rounded-2xl p-4">
              <h2 className="mb-1.5 text-[14px] font-extrabold text-zinc-100">{s.h}</h2>
              <p className="text-[12.5px] leading-relaxed text-zinc-400">{s.p}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
