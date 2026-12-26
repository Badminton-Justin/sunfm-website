import { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import CoachApplicationForm from "@/components/team/CoachApplicationForm";
import TrackedCTALink from "@/components/TrackedCTALink";
import { coaches } from "@/lib/coaches";
import { studioPhotos } from "@/lib/studio";

// The team page doubles as the hiring page while we're hiring. When the job is
// filled, remove jobPosting (Google lists the job from it), the hiring sections,
// and the "We're Hiring" badge in Header.tsx.

export const metadata: Metadata = {
  title: "Our Team & Personal Trainer Jobs | Sun Functional Movement",
  description:
    "Meet the coaches at Sun Functional Movement in San Jose. We're hiring personal trainers, part time and full time, with training and ongoing coach education.",
  alternates: {
    canonical: "https://www.sunfm.fitness/team",
  },
  openGraph: {
    title: "We're hiring personal trainers in San Jose | Sun Functional Movement",
    description:
      "Meet our coaches and apply to join them. Part time or full time, with training and ongoing coach education.",
    type: "website",
    url: "https://www.sunfm.fitness/team",
    images: [{ url: "https://www.sunfm.fitness/images/jeffrey-sun-studio.jpg" }],
  },
};

const teamBreadcrumbs = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://www.sunfm.fitness" },
    { "@type": "ListItem", position: 2, name: "Team", item: "https://www.sunfm.fitness/team" },
  ],
};

const duties = [
  {
    title: "Coach 1-on-1",
    text: "One person, your full attention. You see the rep go wrong and help them fix it on the spot.",
  },
  {
    title: "Teach functional fitness",
    text: "Train people for real life: lifting a kid, climbing stairs, playing the sport they love.",
  },
  {
    title: "Look before you load",
    text: "Assess how each client moves, and find what’s stiff, weak or sore before you add weight.",
  },
  {
    title: "Write the program",
    text: "No copy-and-paste workouts. Build the plan around the person, track it, and change it as they progress.",
  },
  {
    title: "Help it stick",
    text: "Teach healthy habits your clients can keep up on the days they don’t see you.",
  },
  {
    title: "Be part of the team",
    text: "Talk through tricky cases with the other coaches, and help keep the studio clean and organized.",
  },
];

const requirements = [
  {
    title: "Personal training certification",
    text: "Current, from NASM, ACE, ACSM, NSCA, ISSA or an equivalent.",
    tag: "Required",
  },
  { title: "CPR/AED certification", text: "Active and up to date.", tag: "Required" },
  {
    title: "Bachelor’s degree",
    text: "In kinesiology or a related sports or medical field. A degree in another field works if you also have 3 or more years of relevant experience.",
    tag: "Required",
  },
  {
    title: "Experience in a gym, studio or sports performance setting",
    text: "3 to 5 years or more is ideal. If you have less, show us you learn quickly on the job.",
    tag: "Required",
  },
  {
    title: "A good eye for movement",
    text: "You can make an exercise safer without making everything easy.",
  },
  {
    title: "Clear, plain coaching",
    text: "You can explain a hard fitness topic simply, and adapt to the person in front of you.",
  },
  {
    title: "Reliable and good with people",
    text: "You’re on time, and you build relationships that help clients reach long-term health goals.",
  },
  {
    title: "Functional movement and mobility training",
    text: "It helps if you already know it.",
    tag: "Nice to have",
  },
];

const training = [
  {
    title: "First, you shadow",
    text: "Watch our coaches run real sessions, and ask why they picked each exercise.",
  },
  {
    title: "Then you coach with backup",
    text: "Lead parts of a session with a senior coach in the room, and talk it over after.",
  },
  {
    title: "Then you take your own clients",
    text: "Start with a few, and get regular feedback as your schedule fills.",
  },
  {
    title: "And you never stop learning",
    text: "Coach education is ongoing here, for new coaches and experienced ones.",
  },
];

const facts = [
  {
    title: "Flexible hours",
    text: "Part time or full time. Tell us when you can work, and we’ll start there.",
  },
  {
    title: "1-on-1 coaching",
    text: "One client at a time, so you can give every rep your attention.",
  },
  {
    title: "Ongoing training",
    text: "We teach you how we coach, and coach education continues after that.",
  },
  {
    title: "A full studio",
    text: "Squat racks, cables, free weights and a turf lane on Parkmoor Ave in San Jose.",
  },
];

