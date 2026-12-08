
import "./globals.css";

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata = {
  metadataBase: new URL(siteUrl),

  title: "Fathima Rehman A | WordPress & MERN Stack Developer",

  description:
    "Portfolio of Fathima Rehman A, a WordPress and MERN Stack Developer based in Calicut, Kerala, India. Explore skills, experience and projects.",

  applicationName: "Fathima Rehman Portfolio",

  manifest: "/site.webmanifest",

  authors: [{ name: "Fathima Rehman A" }],
  creator: "Fathima Rehman A",

  alternates: {
    canonical: "/",
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
    },
  },

  openGraph: {
    title: "Fathima Rehman A | Developer Portfolio",
    description:
      "Explore the portfolio, technical skills, experience and projects of Fathima Rehman A.",
    url: siteUrl,
    siteName: "Fathima Rehman Portfolio",
    locale: "en_IN",
    type: "website",
  },

  twitter: {
    card: "summary",
    title: "Fathima Rehman A | Developer Portfolio",
    description:
      "WordPress Developer and MERN Stack Developer based in Calicut, Kerala, India.",
  },
};

// Schema markup using JSON-LD
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": `${siteUrl}/#person`,
      name: "Fathima Rehman A",
      url: siteUrl,
      jobTitle: "WordPress Developer & MERN Stack Developer",
      email: "fathimarehmana@gmail.com",
      address: {
        "@type": "PostalAddress",
        addressLocality: "Calicut",
        addressRegion: "Kerala",
        addressCountry: "IN",
      },
      sameAs: [
        "https://github.com/FathimaRehman",
        "https://www.linkedin.com/in/fathima-rehman-contactme/",
      ],
      knowsAbout: [
        "WordPress",
        "Shopify",
        "React",
        "Angular",
        "JavaScript",
        "Node.js",
        "Express.js",
        "MongoDB",
        "MySQL",
        "REST APIs",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${siteUrl}/#website`,
      url: siteUrl,
      name: "Fathima Rehman Portfolio",
      publisher: {
        "@id": `${siteUrl}/#person`,
      },
    },
    {
      "@type": "WebPage",
      "@id": `${siteUrl}/#webpage`,
      url: siteUrl,
      name: "Fathima Rehman A | Developer Portfolio",
      isPartOf: {
        "@id": `${siteUrl}/#website`,
      },
      about: {
        "@id": `${siteUrl}/#person`,
      },
    },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
          }}
        />
      </body>
    </html>
  );
}
