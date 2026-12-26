"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { trackMetaApplication } from "@/lib/meta-pixel";

const field =
  "min-h-[50px] w-full rounded-[10px] border border-[#aaa595] bg-white px-3.5 py-2.5 text-base text-[#1a1a1a]";
// The browser's own arrow ignores padding and sits against the edge, so draw one.
const select = `${field} cursor-pointer appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20viewBox='0%200%2020%2020'%20fill='none'%20stroke='%231a1a1a'%20stroke-width='1.8'%20stroke-linecap='round'%20stroke-linejoin='round'%3E%3Cpath%20d='m5%208%205%205%205-5'/%3E%3C/svg%3E")] bg-[length:20px_20px] bg-[position:right_16px_center] bg-no-repeat pr-12`;
const label = "mb-1.5 block font-semibold";
const hint = "block text-sm font-normal text-[#55524a]";
const option =
  "flex min-h-[46px] cursor-pointer items-center gap-2 rounded-full border border-[#aaa595] px-4 py-2 font-medium has-checked:border-[#1a1a1a] has-checked:bg-[#FFD140]";
const optionInput = "h-[17px] w-[17px] accent-[#1a1a1a]";

// Vercel rejects requests over 4.5 MB. Keep in step with the API route.
const MAX_RESUME_BYTES = 4 * 1024 * 1024;

const schedules = ["Full time", "Part time", "Either"];
const times = ["Mornings", "Midday", "Evenings", "Weekends"];
const cprAnswers = ["Yes", "Not right now"];
const experienceLevels = ["Less than 1 year", "1 to 2 years", "3 to 5 years", "More than 5 years"];
const sources = [
  "A SunFM coach or client",
  "College or professor",
  "Physical therapy clinic",
  "LinkedIn",
  "Indeed",
  "Google",
  "Instagram",
  "Somewhere else",
];

// Shared by the real form and its stand-in so the two never drift apart.
const copy = {
  cert: "Your certification",
  certHint: "For example, NASM, ACE, ACSM, NSCA or ISSA",
  degree: "Your bachelor’s degree",
  degreeHint: "Major and school",
  cpr: "Is your CPR/AED certification current?",
  experience: "Experience",
  experienceHint: "In a gym, studio or sports performance setting",
  schedule: "What are you looking for?",
  times: "When can you work?",
  video: "Link to your 60-second video",
  videoHint: "YouTube, Google Drive or Instagram all work. Make sure anyone with the link can watch.",
  resume: "Resume",
  resumeHint: "Optional. PDF or Word, up to 4 MB.",
  heard: "Where did you hear about us?",
};