const jobPosting = {
  "@context": "https://schema.org",
  "@type": "JobPosting",
  title: "Personal Trainer",
  description: `<p>Sun Functional Movement is hiring personal trainers for our functional fitness studio in San Jose. All coaching is 1-on-1. Most of our clients are busy professionals between 25 and 65. Hours are flexible, part time or full time. We train you, and coach education is ongoing.</p><p>What you'll do:</p><ul>${duties
    .map((d) => `<li>${d.title}: ${d.text}</li>`)
    .join("")}</ul><p>What we're looking for:</p><ul>${requirements
    .map((r) => `<li>${r.title}${r.tag ? ` (${r.tag.toLowerCase()})` : ""}: ${r.text}</li>`)
    .join("")}</ul>`,
  datePosted: "2026-12-26",
  employmentType: ["FULL_TIME", "PART_TIME"],
  directApply: true,
  hiringOrganization: {
    "@type": "Organization",
    name: "Sun Functional Movement",
    sameAs: "https://www.sunfm.fitness",
    logo: "https://www.sunfm.fitness/images/logo.png",
  },
  jobLocation: {
    "@type": "Place",
    address: {
      "@type": "PostalAddress",
      streetAddress: "1401 Parkmoor Ave, Suite 100",
      addressLocality: "San Jose",
      addressRegion: "CA",
      postalCode: "95126",
      addressCountry: "US",
    },
  },
};

const container = "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8";
const h2 = "font-display text-4xl md:text-5xl leading-[1.05] tracking-tight text-[#1a1a1a] text-balance";
const applyButton =
  "inline-block rounded-full bg-[#FFD140] px-9 py-4 font-semibold text-[#1a1a1a] transition-colors hover:bg-[#f0c430]";

