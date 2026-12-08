import { NextResponse, connection } from "next/server";
import { Resend } from "resend";
import {
  BOOKINGS_COLLECTION,
  getAuthenticatedAdminPB,
  getPocketBaseError,
  getServicePocketBase,
} from "@/lib/pocketbase";

const resend = process.env.RESEND_API_KEY
  ? new Resend(process.env.RESEND_API_KEY)
  : null;

export async function GET(request) {
  await connection();

  const pb = await getAuthenticatedAdminPB(request);
  if (!pb) {
    return NextResponse.json(
      { success: false, message: "Admin authentication required." },
      { status: 401 }
    );
  }

  try {
    const bookings = await pb.collection(BOOKINGS_COLLECTION).getFullList({
      sort: "-created",
    });

    return NextResponse.json({ success: true, bookings });
  } catch (error) {
    console.error("Fetch bookings error:", error);
    const { status, message } = getPocketBaseError(
      error,
      "Unable to load bookings from PocketBase."
    );

    return NextResponse.json({ success: false, message }, { status });
  }
}

export async function POST(request) {
  try {
    const { fullName, email, dateTime, agenda } = await request.json();

    if (
      !fullName?.trim() ||
      !email?.trim() ||
      !dateTime ||
      !agenda?.trim()
    ) {
      return NextResponse.json(
        { success: false, message: "Please complete all required fields." },
        { status: 400 }
      );
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const trimmedEmail = email.trim();

    if (!emailPattern.test(trimmedEmail)) {
      return NextResponse.json(
        { success: false, message: "Please enter a valid email address." },
        { status: 400 }
      );
    }

    const requestedDate = new Date(dateTime);

    if (
      Number.isNaN(requestedDate.getTime()) ||
      requestedDate.getTime() <= Date.now()
    ) {
      return NextResponse.json(
        { success: false, message: "Please select a future date and time." },
        { status: 400 }
      );
    }

    const pb = await getServicePocketBase();
    const bookingRecord = await pb.collection(BOOKINGS_COLLECTION).create({
      fullName: fullName.trim(),
      email: trimmedEmail,
      dateTime: requestedDate.toISOString(),
      agenda: agenda.trim(),
      status: "pending",
    });

    const from = process.env.FROM_EMAIL;
    const adminEmail = process.env.ADMIN_EMAIL;
    let emailSent = false;

    if (resend && from && adminEmail) {
      const formattedDate = requestedDate.toLocaleString("en-IN", {
        dateStyle: "full",
        timeStyle: "short",
        timeZone: "Asia/Kolkata",
      });

      const adminResult = await resend.emails.send({
        from,
        to: adminEmail,
        replyTo: trimmedEmail,
        subject: `New Meeting Request from ${fullName.trim()}`,
        text: `
New meeting request

Name: ${fullName.trim()}
Email: ${trimmedEmail}
Requested date and time: ${formattedDate}

Reason / Agenda:
${agenda.trim()}
      `,
      });

      if (adminResult.error) {
        console.error("Admin email error:", adminResult.error.message);
      }

      const visitorResult = await resend.emails.send({
        from,
        to: trimmedEmail,
        subject: "Thank you for your meeting request",
        text: `
Hello ${fullName.trim()},

Thank you for requesting a meeting.

Your requested date and time:
${formattedDate}

We have received your agenda and will contact you soon.
The meeting invitation or meeting link will be shared shortly.

Best regards,
Fathima Rehman
      `,
      });

      if (visitorResult.error) {
        console.error("Visitor email error:", visitorResult.error.message);
      }

      emailSent = !adminResult.error && !visitorResult.error;
    }

    return NextResponse.json(
      {
        success: true,
        booking: bookingRecord,
        emailSent,
        message: emailSent
          ? "Your meeting request has been submitted successfully! Please check your email."
          : "Your meeting request has been saved successfully!",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Booking error:", error);
    const { status, message } = getPocketBaseError(
      error,
      "Unable to submit your request. Please try again."
    );

    return NextResponse.json({ success: false, message }, { status });
  }
}
