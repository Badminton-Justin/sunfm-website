import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

// Applications from the hiring form on /team. They go out by email only: Close
// and the consultation sheet hold client leads, and applicants aren't leads.

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

const MAX_LENGTH = 500;

function clean(value: unknown): string {
  return typeof value === "string"
    ? value.replace(/\s+/g, " ").trim().slice(0, MAX_LENGTH)
    : "";
}

function cleanList(value: unknown): string {
  return Array.isArray(value) ? value.slice(0, 10).map(clean).filter(Boolean).join(", ") : "";
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
    if (!body || typeof body !== "object") throw new Error("not an object");
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Hidden field people never see. Answer bots as if it worked.
  if (clean(body.website)) {
    return NextResponse.json({ message: "Application received" });
  }

  const name = clean(body.name);
  const email = clean(body.email);
  const phone = clean(body.phone);
  const certification = clean(body.certification);
  const cpr = clean(body.cpr);
  const degree = clean(body.degree);
  const experience = clean(body.experience);
  const schedule = clean(body.schedule);
  const video = clean(body.video);
  const heard = clean(body.heard);

  const required = [name, email, phone, certification, cpr, degree, experience, schedule, video, heard];
  if (required.some((value) => !value)) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }
  if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) {
    return NextResponse.json({ error: "Invalid email" }, { status: 400 });
  }

  const recipients = process.env.NOTIFICATION_EMAILS;
  try {
    if (!recipients) throw new Error("NOTIFICATION_EMAILS is not set");
    await transporter.sendMail({
      from: `"SunFM Notifications" <${process.env.GMAIL_USER}>`,
      to: recipients,
      replyTo: email,
      subject: `Coach application: ${name}`,
      text: `
New coach application from ${name}

Name: ${name}
Email: ${email}
Phone: ${phone}

Certification: ${certification}
CPR/AED current: ${cpr}
Bachelor's degree: ${degree}
Experience: ${experience}
Looking for: ${schedule}
Available: ${cleanList(body.times) || "Not provided"}

Coaching video: ${video}
Resume or LinkedIn: ${clean(body.resume) || "Not provided"}

How they heard about us: ${heard}

Reply to this email to write back to them.
      `.trim(),
    });
  } catch (error) {
    // Email is the only copy, so tell the applicant instead of losing it.
    console.error("COACH APPLICATION EMAIL FAILED:", error);
    return NextResponse.json({ error: "Failed to send application" }, { status: 500 });
  }

  return NextResponse.json({ message: "Application received" });
}
