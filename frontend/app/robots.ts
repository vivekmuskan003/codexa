import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/adminsetup', '/dashboard', '/api'],
      },
    ],
    sitemap: `${process.env.NEXT_PUBLIC_APP_URL || 'https://codexa.dev'}/sitemap.xml`,
  };
}
