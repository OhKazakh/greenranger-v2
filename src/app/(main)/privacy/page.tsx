"use client";

import { useLang } from "@/context/LangContext";
import type { Lang } from "@/types";

type Section = [title: string, body: string];

// The English text is the authoritative one. The Russian and Kazakh versions are
// translations for convenience and have NOT been checked by a native speaker;
// each shows a notice saying so. Keep all three in step when the policy changes.
const EN_SECTIONS: Section[] = [
  [
    "What we store",
    "When you register: your name, your email address and your password. The password is stored only as a one-way hash that nobody can read back. While you are logged in: the reviews you write and the recycling points you suggest, each linked to your account. Your browser keeps a login cookie (7 days) and remembers your language and theme. Nothing else is collected.",
  ],
  [
    "What we do not store",
    "No analytics, no advertising trackers, no location history. The photo you give the “What is this?” tool is analysed inside your browser and never uploaded. Your position for “nearest points” is used in your browser only. Our database does not record IP addresses. To block abuse, the server keeps a short counter per address in memory for up to one hour, and our hosts keep ordinary server logs.",
  ],
  [
    "Who handles the data",
    "Vercel hosts the website. Render runs the server. Neon hosts the database. Cloudflare passes traffic to the server. Resend sends password-reset emails, so it sees your email address. Google serves the map and fonts, so it sees your IP address when a page loads. OpenStreetMap Nominatim receives the address you type in the nearest-points search. jsDelivr serves the code that runs the photo model. We do not sell data or share it with anyone else.",
  ],
  [
    "How long we keep it",
    "Until you delete your account. Password reset links expire after one hour.",
  ],
  [
    "Deleting your data",
    "Log in, open your profile and press “Delete account”. After you enter your password, your account, your reviews and your reset links are deleted at once. Points you suggested that still wait for review are deleted too. Points already published stay on the map, without any link to you. If you cannot log in, first use “Forgot password”, or write to the contact on the About page and we will delete your data for you.",
  ],
]

const RU_SECTIONS: Section[] = [
  [
    "Что мы храним",
    "При регистрации: ваше имя, адрес электронной почты и пароль. Пароль хранится только в виде одностороннего хеша, который никто не может прочитать обратно. Пока вы вошли в аккаунт: отзывы, которые вы пишете, и пункты приёма, которые вы предлагаете, — каждый привязан к вашему аккаунту. Ваш браузер хранит cookie для входа (7 дней) и запоминает ваш язык и тему. Больше ничего не собирается.",
  ],
  [
    "Что мы не храним",
    "Никакой аналитики, рекламных трекеров и истории местоположения. Фото, которое вы передаёте инструменту «Что это?», анализируется внутри вашего браузера и никогда не загружается. Ваше местоположение для поиска «ближайших пунктов» используется только в вашем браузере. Наша база данных не записывает IP-адреса. Для защиты от злоупотреблений сервер хранит в памяти короткий счётчик для каждого адреса не более одного часа, а наши хостинг-провайдеры ведут обычные журналы сервера.",
  ],
  [
    "Кто обрабатывает данные",
    "Vercel размещает сайт. Render запускает сервер. Neon размещает базу данных. Cloudflare передаёт трафик на сервер. Resend отправляет письма для сброса пароля, поэтому видит ваш адрес электронной почты. Google отдаёт карту и шрифты, поэтому видит ваш IP-адрес при загрузке страницы. OpenStreetMap Nominatim получает адрес, который вы вводите в поиске ближайших пунктов. jsDelivr отдаёт код, на котором работает модель распознавания фото. Мы не продаём данные и не передаём их никому другому.",
  ],
  [
    "Как долго мы храним данные",
    "Пока вы не удалите аккаунт. Ссылки для сброса пароля действуют один час.",
  ],
  [
    "Удаление ваших данных",
    "Войдите, откройте профиль и нажмите «Удалить аккаунт». После ввода пароля ваш аккаунт, ваши отзывы и ваши ссылки для сброса пароля удаляются сразу. Предложенные вами пункты, которые ещё ждут проверки, тоже удаляются. Уже опубликованные пункты остаются на карте без какой-либо связи с вами. Если вы не можете войти, сначала воспользуйтесь «Забыли пароль?» или напишите по контакту на странице «О проекте», и мы удалим ваши данные сами.",
  ],
];