export default async function TeamPage() {
  // Read here so the first HTML an ad visitor gets already has no form fields.
  const userAgent = (await headers()).get("user-agent") ?? "";
  const metaInAppBrowser = /Instagram|FBAN|FBAV|FB_IAB|FBIOS/i.test(userAgent);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(teamBreadcrumbs) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jobPosting) }}
      />
      <Header />
      <main className="bg-[#EEEADA] text-[#1a1a1a]">
        {/* Hero */}
        <section className="relative bg-[#121414] text-white">
          <div className="relative h-[34vh] max-h-80 md:absolute md:inset-y-0 md:right-0 md:h-auto md:max-h-none md:w-[44%]">
            <Image
              src={studioPhotos.pullUpRig.src}
              alt="A SunFM coach doing a pull-up at the San Jose studio, seen from behind"
              fill
              sizes="(min-width: 768px) 44vw, 100vw"
              className="object-cover object-[50%_36%]"
              priority
            />
          </div>
          <div className={container}>
            <div className="flex flex-col items-start justify-center py-10 md:min-h-[600px] md:w-[54%] md:py-20 md:pr-12">
              <h1 className="font-display text-5xl leading-[1.05] tracking-tight text-balance lg:text-6xl xl:text-7xl">
                Become the coach people stay with for years
              </h1>
              <p className="mt-6 mb-8 max-w-xl text-lg leading-relaxed text-white/80 md:text-xl">
                We’re hiring personal trainers at our San Jose studio. You’ll coach 1-on-1, get to know
                your clients well, and keep getting better at the job with a team that teaches you.
              </p>
              <TrackedCTALink href="#apply-to-coach" section="team_hiring_hero" buttonText="Apply now" className={applyButton}>
                Apply now
              </TrackedCTALink>
            </div>
          </div>
        </section>

        {/* Why work here */}
        <section className="bg-[#FFD140]">
          <ul className={`${container} grid gap-x-10 gap-y-8 py-12 sm:grid-cols-2 lg:grid-cols-4 lg:py-14`}>
            {facts.map((fact) => (
              <li key={fact.title}>
                <p className="font-display text-[1.75rem] leading-tight">{fact.title}</p>
                <p className="mt-2 leading-relaxed">{fact.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* The job */}
        <section className="py-16 md:py-24">
          <div className={`${container} grid gap-x-16 gap-y-8 md:grid-cols-2 md:gap-y-16`}>
            <div>
              <h2 className={h2}>Meet your next client</h2>
              <p className="mt-5 max-w-lg text-lg leading-relaxed text-[#55524a]">
                They’re somewhere between 25 and 65, with a busy job and a chair they sit in too much.
                Their back is stiff. One knee complains on the stairs.
              </p>
              <p className="mt-4 max-w-lg text-lg leading-relaxed text-[#55524a]">
                They don’t need someone to count reps. They need a coach who notices how they move,
                helps them get strong, and remembers what they said last week. That’s the job.
              </p>
            </div>
            <ul className="divide-y divide-[#d3cdb8] border-y border-[#d3cdb8]">
              {duties.map((duty) => (
                <li key={duty.title} className="py-5">
                  <h3 className="text-lg font-bold">{duty.title}</h3>
                  <p className="mt-1 text-[#55524a]">{duty.text}</p>
                </li>
              ))}
            </ul>
            <h2 className={`${h2} mt-6 md:mt-0`}>What we’re looking for</h2>
            <ul className="divide-y divide-[#d3cdb8] border-y border-[#d3cdb8]">
              {requirements.map((item) => (
                <li key={item.title} className="py-5">
                  <div className="flex items-start justify-between gap-4">
                    <h3 className="text-lg font-bold leading-snug">{item.title}</h3>
                    {item.tag && (
                      <span
                        className={`shrink-0 rounded-md px-2.5 py-0.5 text-sm font-semibold ${
                          item.tag === "Required" ? "bg-[#FFD140]" : "bg-white"
                        }`}
                      >
                        {item.tag}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-[#55524a]">{item.text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Training */}
        <section className="bg-white py-16 md:py-24">
          <div className={container}>
            <h2 className={h2}>You won’t have to figure it out alone</h2>
            <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {training.map((step) => (
                <li key={step.title} className="border-t-[6px] border-[#FFD140] pt-5">
                  <h3 className="text-lg font-bold">{step.title}</h3>
                  <p className="mt-1 text-[#55524a]">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* A card per coach; each full profile lives on /team/<slug>. Client-facing
            "meet the team" links land here, past the hiring sections. */}
        <section id="coaches" className="py-16 md:py-24">
          <div className={container}>
            <h2 className={h2}>Meet our team</h2>
            <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-5">
              {coaches.map((coach) => (
                <Link
                  key={coach.slug}
                  href={`/team/${coach.slug}`}
                  className="group block max-lg:first:col-span-2"
                >
                  <div className="relative mb-3 aspect-[4/5] overflow-hidden rounded-2xl max-lg:group-first:aspect-[5/4]">
                    <Image
                      src={coach.image}
                      alt={coach.name}
                      fill
                      sizes="(min-width: 1024px) 20vw, 100vw"
                      className="object-cover object-[50%_45%] transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </div>
                  <h3 className="text-lg font-bold transition-colors group-hover:text-[#CB4538]">
                    {coach.name}
                  </h3>
                  <p className="text-[15px] font-semibold text-[#CB4538]">{coach.title}</p>
                  <p className="mt-1 text-[15px] leading-snug text-[#55524a]">{coach.highlight}</p>
                </Link>
              ))}
            </div>
            <p className="mt-12 text-lg">
              Want to train with us instead?{" "}
              <TrackedCTALink
                href="/#apply"
                section="team_page_footer_cta"
                buttonText="Book Your Free Consultation"
                className="font-semibold text-[#CB4538] underline underline-offset-4 hover:text-[#1a1a1a]"
              >
                Book your free consultation
              </TrackedCTALink>
            </p>
          </div>
        </section>

        {/* The studio */}
        <section className="bg-[#121414] text-white">
          <div className="relative h-[56vw] max-h-[520px]">
            <Image
              src={studioPhotos.turfLane.src}
              alt={studioPhotos.turfLane.alt}
              fill
              sizes="100vw"
              className="object-cover"
            />
          </div>
          <div className={`${container} flex flex-wrap justify-between gap-x-8 gap-y-1 py-7`}>
            <strong>Squat racks, cable machines, free weights and a turf lane.</strong>
            <span>107 reviews and 13,000+ sessions coached</span>
          </div>
        </section>

        {/* Apply */}
        <section id="apply-to-coach" className="bg-white py-16 md:py-24">
          <div className={`${container} grid gap-12 md:grid-cols-2 md:gap-16`}>
            <div>
              <h2 className={h2}>Show us how you coach</h2>
              <p className="mt-5 text-lg text-[#55524a]">Skip the cover letter. One minute of you coaching tells us more.</p>
              <ol className="mt-8 divide-y divide-[#d3cdb8] border-y border-[#d3cdb8] text-[17px]">
                <li className="py-4">
                  <strong>Send this form.</strong>{" "}
                  <span className="text-[#55524a]">
                    Include a 60-second video of you teaching a hip hinge to a beginner. A phone
                    video is fine.
                  </span>
                </li>
                <li className="py-4">
                  <strong>Talk with Jeff.</strong>{" "}
                  <span className="text-[#55524a]">A short call about you and the job.</span>
                </li>
                <li className="py-4">
                  <strong>Visit the studio.</strong>{" "}
                  <span className="text-[#55524a]">Meet the team and coach a practice session.</span>
                </li>
              </ol>
            </div>
            <CoachApplicationForm deferFields={metaInAppBrowser} />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
