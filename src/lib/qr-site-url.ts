export function getQrSiteUrlIssue() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configuredUrl) {
    return "Set NEXT_PUBLIC_SITE_URL to your permanent public website address before generating a QR code.";
  }

  let url: URL;
  try {
    url = new URL(configuredUrl);
  } catch {
    return "NEXT_PUBLIC_SITE_URL must be an absolute http or https website address.";
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    return "NEXT_PUBLIC_SITE_URL must use http or https.";
  }

  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  const isLoopback =
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".test") ||
    hostname === "0.0.0.0" ||
    hostname === "::1" ||
    hostname === "[::1]" ||
    /^127\./.test(hostname);

  if (isLoopback) {
    return "QR generation is disabled for localhost addresses. Set NEXT_PUBLIC_SITE_URL to your permanent public website address.";
  }

  const previewHostSuffixes = [
    ".vercel.app",
    ".netlify.app",
    ".pages.dev",
    ".ngrok-free.app",
    ".trycloudflare.com",
  ];
  const isPreview =
    process.env.VERCEL_ENV === "preview" ||
    /(^|[.-])preview(?:[-\d]+)?([.-]|$)/i.test(hostname) ||
    previewHostSuffixes.some((suffix) => hostname.endsWith(suffix));

  if (isPreview) {
    return "QR generation is disabled for preview addresses. Set NEXT_PUBLIC_SITE_URL to your permanent public website address.";
  }

  return null;
}
