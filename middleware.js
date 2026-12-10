export const config = {
  // This tells Vercel to only run this bouncer on movie pages
  matcher: '/movie/:path*', 
};

export default function middleware(request) {
  const url = new URL(request.url);
  const userAgent = request.headers.get('user-agent') || '';

  // 1. Check if the visitor is a bot (WhatsApp, Discord, Twitter, etc.)
  const isBot = /WhatsApp|Discordbot|TelegramBot|Twitterbot|facebookexternalhit|bot/i.test(userAgent);

  if (isBot) {
    // 2. Extract the movie ID from the clean URL (e.g., /movie/94664/slug)
    const pathParts = url.pathname.split('/');
    const id = pathParts[2]; // This grabs '94664'
    const type = url.searchParams.get('type') || 'movie';

    // 3. Secretly redirect the WhatsApp bot to our API share route!
    const shareUrl = new URL(`/api/share?id=${id}&type=${type}`, request.url);
    return Response.redirect(shareUrl, 302);
  }

  // 4. If it's a real human using Chrome/Safari, do nothing. Let them see the normal React page!
}