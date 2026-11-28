const SITE_ORIGIN = (process.env.SITE_ORIGIN || "https://myunihelp.com.ng").replace(/\/$/, "");
const BACKEND_ORIGIN = (process.env.UNIHELP_API_URL || process.env.VITE_API_URL || "https://unihelp-backend-vdps.onrender.com").replace(/\/$/, "");
const FALLBACK_IMAGE = `${SITE_ORIGIN}/pwa-512.png`;
const MAX_ID_LENGTH = 256;

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]));
const shorten = (value, maxLength = 200) => {
  const text = String(value || "").replace(/\s+/g, " ").trim();
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
};
const isSafeId = (id) => typeof id === "string" && id.length > 0 && id.length <= MAX_ID_LENGTH && !/[\\/\u0000-\u001f]/.test(id);
const toPublicImage = (value) => {
  if (typeof value !== "string" || !value.trim()) return FALLBACK_IMAGE;
  try {
    const parsed = new URL(value, SITE_ORIGIN);
    return parsed.protocol === "https:" ? parsed.toString() : FALLBACK_IMAGE;
  } catch { return FALLBACK_IMAGE; }
};
const firstImage = (...sources) => {
  for (const source of sources) {
    for (const item of (Array.isArray(source) ? source : [source])) {
      const value = typeof item === "string" ? item : item?.url || item?.secure_url || item?.imageUrl || item?.thumbnail;
      if (value) return value;
    }
  }
  return "";
};
const fetchPublicItem = async (path) => {
  const response = await fetch(`${BACKEND_ORIGIN}${path}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000) });
  if (!response.ok) return null;
  const payload = await response.json();
  return payload?.item || payload?.data || payload || null;
};

export const getPreview = async (kind, id) => {
  if (!isSafeId(id)) return null;
  const encodedId = encodeURIComponent(id);
  if (kind === "feed") {
    const item = await fetchPublicItem(`/api/feed/posts/${encodedId}/public`);
    if (!item || item.audience !== "everyone") return null;
    return { type: "article", title: `${item.authorName || "UniHelp student"} on UniHelp`, description: shorten(item.content || "View this student post on UniHelp."), url: `${SITE_ORIGIN}/feed?post=${encodedId}`, image: item.imageUrl, imageAlt: "Image shared with this UniHelp post" };
  }
  if (kind === "marketplace") {
    const item = await fetchPublicItem(`/api/marketplace/${encodedId}`);
    if (!item || ["pending", "rejected", "deleted", "hidden", "sold", "removed"].includes(String(item.status || "").toLowerCase())) return null;
    return { type: "product", title: `${item.title || "Marketplace listing"} | UniHelp`, description: shorten([item.category, item.location, item.description].filter(Boolean).join(" · ") || "View this student marketplace listing on UniHelp."), url: `${SITE_ORIGIN}/marketplace/${encodedId}`, image: firstImage(item.images, item.imageUrl), imageAlt: item.title || "UniHelp marketplace listing" };
  }
  if (kind === "hostel") {
    const item = await fetchPublicItem(`/api/hostels/${encodedId}`);
    if (!item || ["pending", "rejected", "deleted", "hidden", "removed"].includes(String(item.status || "").toLowerCase())) return null;
    return { type: "website", title: `${item.title || "Student hostel"} | UniHelp`, description: shorten([item.location, item.description].filter(Boolean).join(" · ") || "View this student hostel listing on UniHelp."), url: `${SITE_ORIGIN}/hostels/${encodedId}`, image: firstImage(item.images, item.imageUrl), imageAlt: item.title || "UniHelp student hostel" };
  }
  if (kind === "past-question") {
    const item = await fetchPublicItem(`/api/past-questions/${encodedId}/public`);
    if (!item || item.status !== "published") return null;
    return { type: "article", title: `${item.title || item.courseCode || "Past question"} | UniHelp`, description: shorten([item.courseCode, item.school, item.year || item.session, item.description].filter(Boolean).join(" · ") || "View this past-question resource on UniHelp."), url: `${SITE_ORIGIN}/past-questions/${encodedId}`, image: firstImage(item.coverImage, item.thumbnail, item.images, item.assets, item.content), imageAlt: item.title || item.courseCode || "UniHelp past question" };
  }
  if (kind === "formula") {
    const item = await fetchPublicItem(`/api/formulas/${encodedId}`);
    if (!item || Array.isArray(item)) return null;
    return { type: "article", title: `${item.title || item.name || "Formula"} | UniHelp Formula Hub`, description: shorten(item.description || [item.subject, item.category, item.formula].filter(Boolean).join(" · ") || "Explore this formula in UniHelp Formula Hub."), url: `${SITE_ORIGIN}/formula-hub/${encodedId}`, image: firstImage(item.image, item.imageUrl, item.thumbnail), imageAlt: item.title || item.name || "UniHelp Formula Hub" };
  }
  if (kind === "profile") {
    const response = await fetchPublicItem(`/api/users/public/${encodedId}`);
    const profile = response?.profile;
    if (!profile) return null;
    const name = profile.username || profile.displayName || [profile.firstName, profile.lastName].filter(Boolean).join(" ") || "UniHelp student";
    return { type: "profile", title: `${name} | UniHelp profile`, description: shorten([profile.school || profile.universityName, profile.department || profile.departmentName, profile.level].filter(Boolean).join(" · ") || "View this student's public profile on UniHelp."), url: `${SITE_ORIGIN}/profile/${encodedId}`, image: profile.photo || profile.photoURL || profile.photoThumb, imageAlt: `${name}'s UniHelp profile photo` };
  }
  return null;
};

export default async function handler(request, response) {
  const query = request.query || {};
  const kind = String(query.kind || "").toLowerCase();
  const id = String(kind === "feed" ? query.post || "" : query.id || "");
  const preview = await getPreview(kind, id).catch(() => null);
  const metadata = preview || { type: "website", title: "This UniHelp content is unavailable", description: "This link is unavailable or is not public.", url: SITE_ORIGIN, image: FALLBACK_IMAGE, imageAlt: "UniHelp" };
  const title = escapeHtml(metadata.title), description = escapeHtml(metadata.description), url = escapeHtml(metadata.url), image = escapeHtml(toPublicImage(metadata.image)), imageAlt = escapeHtml(metadata.imageAlt || "UniHelp"), type = escapeHtml(metadata.type || "website");
  response.setHeader("Content-Type", "text/html; charset=utf-8");
  response.setHeader("Cache-Control", preview ? "public, s-maxage=300, stale-while-revalidate=600" : "no-store");
  response.setHeader("X-Robots-Tag", preview ? "index, follow, max-image-preview:large" : "noindex, nofollow");
  response.status(preview ? 200 : 404).send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><meta name="description" content="${description}"><meta name="robots" content="${preview ? "index, follow, max-image-preview:large" : "noindex, nofollow"}"><meta property="og:type" content="${type}"><meta property="og:site_name" content="UniHelp"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${url}"><meta property="og:image" content="${image}"><meta property="og:image:secure_url" content="${image}"><meta property="og:image:alt" content="${imageAlt}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:description" content="${description}"><meta name="twitter:image" content="${image}"><meta name="twitter:image:alt" content="${imageAlt}"><link rel="canonical" href="${url}"></head><body><main><h1>${title}</h1><p>${description}</p><a href="${url}">Open on UniHelp</a></main></body></html>`);
}
