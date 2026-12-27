import { NextResponse } from "next/server";
import nodemailer from "nodemailer";

// Applications from the hiring form on /apply. They go out by email only: Close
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

// The resume is emailed on to the team, so check the contents match the type and
// not just the name. Returns null when it isn't a PDF or Word file.
const RESUME_TYPES = [
  { ext: "pdf", contentType: "application/pdf", magic: "25504446" },
  { ext: "doc", contentType: "application/msword", magic: "d0cf11e0" },
  {
    ext: "docx",
    contentType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    magic: "504b0304",
  },
];
const MAX_RESUME_BYTES = 4 * 1024 * 1024;

async function readResume(file: File, applicant: string) {
  if (file.size > MAX_RESUME_BYTES) return null;
  const ext = file.name.split(".").pop()?.toLowerCase();
  const type = RESUME_TYPES.find((t) => t.ext === ext);
  if (!type) return null;
  const content = Buffer.from(await file.arrayBuffer());
  if (!content.subarray(0, 4).toString("hex").startsWith(type.magic)) return null;
  const safeName = applicant.replace(/[^\p{L}\p{N} .'-]/gu, "").slice(0, 80);
  return { filename: `Resume - ${safeName}.${ext}`, content, contentType: type.contentType };
}

export async function POST(request: Request) {
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const body = Object.fromEntries(form);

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

  // Browsers send an empty file when none was chosen.
  const upload = form.get("resume");
  const hasResume = upload instanceof File && upload.size > 0;
  const resume = hasResume ? await readResume(upload, name) : null;
  if (hasResume && !resume) {
    return NextResponse.json(
      { error: "Please upload your resume as a PDF or Word file under 4 MB." },
      { status: 400 }
    );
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
Available: ${form.getAll("times").slice(0, 10).map(clean).filter(Boolean).join(", ") || "Not provided"}

Coaching video: ${video}
Resume: ${resume ? "attached" : "Not provided"}

How they heard about us: ${heard}

Reply to this email to write back to them.
      `.trim(),
      attachments: resume ? [resume] : [],
    });
  } catch (error) {
    // Email is the only copy, so tell the applicant instead of losing it.
    console.error("COACH APPLICATION EMAIL FAILED:", error);
    return NextResponse.json({ error: "Failed to send application" }, { status: 500 });
  }

  return NextResponse.json({ message: "Application received" });
}