const KK_SECTIONS: Section[] = [
  [
    "Біз не сақтаймыз",
    "Тіркелу кезінде: атыңыз, электрондық пошта мекенжайыңыз және құпия сөзіңіз. Құпия сөз тек бір бағытты хэш түрінде сақталады, оны ешкім кері оқи алмайды. Жүйеге кірген кезде: сіз жазған пікірлер мен сіз ұсынған қабылдау пункттері, әрқайсысы аккаунтыңызға байланған. Браузеріңіз кіру cookie-файлын (7 күн) сақтайды және тіліңіз бен тақырыбыңызды есте сақтайды. Басқа ештеңе жиналмайды.",
  ],
  [
    "Біз не сақтамаймыз",
    "Аналитика да, жарнамалық трекерлер де, орналасқан жер тарихы да жоқ. «Бұл не?» құралына берген фотоңыз браузеріңіздің ішінде талданады және ешқашан жүктелмейді. «Ең жақын пункттер» үшін орналасқан жеріңіз тек браузеріңізде қолданылады. Біздің дерекқор IP мекенжайларын жазбайды. Теріс пайдаланудан қорғау үшін сервер әр мекенжайға арналған қысқа санауышты жадта бір сағатқа дейін ғана сақтайды, ал хостинг провайдерлеріміз әдеттегі сервер журналдарын жүргізеді.",
  ],
  [
    "Деректерді кім өңдейді",
    "Vercel сайтты орналастырады. Render серверді іске қосады. Neon дерекқорды орналастырады. Cloudflare трафикті серверге жеткізеді. Resend құпия сөзді қалпына келтіру хаттарын жібереді, сондықтан электрондық пошта мекенжайыңызды көреді. Google картаны және қаріптерді береді, сондықтан бет жүктелгенде IP мекенжайыңызды көреді. OpenStreetMap Nominatim ең жақын пункттерді іздеуге енгізген мекенжайыңызды алады. jsDelivr фото моделін іске қосатын кодты береді. Біз деректерді сатпаймыз және басқа ешкіммен бөліспейміз.",
  ],
  [
    "Деректерді қанша уақыт сақтаймыз",
    "Аккаунтыңызды жойғанға дейін. Құпия сөзді қалпына келтіру сілтемелері бір сағаттан кейін жарамсыз болады.",
  ],
  [
    "Деректеріңізді жою",
    "Жүйеге кіріп, профиліңізді ашыңыз да, «Аккаунтты жою» түймесін басыңыз. Құпия сөзді енгізгеннен кейін аккаунтыңыз, пікірлеріңіз және қалпына келтіру сілтемелеріңіз бірден жойылады. Сіз ұсынған, әлі тексерісті күтіп тұрған пункттер де жойылады. Жарияланып қойған пункттер картада сізбен ешқандай байланыссыз қалады. Жүйеге кіре алмасаңыз, алдымен «Құпия сөзді ұмыттыңыз ба?» бөлімін пайдаланыңыз немесе «Туралы» бетіндегі байланысқа жазыңыз, біз деректеріңізді өзіміз жоямыз.",
  ],
];

const COPY: Record<
  Lang,
  { title: string; updated: string; intro: string; sections: Section[]; notice?: string; readEnglish?: string }
> = {
  en: {
    title: "Privacy policy",
    updated: "Last updated: 15 December 2026",
    intro:
      "GreenRanger is a small student project. This page says what it stores about you, who handles that data and how to have it deleted.",
    sections: EN_SECTIONS,
  },
  ru: {
    title: "Политика конфиденциальности",
    updated: "Последнее обновление: 15 декабря 2026",
    intro:
      "GreenRanger — небольшой студенческий проект. На этой странице указано, что он хранит о вас, кто обрабатывает эти данные и как их удалить.",
    sections: RU_SECTIONS,
    notice:
      "Этот перевод дан для удобства и может содержать ошибки. В случае расхождений действует английская версия.",
    readEnglish: "Читать английскую версию",
  },
  kk: {
    title: "Құпиялылық саясаты",
    updated: "Соңғы жаңарту: 2026 жылғы 15 желтоқсан",
    intro:
      "GreenRanger — шағын студенттік жоба. Бұл бетте жоба сіз туралы не сақтайтыны, бұл деректерді кім өңдейтіні және оларды қалай жоюға болатыны көрсетілген.",
    sections: KK_SECTIONS,
    notice:
      "Бұл аударма ыңғайлық үшін берілген және қателер болуы мүмкін. Айырмашылық болса, ағылшынша нұсқа басым болады.",
    readEnglish: "Ағылшынша нұсқасын оқу",
  },
};

export default function PrivacyPage() {
  const { lang, setLang } = useLang();
  const c = COPY[lang];

  return (
    <div lang={lang} className="max-w-2xl mx-auto px-4 sm:px-6 py-16 space-y-8">
      {c.notice && (
        <div role="note" className="rounded-xl border border-accent/40 bg-accent/10 px-4 py-3 text-sm text-foreground space-y-1">
          <p className="font-medium">{c.notice}</p>
          <button
            type="button"
            onClick={() => setLang("en")}
            className="text-accent underline font-medium"
          >
            {c.readEnglish}
          </button>
        </div>
      )}

      <header className="space-y-2">
        <h1 className="heading text-2xl font-bold">{c.title}</h1>
        <p className="text-xs text-muted-foreground font-mono">{c.updated}</p>
        <p className="text-[15px] leading-relaxed text-muted-foreground">{c.intro}</p>
      </header>

      {c.sections.map(([title, body]) => (
        <section key={title} className="space-y-2">
          <h2 className="heading text-lg font-semibold">{title}</h2>
          <p className="text-[15px] leading-relaxed text-muted-foreground">{body}</p>
        </section>
      ))}
    </div>
  );
}