// Instagram and Facebook's in-app browser jumps ad visitors down to the first
// form field on the page. When deferFields is set, the form first renders plain
// boxes with the same labels and sizes but no form controls for autofill to
// find, and the first press swaps the real fields in. Same fix as FormPreview
// in start/StartLanding.tsx, which explains the timing.
export default function CoachApplicationForm({ deferFields = false }: { deferFields?: boolean }) {
  const [live, setLive] = useState(!deferFields);
  const pendingFocus = useRef<string | null>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [serverMessage, setServerMessage] = useState("");
  const sentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (status === "sent") sentRef.current?.focus();
  }, [status]);

  const activate = (fieldId?: string) => {
    if (fieldId) pendingFocus.current = fieldId;
    setLive(true);
  };

  // Focus the real field that replaced the pressed box, during the press (iOS
  // needs that to open the keyboard) and again once the press ends.
  useLayoutEffect(() => {
    if (!live || !pendingFocus.current) return;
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
  }, [live]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (status === "sending") return;
    const data = new FormData(e.currentTarget);
    setStatus("sending");
    setServerMessage("");
    try {
      const response = await fetch("/api/coach-application", { method: "POST", body: data });
      if (response.status === 400) {
        const { error } = await response.json();
        setServerMessage(error);
      }
      if (!response.ok) throw new Error(`Status ${response.status}`);
      setStatus("sent");
      // Named apart from the client form's events so ad conversions never count it.
      trackEvent("coach_application_submit", { heard_from: String(data.get("heard")) });
      trackMetaApplication();
    } catch {
      setStatus("error");
    }
  };

  if (status === "sent") {
    return (
      <div ref={sentRef} tabIndex={-1} className="self-start rounded-2xl bg-[#FFD140] p-8 outline-none">
        <h3 className="text-xl font-bold">Thanks, we got your application.</h3>
        <p className="mt-2">Jeff will watch your video and get back to you.</p>
      </div>
    );
  }

  if (!live) {
    const box = (id: string, title: string, note = "", text = "", wide = true) => (
      <div className={wide ? "sm:col-span-2" : undefined}>
        <div className={label}>
          {title} {note && <span className={hint}>{note}</span>}
        </div>
        <div
          role="textbox"
          aria-label={title}
          tabIndex={0}
          data-field={id}
          onFocus={() => activate(id)}
          className={`${text === "Choose one" ? select : field} flex cursor-text items-center`}
        >
          {text}
        </div>
      </div>
    );
    const choices = (title: string, items: string[], round = true) => (
      <div className="sm:col-span-2">
        <div className={label}>{title}</div>
        <div className="flex flex-wrap gap-2.5">
          {items.map((x) => (
            <div key={x} role="button" tabIndex={0} onFocus={() => activate()} className={option}>
              <span className={`h-[17px] w-[17px] border border-[#767676] bg-white ${round ? "rounded-full" : "rounded-[3px]"}`} />
              {x}
            </div>
          ))}
        </div>
      </div>
    );
    return (
      <div
        className="relative grid gap-5 sm:grid-cols-2"
        onPointerDown={(e) =>
          activate((e.target as HTMLElement).closest("[data-field]")?.getAttribute("data-field") ?? undefined)
        }
      >
        {box("coach-name", "Name", "", "", false)}
        {box("coach-phone", "Phone", "", "", false)}
        {box("coach-email", "Email")}
        {box("coach-cert", copy.cert, copy.certHint)}
        {box("coach-degree", copy.degree, copy.degreeHint)}
        {choices(copy.cpr, cprAnswers)}
        {box("coach-experience", copy.experience, copy.experienceHint, "Choose one")}
        {choices(copy.schedule, schedules)}
        {choices(copy.times, times, false)}
        {box("coach-video", copy.video, copy.videoHint)}
        {box("coach-resume", copy.resume, copy.resumeHint, "Choose File")}
        {box("coach-heard", copy.heard, "", "Choose one")}
        <div className="sm:col-span-2">
          <button type="button" onClick={() => activate("coach-name")} className="btn-primary w-full cursor-pointer sm:w-auto">
            Send application
          </button>
          <p className="mt-4 empty:hidden" />
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="relative grid gap-5 sm:grid-cols-2">
      <div className="absolute -left-[9999px]" aria-hidden="true">
        <label>
          Leave this empty
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      <div>
        <label htmlFor="coach-name" className={label}>Name</label>
        <input id="coach-name" name="name" autoComplete="name" maxLength={200} required className={field} />
      </div>
      <div>
        <label htmlFor="coach-phone" className={label}>Phone</label>
        <input id="coach-phone" name="phone" type="tel" autoComplete="tel" maxLength={40} required className={field} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="coach-email" className={label}>Email</label>
        <input id="coach-email" name="email" type="email" autoComplete="email" maxLength={200} required className={field} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="coach-cert" className={label}>
          {copy.cert} <span className={hint}>{copy.certHint}</span>
        </label>
        <input id="coach-cert" name="certification" maxLength={300} required className={field} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="coach-degree" className={label}>
          {copy.degree} <span className={hint}>{copy.degreeHint}</span>
        </label>
        <input id="coach-degree" name="degree" maxLength={300} required className={field} />
      </div>
      <fieldset className="sm:col-span-2">
        <legend className={label}>{copy.cpr}</legend>
        <div className="flex flex-wrap gap-2.5">
          {cprAnswers.map((c) => (
            <label key={c} className={option}>
              <input type="radio" name="cpr" value={c} required className={optionInput} />
              {c}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:col-span-2">
        <label htmlFor="coach-experience" className={label}>
          {copy.experience} <span className={hint}>{copy.experienceHint}</span>
        </label>
        <select id="coach-experience" name="experience" required defaultValue="" className={select}>
          <option value="" disabled>Choose one</option>
          {experienceLevels.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <fieldset className="sm:col-span-2">
        <legend className={label}>{copy.schedule}</legend>
        <div className="flex flex-wrap gap-2.5">
          {schedules.map((s) => (
            <label key={s} className={option}>
              <input type="radio" name="schedule" value={s} required className={optionInput} />
              {s}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="sm:col-span-2">
        <legend className={label}>{copy.times}</legend>
        <div className="flex flex-wrap gap-2.5">
          {times.map((t) => (
            <label key={t} className={option}>
              <input type="checkbox" name="times" value={t} className={optionInput} />
              {t}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="sm:col-span-2">
        <label htmlFor="coach-video" className={label}>
          {copy.video}{" "}
          <span className={hint}>{copy.videoHint}</span>
        </label>
        <input id="coach-video" name="video" inputMode="url" autoCapitalize="none" maxLength={500} required className={field} />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="coach-resume" className={label}>
          {copy.resume} <span className={hint}>{copy.resumeHint}</span>
        </label>
        <input
          id="coach-resume"
          name="resume"
          type="file"
          accept=".pdf,.doc,.docx"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.setCustomValidity(
              file && file.size > MAX_RESUME_BYTES ? "This file is over 4 MB. Please choose a smaller one." : ""
            );
            e.target.reportValidity();
          }}
          className={`${field} cursor-pointer py-2! pl-2! file:mr-3 file:min-h-8 file:cursor-pointer file:rounded-md file:border-0 file:bg-[#EEEADA] file:px-4 file:py-1.5 file:font-semibold file:text-[#1a1a1a]`}
        />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="coach-heard" className={label}>{copy.heard}</label>
        <select id="coach-heard" name="heard" required defaultValue="" className={select}>
          <option value="" disabled>Choose one</option>
          {sources.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="sm:col-span-2">
        <button type="submit" disabled={status === "sending"} className="btn-primary w-full cursor-pointer disabled:opacity-60 sm:w-auto">
          {status === "sending" ? "Sending…" : "Send application"}
        </button>
        <p role="alert" className="mt-4 font-medium text-[#CB4538] empty:hidden">
          {status === "error" &&
            (serverMessage ||
              "That didn’t send. Please try again, or email your application to jeff@sunfm.fitness.")}
        </p>
      </div>
    </form>
  );
}
