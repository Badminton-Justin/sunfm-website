"use client";

import { useState, useRef, useEffect, useLayoutEffect, ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import posthog from "posthog-js";
import { trackEvent, setEnhancedConversionUserData } from "@/lib/analytics";
import { captureAttribution } from "@/lib/attribution";
import { getCameFrom } from "@/lib/came-from";
import { trackMetaLead } from "@/lib/meta-pixel";
import { SMS_CONSENT_LABEL, SMS_CONSENT_TEXT } from "@/lib/sms-consent";
import { studioPhotos } from "@/lib/studio";
import StudioStrip from "@/components/StudioStrip";

const START_STUDIO_PHOTOS = [studioPhotos.frontDesk, studioPhotos.trainingFloor, studioPhotos.turfLane];

const R2_BASE = "https://pub-46d372e7b4b84eaf8efe9f21cab9b2ba.r2.dev";

const FAQ_ITEMS = [
  {
    q: "What happens during the free consultation?",
    a: "I'll run a real movement assessment, walk you through a short workout focused on breathwork, core, and mobility. Then we'll map out a plan for you.",
  },
  {
    q: "What makes your training different?",
    a: "My background is in Human Biology and I worked as an EMT before becoming a trainer. I specialize in movement pattern correction — finding what's actually causing your pain or limitation, not just managing symptoms. The work focuses on mobility, strength that holds up over time, and undoing what desk work does to a body.",
  },
  {
    q: "How do you track progress?",
    a: "A training app tracks your workouts and progression. I check in on the big compound lifts monthly. For mobility work, I track pain levels and range of motion week over week. We set clear benchmarks during the consultation so you know what to look for.",
  },
  {
    q: "I have an injury or pain. Can I still train?",
    a: "Yes. Many of my clients come in while managing chronic pain or recovering from injury. I specialize in transitioning safely from therapy to training, often in coordination with your PT or doctor.",
  },
  {
    q: "How much does training cost?",
    a: "Packages vary by frequency. Most of my clients train 2-3 times a week. I'll cover specific pricing during the consultation once I know what fits your schedule and goals.",
  },
];

type StartTheme = {
  eyebrow: string;
  headline: string;
  subhead: string;
};

const DEFAULT_THEME: StartTheme = {
  eyebrow: "Personal training in San Jose & South Bay",
  headline: "Train without breaking down.",
  subhead:
    "For busy professionals who want to feel strong, move well, and stay that way for the long run. Mobility, strength for longevity, and undoing what desk work does to your body.",
};

// Keyed off the Google Ads final-URL ?t= param, matching the ad group themes
// documented in docs/ads-plan/GOOGLE-ADS-REPORT.md. Every ad group currently
// points at the same generic /start page, which is a big part of why Quality
// Score is cratering — this lets each ad group land on copy that actually
// echoes what was searched, without splitting the form/tracking across pages.
const START_THEMES: Record<string, StartTheme> = {
  "san-jose": {
    eyebrow: "Personal trainer in San Jose",
    headline: "Train without breaking down.",
    subhead:
      "San Jose-based, in-studio or on-site. For busy professionals who want to feel strong, move well, and stay that way for the long run.",
  },
  sunnyvale: {
    eyebrow: "Personal trainer serving Sunnyvale",
    headline: "Train without breaking down.",
    subhead:
      "Based in San Jose, training clients throughout Sunnyvale. Mobility, strength for longevity, and undoing what desk work does to your body.",
  },
  cupertino: {
    eyebrow: "Personal trainer serving Cupertino",
    headline: "Train without breaking down.",
    subhead:
      "Based in San Jose, training clients throughout Cupertino. Mobility, strength for longevity, and undoing what desk work does to your body.",
  },
  "santa-clara": {
    eyebrow: "Personal trainer serving Santa Clara",
    headline: "Train without breaking down.",
    subhead:
      "Based in San Jose, training clients throughout Santa Clara. Mobility, strength for longevity, and undoing what desk work does to your body.",
  },
  "mountain-view": {
    eyebrow: "Personal trainer serving Mountain View",
    headline: "Train without breaking down.",
    subhead:
      "Based in San Jose, training clients throughout Mountain View. Mobility, strength for longevity, and undoing what desk work does to your body.",
  },
  "over-40": {
    eyebrow: "Strength training after 40",
    headline: "Get strong again after 40.",
    subhead:
      "Strength and mobility training built for a body that's spent years at a desk. No bootcamp burnout, just a plan that fits where you're starting from.",
  },
  mobility: {
    eyebrow: "Mobility coaching in San Jose",
    headline: "Move like your body actually can.",
    subhead:
      "Mobility-first personal training for stiff hips, tight shoulders, and the aches that come from years at a desk.",
  },
  "desk-worker": {
    eyebrow: "For desk workers who sit all day",
    headline: "Undo what your desk is doing to your body.",
    subhead:
      "Mobility and strength training built for people who sit eight-plus hours a day and want to move and feel better.",
  },
  "return-to-training": {
    eyebrow: "Getting back into training",
    headline: "Ease back into training the right way.",
    subhead:
      "Coming back from a break, an injury, or physical therapy? A program built around where your body actually is right now, not where it used to be.",
  },
  "busy-professionals": {
    eyebrow: "For busy professionals",
    headline: "Real training that fits a packed week.",
    subhead:
      "Efficient, focused sessions built around your schedule. Strength, mobility, and real results without turning your week upside down.",
  },
  "senior-strength": {
    eyebrow: "Strength training for older adults",
    headline: "Build strength that holds up for the long run.",
    subhead:
      "Strength and balance training built for older adults who want to stay independent, capable, and steady on their feet.",
  },
};

function resolveTheme(themeKey?: string): StartTheme {
  if (!themeKey) return DEFAULT_THEME;
  return START_THEMES[themeKey] || DEFAULT_THEME;
}

// PostHog experiment "start-price-faq": the "price" variant answers the cost
// question with the real range. Exposure is recorded only when a visitor opens
// that question, so the test compares the people who actually read an answer.
const PRICE_FAQ_QUESTION = "How much does training cost?";
const PRICE_FAQ_ANSWER_WITH_RANGE =
  "Expect $100–130 per session, depending on how often you train and which package fits. Most of my clients train 2-3 times a week. Your first session is free, and I'll walk you through exact options once I know your schedule and goals.";

const GOALS = [
  "Build strength and muscle",
  "Lose weight and feel better",
  "Fix pain and improve mobility",
  "Get in shape for the long run",
  "Return to training after a break",
  "Figure out where to start",
];

const VIDEO_TESTIMONIALS = [
  { name: "Marshall", result: "4-year client · Pain-free strength", poster: "Marshall_Edited_Poster.jpg", video: "Marshall_Edited.mp4" },
  { name: "Sneha", result: "Structured health lifestyle", poster: "Sneha_Edited_Poster.jpg", video: "Sneha_Edited.mp4" },
  { name: "Cristina", result: "Achieved goal weight", poster: "Cristina_Edited_Poster.jpg", video: "Cristina_Edited.mp4" },
  { name: "Kanth", result: "Discipline and strength", poster: "Kanth_Edited_Poster.jpg", video: "Kanth_Edited.mp4" },
  { name: "Josh", result: "3+ years consistent", poster: "Josh_Edited_Poster.jpg", video: "Josh_Edited.mp4" },
  { name: "Chen", result: "Cured neck and back pain", poster: "Chen_Edited_Poster.jpg", video: "Chen_Edited.mp4" },
  { name: "Curtis", result: "Flexibility and strength", poster: "Curtis_Edited_Poster.jpg", video: "Curtis_Edited.mp4" },
  { name: "Karson", result: "Functional strength for life", poster: "Karson_Edited_Poster.jpg", video: "Karson_Edited.mp4" },
];

const TEXT_TESTIMONIALS = [
  { quote: "I originally only planned to do sessions for a few months, and now it's been 4 years. Sessions with Jeff are really great and I'd recommend them to anyone.", name: "Marshall", result: "Pain-free strength" },
  { quote: "My body feels like a well-oiled machine and I feel stronger than ever before. He has been the best investment in my fitness journey and I highly recommend him.", name: "Sneha", result: "Structured health lifestyle" },
  { quote: "He made things seem doable rather than overwhelming. Jeff is incredibly easy to work with and he's truly become a friend. With his help, I've achieved my goal weight and I'm still going strong.", name: "Cristina", result: "Achieved goal weight" },
  { quote: "Before working with Jeff, I was never disciplined. Now, it has changed significantly for my workouts and diet. Thank you Jeff, thank you for everything.", name: "Kanth", result: "Discipline and strength" },
  { quote: "Working with Jeff completely changed the way that I train. His programs have helped me stay consistent for over 3 years. I would highly recommend working with Jeff.", name: "Josh", result: "3+ years consistent" },
  { quote: "Jeff helps me move out of my comfort zone. He really understands what I would like to achieve.", name: "Chen", result: "Cured neck and back pain" },
  { quote: "Jeff is very detail oriented. The workouts were much more fun and I saw a lot of results. He was able to balance out my body and keep me consistent.", name: "Curtis", result: "Flexibility and strength" },
  { quote: "Before Jeff, I went to the gym once a week. After, I consistently go to the gym twice a week. My strength has gotten a lot better and my body has gotten a lot more toned.", name: "Karson", result: "Functional strength for life" },
];

// Always resolves to the next occurring 15th of a month, so the banner
// carries a real, near-term deadline without needing a hardcoded date
// that quietly expires and sits stale until someone happens to notice
// (this has already happened with a fixed date on this banner, and with
// the "through June 30" / "through July 15" copy left stale in live
// Google Ads descriptions for weeks — see the 2026-07-31 fix).
function getRollingPromoDeadline(): string {
  const now = new Date();
  const target =
    now.getDate() <= 15
      ? new Date(now.getFullYear(), now.getMonth(), 15)
      : new Date(now.getFullYear(), now.getMonth() + 1, 15);
  return target.toLocaleDateString("en-US", { month: "long", day: "numeric" });
}

// Scroll to the form and put the cursor in the name field. Fires
// start-form-open first so a deferred form (see FormPreview) swaps its real
// fields in before the focus lands.
// True only while goToForm itself is focusing the name field, so that focus
// isn't counted as form_start: a button tap shows interest in the form, not
// that the visitor started filling it in (button taps are tracked as
// cta_click/banner_click). Focus events fire synchronously inside .focus().
let focusFromButton = false;

function goToForm(): boolean {
  window.dispatchEvent(new Event("start-form-open"));
  const form = document.getElementById("start-form");
  if (!form) return false;
  form.scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(() => {
    const nameInput = form.querySelector('input[name="name"]') as HTMLInputElement | null;
    if (!nameInput) return;
    focusFromButton = true;
    nameInput.focus();
    focusFromButton = false;
  }, 600);
  return true;
}

// Meta's in-app browser autofill looks for a contact form when an ad's landing
// page opens, then scrolls the first field to the top of the screen -- so ad
// visitors skipped the headline and everything above the form. For those
// visitors the page first renders this stand-in: the same labels and boxes
// with the same classes, but no form controls for autofill to find. The first
// press on it swaps the real form in. React applies updates from a press
// before the tap's click, so the real field is under the finger in time and
// the tap focuses it natively; autofill then offers itself at the moment the
// visitor starts filling the form in.
function FormPreview({
  inputClasses,
  onActivate,
}: {
  inputClasses: string;
  onActivate: (fieldId?: string) => void;
}) {
  const field = (id: string, label: string, placeholder: string, isSelect = false) => (
    <div>
      <div className="block text-sm font-medium text-gray-700 mb-1.5">{label}</div>
      <div
        role="textbox"
        aria-label={label}
        data-field={id}
        tabIndex={0}
        onFocus={() => onActivate(id)}
        className={`${inputClasses} cursor-text${isSelect ? " appearance-none" : ""}`}
        style={
          isSelect
            ? {
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%236b7280' stroke-width='1.5'%3E%3Cpath d='M6 8l4 4 4-4'/%3E%3C/svg%3E\")",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "right 0.875rem center",
                backgroundSize: "1.25rem",
                paddingRight: "2.75rem",
              }
            : { color: "#9ca3af" } // placeholder-gray-400
        }
      >
        {placeholder}
      </div>
    </div>
  );

  return (
    <div
      className="space-y-4"
      onPointerDown={(e) =>
        onActivate((e.target as HTMLElement).closest("[data-field]")?.getAttribute("data-field") ?? undefined)
      }
    >
      {field("name", "Your name", "Jane Doe")}
      {field("email", "Email", "jane@example.com")}
      {field("phone", "Phone", "(408) 555-0123")}
      {field("goal", "What's your main goal?", "Pick one", true)}
      <div>
        <div className="flex items-start gap-3">
          <span className="mt-0.5 h-5 w-5 shrink-0 rounded-[4px] border border-gray-400 bg-white" aria-hidden="true" />
          <span className="text-sm text-gray-700 -my-2 py-2">{SMS_CONSENT_LABEL}</span>
        </div>
        <p className="text-xs text-gray-500 leading-relaxed mt-2 pl-8">{SMS_CONSENT_TEXT}</p>
      </div>
      <button
        type="button"
        onClick={() => onActivate("name")}
        className="w-full bg-[#CB4538] hover:bg-[#a83829] text-white font-semibold py-3.5 rounded-lg transition-colors text-base"
      >
        Request my free consultation
      </button>
      <p className="text-xs text-gray-500 leading-relaxed">
        By submitting, you agree to be contacted about your consultation by email.{" "}
        <Link href="/terms" className="underline hover:text-[#CB4538]">
          Terms of Service
        </Link>{" "}
        |{" "}
        <Link href="/privacy" className="underline hover:text-[#CB4538]">
          Privacy Policy
        </Link>
        .
      </p>
    </div>
  );
}

function LaunchBanner() {
  useEffect(() => {
    trackEvent("banner_impression", { promo_name: "launch_offer_rolling" });
  }, []);

  const scrollToForm = () => {
    trackEvent("banner_click", { promo_name: "launch_offer_rolling" });
    goToForm();
  };

  const deadline = getRollingPromoDeadline();

  return (
    <div className="bg-[#FFD140] text-[#1a1a1a]">
      <button
        type="button"
        onClick={scrollToForm}
        className="block w-full max-w-6xl mx-auto px-4 sm:px-6 py-2.5 text-center text-sm sm:text-base font-medium hover:underline focus:underline focus:outline-none"
      >
        <strong>Your first session is free.</strong> Sign up by {deadline} and you also get a free home workout set.
      </button>
    </div>
  );
}

function Carousel({ children, ariaLabel }: { children: ReactNode; ariaLabel: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (!scrollRef.current) return;
    const el = scrollRef.current;
    const scrollAmount = el.clientWidth * 0.6;
    if (direction === "right") {
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (el.scrollLeft >= maxScroll - 10) {
        el.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        el.scrollBy({ left: scrollAmount, behavior: "smooth" });
      }
    } else {
      if (el.scrollLeft <= 10) {
        el.scrollTo({ left: el.scrollWidth - el.clientWidth, behavior: "smooth" });
      } else {
        el.scrollBy({ left: -scrollAmount, behavior: "smooth" });
      }
    }
    trackEvent("testimonial_carousel_nav", { direction, page_source: "start_page" });
  };

  return (
    <div className="relative">
      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-4 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
      >
        {children}
      </div>
      <button
        type="button"
        onClick={() => scroll("left")}
        aria-label={`Previous ${ariaLabel}`}
        className="hidden md:flex absolute -left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white shadow-lg border border-black/10 items-center justify-center hover:bg-[#CB4538] hover:text-white hover:border-[#CB4538] transition-all z-10"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => scroll("right")}
        aria-label={`Next ${ariaLabel}`}
        className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-white shadow-lg border border-black/10 items-center justify-center hover:bg-[#CB4538] hover:text-white hover:border-[#CB4538] transition-all z-10"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
    </div>
  );
}

const STAR = (
  <svg className="w-4 h-4 text-[#FFD140]" fill="currentColor" viewBox="0 0 20 20">
    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
  </svg>
);

export default function StartLanding({
  themeKey,
  deferFields = false,
  priceFaqVariant,
  twoStepVariant,
}: {
  themeKey?: string;
  deferFields?: boolean;
  priceFaqVariant?: string;
  twoStepVariant?: string;
}) {
  const theme = resolveTheme(themeKey);
  // Experiment "start-two-step-form" (assigned in page.tsx): the two_step
  // variant asks for the goal first, as buttons, then the contact details.
  // Step 1 has no form fields, so Meta's autofill has nothing to scroll to and
  // those visitors don't need the stand-in form.
  const twoStep = twoStepVariant === "two_step";
  const [onContactStep, setOnContactStep] = useState(false);
  const contactStarted = useRef(false);
  const contactHeadingRef = useRef<HTMLHeadingElement>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    goal: "",
  });
  const [smsConsent, setSmsConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<"idle" | "success" | "error">("idle");
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [isFormVisible, setIsFormVisible] = useState(false);
  const [showVideoTestimonials, setShowVideoTestimonials] = useState(false);
  const hasStarted = useRef(false);
  const successRef = useRef<HTMLDivElement>(null);
  const videoSectionRef = useRef<HTMLDivElement>(null);
  const attributionRef = useRef<Record<string, string>>({});
  const formViewed = useRef(false);
  const priceFaqExposed = useRef(false);
  const [fieldsLive, setFieldsLive] = useState(!deferFields);

  useEffect(() => {
    if (fieldsLive) return;
    const open = () => setFieldsLive(true);
    window.addEventListener("start-form-open", open);
    return () => window.removeEventListener("start-form-open", open);
  }, [fieldsLive]);

  const pendingFocus = useRef<string | null>(null);

  const activateFields = (fieldId?: string) => {
    if (fieldId) pendingFocus.current = fieldId;
    setFieldsLive(true);
  };

  // Focus the real field that replaced the tapped (or tabbed-to) stand-in.
  // A layout effect runs inside the press that caused the swap, which iOS
  // needs before it will open the keyboard. The press's own default action
  // can still move focus off it afterwards (it targets the removed stand-in),
  // so focus again when the press ends.
  useLayoutEffect(() => {
    if (!fieldsLive || !pendingFocus.current) return;
    const el = document.getElementById(pendingFocus.current);
    pendingFocus.current = null;
    if (!el) return;
    el.focus();
    const refocus = () => el.focus();
    window.addEventListener("pointerup", refocus, { once: true, capture: true });
    const t = setTimeout(() => window.removeEventListener("pointerup", refocus, true), 1500);
    return () => {
      clearTimeout(t);
      window.removeEventListener("pointerup", refocus, true);
    };
  }, [fieldsLive]);

  // Record the exposure with the form the server rendered, so PostHog's
  // experiment results count each visitor under the version they saw.
  useEffect(() => {
    if (!twoStepVariant || !posthog.__loaded) return;
    posthog.register({ "$feature/start-two-step-form": twoStepVariant });
    posthog.capture("$feature_flag_called", {
      $feature_flag: "start-two-step-form",
      $feature_flag_response: twoStepVariant,
    });
  }, [twoStepVariant]);

  // Moving to step 2 takes focus to its heading for screen readers, and brings
  // the top of the form back if picking a lower button had scrolled past it.
  useEffect(() => {
    if (!onContactStep) return;
    contactHeadingRef.current?.focus({ preventScroll: true });
    const form = document.getElementById("start-form");
    if (form && form.getBoundingClientRect().top < 0) {
      form.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [onContactStep]);

  useEffect(() => {
    attributionRef.current = captureAttribution();
    trackEvent("start_page_view", { landing_theme: themeKey || "default" });
  }, [themeKey]);

  useEffect(() => {
    if (submitStatus === "success" && successRef.current) {
      successRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [submitStatus]);

  // Lazy-load video testimonials: don't fetch video metadata until the
  // carousel section is close to entering the viewport.
  useEffect(() => {
    if (!videoSectionRef.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShowVideoTestimonials(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px" }
    );
    observer.observe(videoSectionRef.current);
    return () => observer.disconnect();
  }, []);

  // Drop-off measurement: which sections people reach, and how far down they
  // scroll. Each fires once per page load. A section counts as reached once
  // its top has passed 60% of the way down the screen. Checked on every
  // scroll rather than with an IntersectionObserver, because a fast flick on
  // a phone can carry a whole section past the trigger zone between frames
  // and the observer never sees it.
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("[data-track]"));
    const seen = new Set<string>();
    const marks = [25, 50, 75, 90];
    const fired = new Set<number>();

    const check = () => {
      const line = window.innerHeight * 0.6;
      for (const el of sections) {
        const name = el.dataset.track;
        if (!name || seen.has(name)) continue;
        if (el.getBoundingClientRect().top < line) {
          seen.add(name);
          trackEvent("start_section_view", { section_name: name, page_source: "start_page" });
        }
      }

      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (max > 0) {
        const pct = (window.scrollY / max) * 100;
        for (const mark of marks) {
          if (pct >= mark && !fired.has(mark)) {
            fired.add(mark);
            trackEvent("start_scroll_depth", { percent: mark, page_source: "start_page" });
          }
        }
      }

      if (seen.size === sections.length && fired.size === marks.length) {
        window.removeEventListener("scroll", check);
      }
    };

    check();
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, []);

  // Hide the mobile sticky CTA when the form itself is visible on screen.
  useEffect(() => {
    const form = document.getElementById("start-form");
    if (!form) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsFormVisible(entry.isIntersecting);
        if (entry.isIntersecting && !formViewed.current) {
          formViewed.current = true;
          trackEvent("start_form_view", { page_source: "start_page" });
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(form);
    return () => observer.disconnect();
  }, []);

  // form_start = the visitor started filling the form in: their own tap into a
  // field, or their first input (which also covers typing after a button put
  // the cursor in Name for them, and autofill).
  const markFormStart = (fieldName: string) => {
    if (hasStarted.current) return;
    hasStarted.current = true;
    trackEvent("form_start", { first_field: fieldName, page_source: "start_page" });
  };

  // The visitor reached for a contact field. form_start isn't comparable
  // between the two form versions (one tap on a goal button counts), so this
  // is the like-for-like measure of starting on name, email or phone.
  const markContactStart = (fieldName: string) => {
    if (contactStarted.current || fieldName === "goal") return;
    contactStarted.current = true;
    trackEvent("form_contact_start", { first_field: fieldName, page_source: "start_page" });
  };

  const pickGoal = (goal: string) => {
    markFormStart("goal");
    trackEvent("form_field_complete", { field_name: "goal", page_source: "start_page" });
    setFormData((prev) => ({ ...prev, goal }));
    setFieldsLive(true);
    setOnContactStep(true);
  };

  const handleFieldFocus = (fieldName: string) => {
    if (focusFromButton) return;
    markFormStart(fieldName);
    markContactStart(fieldName);
  };

  const handleFieldBlur = (fieldName: string, value: string) => {
    if (value.trim()) {
      trackEvent("form_field_complete", { field_name: fieldName, page_source: "start_page" });
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    markFormStart(name);
    markContactStart(name);
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus("idle");

    trackEvent("form_submit_attempt", { page_source: "start_page" });

    const attribution = attributionRef.current;

    try {
      const response = await fetch("/api/submit-form", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          smsConsent,
          age: "",
          goal: formData.goal,
          goalDetails: "",
          experience: "",
          currentRoutine: "",
          motivation: "",
          injuries: "",
          referral: "meta-ads",
          referralDetails: "Submitted from /start landing page",
          attribution,
          cameFrom: getCameFrom(),
          landingPage: "/start",
        }),
      });

      if (response.ok) {
        setEnhancedConversionUserData(formData.email, formData.phone);
        trackMetaLead(formData.email, formData.phone, formData.name);
        trackEvent("form_submit_success", {
          ...attribution,
          page_source: "start_page",
          landing_page: "/start",
          landing_theme: themeKey || "default",
        });
        setSubmitStatus("success");
        setFormData({ name: "", email: "", phone: "", goal: "" });
        setSmsConsent(false);
      } else {
        trackEvent("form_submit_error", { page_source: "start_page", error_type: `http_${response.status}` });
        setSubmitStatus("error");
      }
    } catch {
      trackEvent("form_submit_error", { page_source: "start_page", error_type: "network_error" });
      setSubmitStatus("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClasses =
    "w-full px-4 py-3 bg-white border border-gray-300 rounded-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#CB4538]/40 focus:border-[#CB4538]/60 transition-all";

  // Beside the form on desktop. On phones it sits below the form, so the form
  // comes right after the headline.
  const trustBlock = (
    <>
      {/* Trust pills */}
      <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-6 sm:mb-8 text-sm">
        <div className="flex items-center gap-2 bg-white border border-black/5 rounded-full px-4 py-2">
          <div className="flex gap-0.5">{[...Array(5)].map((_, i) => <span key={i}>{STAR}</span>)}</div>
          <span className="text-gray-700 font-medium">107 reviews</span>
        </div>
        <div className="bg-white border border-black/5 rounded-full px-4 py-2 text-gray-700 font-medium">
          13,000+ sessions
        </div>
        <div className="bg-white border border-black/5 rounded-full px-4 py-2 text-gray-700 font-medium">
          ACE-certified
        </div>
        <div className="bg-white border border-black/5 rounded-full px-4 py-2 text-gray-700 font-medium">
          Mobility-first
        </div>
      </div>

      {/* Founder line */}
      <div className="flex items-center gap-3 text-sm text-gray-600">
        <Image
          src="/images/jeffrey-sun-avatar.jpg"
          alt="Jeffrey Sun"
          width={40}
          height={40}
          className="w-10 h-10 rounded-full object-cover"
        />
        <span>
          Founded by <strong className="text-[#1a1a1a]">Jeffrey Sun</strong>, ACE-certified personal trainer
        </span>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F5F2ED]">
      <LaunchBanner />

      {/* Minimal header — logo + studio address + call/text */}
      <header className="bg-[#F5F2ED]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2 flex-shrink-0" aria-label="SunFM home">
            <Image
              src="/images/logo.png"
              alt="SunFM"
              width={240}
              height={90}
              className="h-20 w-auto"
              priority
            />
          </Link>
          <div className="text-right">
            <p className="text-xs text-gray-500 leading-tight mb-0.5">
              1401 Parkmoor Ave, San Jose
            </p>
            {/* Call and text are conversions for a local studio, so each link
                gets a full 44px tap height even though the text stays small. */}
            <div className="flex items-center justify-end text-sm leading-tight -my-3">
              <a
                href="tel:+14085391682"
                onClick={() => trackEvent("cta_click", { button_text: "Call", section: "start_header" })}
                className="inline-flex items-center min-h-11 px-1.5 font-medium text-[#1a1a1a] hover:text-[#CB4538] transition-colors"
              >
                (408) 539-1682
              </a>
              <span className="text-gray-300" aria-hidden="true">·</span>
              <a
                href="sms:+14085391682?body=Hi%20Jeff%2C%20I%27d%20like%20to%20learn%20more%20about%20training%20at%20Sun%20FM."
                onClick={() => trackEvent("cta_click", { button_text: "Text", section: "start_header" })}
                className="inline-flex items-center min-h-11 pl-1.5 font-medium text-gray-600 hover:text-[#CB4538] transition-colors"
              >
                Text
              </a>
            </div>
          </div>
        </div>
      </header>

      {/* Hero + Form side-by-side */}
      <section data-track="hero" className="relative">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-20">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-12 items-start">
            {/* Left: copy */}
            <div>
              <p className="text-xs sm:text-sm text-gray-600 tracking-[0.15em] uppercase mb-4 sm:mb-5 font-medium">
                {theme.eyebrow}
              </p>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl text-[#1a1a1a] font-bold leading-[1.05] mb-6">
                {theme.headline}
              </h1>
              <p className="text-lg text-gray-600 mb-6 sm:mb-8 leading-relaxed max-w-lg">
                {theme.subhead}
              </p>

              <div className="hidden lg:block">{trustBlock}</div>

              {/* Studio photos beside the form on desktop. On mobile the copy
                  column sits above the form, so the strip moves below it. */}
              <StudioStrip
                photos={START_STUDIO_PHOTOS}
                caption="Inside the studio at 1401 Parkmoor Ave, San Jose"
                className="hidden lg:block mt-10"
              />
            </div>

            {/* Right: form */}
            <div id="start-form" className="bg-white rounded-2xl shadow-xl border border-black/5 p-6 sm:p-8 lg:sticky lg:top-8 scroll-mt-24">
              {submitStatus === "success" ? (
                <div ref={successRef} className="py-8 text-center">
                  <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg className="w-7 h-7 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h2 className="text-2xl font-bold text-[#1a1a1a] mb-2">You&apos;re in.</h2>
                  {/* Matches the promise in step 1 of "How it works", and gives
                      someone ready right now a way to reach Jeff without waiting.
                      No Text button: the lead sequence texts them automatically,
                      and a canned text from the lead arrived ahead of it. */}
                  <p className="text-gray-600 mb-6">
                    Jeff will reach out, usually within a few hours, to schedule your free consultation.
                  </p>
                  <p className="text-sm text-gray-600 mb-3">Want to talk sooner?</p>
                  <div className="flex gap-3 justify-center">
                    <a
                      href="tel:+14085391682"
                      onClick={() => trackEvent("cta_click", { button_text: "Call", section: "start_success" })}
                      className="inline-flex items-center justify-center min-h-11 px-5 rounded-lg border border-black/10 font-semibold text-[#1a1a1a] hover:border-[#CB4538] hover:text-[#CB4538] transition-colors"
                    >
                      Call
                    </a>
                  </div>
                </div>
              ) : (
                <>
                  {twoStep && (
                    <p className="text-sm text-gray-500 mb-1">Step {onContactStep ? 2 : 1} of 2</p>
                  )}
                  {twoStep && onContactStep ? (
                    <>
                      <h2 ref={contactHeadingRef} tabIndex={-1} className="text-2xl font-bold text-[#1a1a1a] mb-1 focus:outline-none">
                        Where should Jeff reach you?
                      </h2>
                      <p className="text-sm text-gray-500 mb-4">
                        Your goal: <strong className="text-[#1a1a1a]">{formData.goal}</strong>{" "}
                        <button
                          type="button"
                          onClick={() => setOnContactStep(false)}
                          className="inline-flex items-center min-h-11 px-1.5 -mx-1.5 -my-3 text-[#CB4538] underline"
                        >
                          Change
                        </button>
                      </p>
                    </>
                  ) : (
                    <>
                      <h2 className="text-2xl font-bold text-[#1a1a1a] mb-1">
                        {twoStep ? "What do you want help with?" : "Request your free consultation"}
                      </h2>
                      <p className="text-sm text-gray-500 mb-6"><strong className="text-[#CB4538]">Your first session is free.</strong> You get a movement screen and a plan. Sign up by {getRollingPromoDeadline()} for a free home workout set.</p>
                    </>
                  )}

                  {twoStep && !onContactStep ? (
                    <div className="space-y-2.5">
                      {GOALS.map((goal) => (
                        <button
                          key={goal}
                          type="button"
                          onClick={() => pickGoal(goal)}
                          className={`w-full min-h-12 px-4 py-3 text-left font-medium text-[#1a1a1a] rounded-lg border transition-colors hover:border-[#CB4538] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#CB4538]/40 ${
                            formData.goal === goal ? "border-[#CB4538] bg-[#CB4538]/5" : "border-gray-300 bg-white"
                          }`}
                        >
                          {goal}
                        </button>
                      ))}
                    </div>
                  ) : !fieldsLive ? (
                    <FormPreview inputClasses={inputClasses} onActivate={activateFields} />
                  ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1.5">
                        Your name
                      </label>
                      <input
                        type="text"
                        id="name"
                        name="name"
                        required
                        autoComplete="name"
                        value={formData.name}
                        onChange={handleChange}
                        onFocus={() => handleFieldFocus("name")}
                        onBlur={(e) => handleFieldBlur("name", e.target.value)}
                        className={inputClasses}
                        placeholder="Jane Doe"
                      />
                    </div>

                    <div>
                      <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                        Email
                      </label>
                      <input
                        type="email"
                        id="email"
                        name="email"
                        required
                        autoComplete="email"
                        inputMode="email"
                        value={formData.email}
                        onChange={handleChange}
                        onFocus={() => handleFieldFocus("email")}
                        onBlur={(e) => handleFieldBlur("email", e.target.value)}
                        className={inputClasses}
                        placeholder="jane@example.com"
                      />
                    </div>

                    <div>
                      <label htmlFor="phone" className="block text-sm font-medium text-gray-700 mb-1.5">
                        Phone
                      </label>
                      <input
                        type="tel"
                        id="phone"
                        name="phone"
                        required
                        autoComplete="tel"
                        inputMode="tel"
                        value={formData.phone}
                        onChange={handleChange}
                        onFocus={() => handleFieldFocus("phone")}
                        onBlur={(e) => handleFieldBlur("phone", e.target.value)}
                        className={inputClasses}
                        placeholder="(408) 555-0123"
                      />
                    </div>

                    {!twoStep && (
                    <div>
                      <label htmlFor="goal" className="block text-sm font-medium text-gray-700 mb-1.5">
                        What&apos;s your main goal?
                      </label>
                      <select
                        id="goal"
                        name="goal"
                        required
                        value={formData.goal}
                        onChange={handleChange}
                        onFocus={() => handleFieldFocus("goal")}
                        // The native arrow sits flush against the border, so
                        // swap it for one with the same inset as the text.
                        className={`${inputClasses} appearance-none`}
                        style={{
                          backgroundImage:
                            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 20' fill='none' stroke='%236b7280' stroke-width='1.5'%3E%3Cpath d='M6 8l4 4 4-4'/%3E%3C/svg%3E\")",
                          backgroundRepeat: "no-repeat",
                          backgroundPosition: "right 0.875rem center",
                          backgroundSize: "1.25rem",
                          paddingRight: "2.75rem",
                        }}
                      >
                        <option value="">Pick one</option>
                        {GOALS.map((goal) => (
                          <option key={goal} value={goal}>{goal}</option>
                        ))}
                      </select>
                    </div>
                    )}

                    <div>
                      {/* A2P 10DLC: optional and unchecked — texting consent
                          can't be a condition of submitting. The disclosure sits
                          with this checkbox rather than in the line under the
                          button, so SMS consent is separable from agreeing to be
                          contacted by email. */}
                      <div className="flex items-start gap-3">
                        <input
                          type="checkbox"
                          id="smsConsent"
                          name="smsConsent"
                          checked={smsConsent}
                          onChange={(e) => {
                            setSmsConsent(e.target.checked);
                            trackEvent("sms_consent_toggle", {
                              consented: e.target.checked ? "yes" : "no",
                              page_source: "start_page",
                            });
                          }}
                          className="mt-0.5 h-5 w-5 shrink-0 accent-[#CB4538] cursor-pointer"
                        />
                        <label
                          htmlFor="smsConsent"
                          className="text-sm text-gray-700 cursor-pointer -my-2 py-2"
                        >
                          {SMS_CONSENT_LABEL}
                        </label>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed mt-2 pl-8">
                        {SMS_CONSENT_TEXT}
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full bg-[#CB4538] hover:bg-[#a83829] disabled:bg-gray-400 disabled:cursor-not-allowed text-white font-semibold py-3.5 rounded-lg transition-colors text-base"
                    >
                      {isSubmitting ? "Sending..." : "Request my free consultation"}
                    </button>

                    {submitStatus === "error" && (
                      <p className="text-sm text-red-600 text-center">
                        Something went wrong. Try again, or text us at (408) 539-1682.
                      </p>
                    )}

                    <p className="text-xs text-gray-500 leading-relaxed">
                      By submitting, you agree to be contacted about your
                      consultation by email.{" "}
                      <Link href="/terms" className="underline hover:text-[#CB4538]">
                        Terms of Service
                      </Link>{" "}
                      |{" "}
                      <Link href="/privacy" className="underline hover:text-[#CB4538]">
                        Privacy Policy
                      </Link>
                      .
                    </p>

                  </form>
                  )}
                </>
              )}
            </div>

            <div className="lg:hidden">{trustBlock}</div>

            <StudioStrip
              photos={START_STUDIO_PHOTOS}
              caption="Inside the studio at 1401 Parkmoor Ave, San Jose"
              className="lg:hidden"
            />
          </div>
        </div>
      </section>

      {/* Text testimonials — carousel */}
      <section data-track="text_testimonials" className="bg-white py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-6">
            <p className="text-xs text-gray-600 tracking-[0.15em] uppercase font-medium">What my clients say</p>
          </div>
          <Carousel ariaLabel="written testimonial">
            {TEXT_TESTIMONIALS.map((t) => (
              <div
                key={t.name}
                className="flex-none w-[85%] sm:w-[420px] snap-start bg-[#F5F2ED] rounded-2xl p-6 sm:p-8"
              >
                <div className="flex gap-0.5 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <span key={i}>{STAR}</span>
                  ))}
                </div>
                <p className="text-gray-800 leading-relaxed mb-5">&ldquo;{t.quote}&rdquo;</p>
                <p className="text-sm font-semibold text-[#1a1a1a]">{t.name}</p>
                <p className="text-xs text-gray-600">{t.result}</p>
              </div>
            ))}
          </Carousel>
        </div>
      </section>

      {/* How it works */}
      <section data-track="how_it_works" className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <p className="text-xs text-gray-600 tracking-[0.15em] uppercase font-medium mb-3">How it works</p>
            <h2 className="text-3xl sm:text-4xl text-[#1a1a1a] font-bold">Three steps to your first session</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                num: "1",
                title: "Tell me what you&apos;re working with",
                desc: "30-second form. I&apos;ll personally respond, usually within a few hours, to set up a time that fits your schedule.",
              },
              {
                num: "2",
                title: "Movement screen + workout",
                desc: "Your first session is free. I&apos;ll run a real movement assessment, walk you through a short workout, and map out what your body actually needs.",
              },
              {
                num: "3",
                title: "You leave with a plan",
                desc: "Either way, you walk out with a real read on where your body is and what to work on next. If we&apos;re a fit, I&apos;ll lay out training from there.",
              },
            ].map((step) => (
              <div key={step.num} className="text-center">
                <div className="w-12 h-12 bg-[#CB4538] text-white rounded-full flex items-center justify-center text-xl font-bold mx-auto mb-4">
                  {step.num}
                </div>
                <h3 className="font-bold text-[#1a1a1a] mb-2" dangerouslySetInnerHTML={{ __html: step.title }} />
                <p className="text-sm text-gray-600 leading-relaxed" dangerouslySetInnerHTML={{ __html: step.desc }} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Video testimonials — carousel (lazy-loaded) */}
      <section data-track="video_testimonials" ref={videoSectionRef} className="bg-[#F5F2ED] py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-6">
            <p className="text-xs text-gray-600 tracking-[0.15em] uppercase font-medium">Hear from my clients</p>
          </div>
          <Carousel ariaLabel="video testimonial">
            {VIDEO_TESTIMONIALS.map((t) => (
              <div key={t.name} className="flex-none w-[70%] sm:w-[280px] snap-start">
                <div className="aspect-[9/16] rounded-2xl overflow-hidden bg-black shadow-xl mb-3">
                  {showVideoTestimonials ? (
                    <video
                      controls
                      playsInline
                      preload="metadata"
                      poster={`${R2_BASE}/${t.poster}`}
                      className="w-full h-full object-cover"
                    >
                      <source src={`${R2_BASE}/${t.video}`} type="video/mp4" />
                    </video>
                  ) : (
                    <img
                      src={`${R2_BASE}/${t.poster}`}
                      alt={`${t.name} testimonial preview`}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  )}
                </div>
                <p className="text-sm font-semibold text-[#1a1a1a]">{t.name}</p>
                <p className="text-xs text-gray-600">{t.result}</p>
              </div>
            ))}
          </Carousel>
        </div>
      </section>

      {/* FAQ */}
      <section data-track="faq" className="py-16">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-10">
            <p className="text-xs text-gray-600 tracking-[0.15em] uppercase font-medium mb-3">Common questions</p>
            <h2 className="text-3xl sm:text-4xl text-[#1a1a1a] font-bold">The basics</h2>
          </div>
          <div className="space-y-3">
            {FAQ_ITEMS.map((item, i) => (
              <div key={i} className="bg-white rounded-xl border border-black/5 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    const next = openFaq === i ? null : i;
                    setOpenFaq(next);
                    if (next !== null) {
                      trackEvent("faq_open", { question: item.q, page_source: "start_page" });
                      if (
                        item.q === PRICE_FAQ_QUESTION &&
                        priceFaqVariant &&
                        !priceFaqExposed.current &&
                        posthog.__loaded
                      ) {
                        priceFaqExposed.current = true;
                        posthog.register({ "$feature/start-price-faq": priceFaqVariant });
                        posthog.capture("$feature_flag_called", {
                          $feature_flag: "start-price-faq",
                          $feature_flag_response: priceFaqVariant,
                        });
                      }
                    }
                  }}
                  className="w-full px-5 py-4 text-left flex items-center justify-between transition-colors"
                >
                  <span className="font-semibold text-[#1a1a1a]">{item.q}</span>
                  <svg
                    className={`w-5 h-5 text-gray-400 transition-transform ${openFaq === i ? "rotate-180" : ""}`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {openFaq === i && (
                  <div className="px-5 pb-5 text-gray-600 leading-relaxed">
                    {item.q === PRICE_FAQ_QUESTION && priceFaqVariant === "price"
                      ? PRICE_FAQ_ANSWER_WITH_RANGE
                      : item.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section data-track="closing_cta" className="bg-[#1a1a1a] py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl sm:text-4xl text-white font-bold mb-4">
            Ready to train without breaking down?
          </h2>
          <p className="text-lg text-white/70 mb-8 max-w-xl mx-auto">
            The first conversation is always free. We&apos;ll figure out what your body needs and what training would look like around your week.
          </p>
          <button
            type="button"
            onClick={() => {
              trackEvent("cta_click", { button_text: "Scroll to form", section: "start_closing" });
              if (!goToForm()) window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="bg-[#CB4538] hover:bg-[#a83829] text-white font-semibold px-8 py-4 rounded-lg transition-colors text-base"
          >
            Request my free consultation
          </button>
        </div>
      </section>

      {/* Minimal footer */}
      <footer className="bg-[#0f0f0f] text-white/60 py-8 text-sm pb-24 lg:pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row gap-4 sm:gap-6 items-center justify-between">
          <p>&copy; {new Date().getFullYear()} Sun Functional Movement. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="tel:+14085391682" className="hover:text-white transition-colors">
              (408) 539-1682
            </a>
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms
            </Link>
            <Link href="/" className="hover:text-white transition-colors">
              Full site
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile sticky CTA — hidden on desktop, when form is visible, or after submit */}
      {submitStatus !== "success" && !isFormVisible && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-black/10 px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)]">
          <button
            type="button"
            onClick={() => {
              trackEvent("cta_click", { button_text: "Sticky Book CTA", section: "start_sticky_mobile" });
              goToForm();
            }}
            className="w-full bg-[#CB4538] hover:bg-[#a83829] text-white font-semibold py-3 rounded-lg transition-colors text-base"
          >
            Request my free consultation
          </button>
        </div>
      )}
    </div>
  );
}
