// English only on purpose: the legal text is not translated until a native speaker has checked it.
const SECTIONS: [title: string, body: string][] = [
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

export default function PrivacyPage() {
  return (
    <div lang="en" className="max-w-2xl mx-auto px-4 sm:px-6 py-16 space-y-8">
      <header className="space-y-2">
        <h1 className="heading text-2xl font-bold">Privacy policy</h1>
        <p className="text-xs text-muted-foreground font-mono">Last updated: 15 December 2026</p>
        <p className="text-[15px] leading-relaxed text-muted-foreground">
          GreenRanger is a small student project. This page says what it stores about you, who
          handles that data and how to have it deleted.
        </p>
      </header>

      {SECTIONS.map(([title, body]) => (
        <section key={title} className="space-y-2">
          <h2 className="heading text-lg font-semibold">{title}</h2>
          <p className="text-[15px] leading-relaxed text-muted-foreground">{body}</p>
        </section>
      ))}
    </div>
  );
}
