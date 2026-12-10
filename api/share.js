export default async function handler(req, res) {
  const { id, type } = req.query;
  const TMDB_API_KEY = process.env.VITE_TMDB_API_KEY; 

  try {
    // Fetch basic movie details on the server
    const response = await fetch(`https://api.themoviedb.org/3/${type || 'movie'}/${id}?api_key=${TMDB_API_KEY}`);
    const data = await response.json();

    const title = data.title || data.name || "MovieMania";
    const description = data.overview || "Watch this on MovieMania!";
    const image = data.backdrop_path || data.poster_path 
        ? `https://image.tmdb.org/t/p/w1280${data.backdrop_path || data.poster_path}` 
        : "YOUR_DEFAULT_LOGO_URL";

    // Create a safe slug for the redirect URL just like your React app does
    const safeSlug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

    // Return raw HTML with the correct tags for WhatsApp
    res.setHeader('Content-Type', 'text/html');
    res.status(200).send(`
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${title} | MovieMania</title>
          <meta property="og:title" content="${title}" />
          <meta property="og:description" content="${description}" />
          <meta property="og:image" content="${image}" />
          <meta property="twitter:card" content="summary_large_image" />
          
          <!-- FIX: Redirect real users to the actual Movie Details page -->
          <script>
            window.location.href = "/movie/${id}/${safeSlug}?type=${type}";
          </script>
        </head>
        <body>
          <p>Redirecting to ${title}...</p>
        </body>
      </html>
    `);
  } catch {
    res.redirect('/');
  }
}
