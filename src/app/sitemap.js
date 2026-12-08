
const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000");

export default function sitemap() {
    return [
        {
            url: baseUrl,
            changeFrequency: "monthly",
            priority: 1,
        },
    ];
}
