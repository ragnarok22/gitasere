function getSiteUrl(): URL {
  const configuredUrl = process.env.SITE_URL;
  if (configuredUrl) {
    try {
      const url = new URL(configuredUrl);
      if (url.protocol === 'https:' || url.protocol === 'http:') return url;
    } catch {
      // A malformed setting should not prevent the site from loading.
    }
  }
  return new URL('https://gitasere.vercel.app');
}

export const siteUrl = getSiteUrl();
