import express from "express";
import cors from "cors";
import dotenv from "dotenv"; // 👈 require-க்கு பதிலாக import பயன்படுத்துகிறோம்

dotenv.config(); // 👈 இங்கே config செய்கிறோம்

const app = express();
app.use(cors({
  origin: "*",
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

const PORT = process.env.PORT || 5000;
const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

app.use('/api', async (req, res) => {
  try {
    if (req.path === '/') {
        return res.json({ message: "MovieMania API Proxy is running safely!" });
    }
    const endpoint = req.path; 
    const queryString = new URLSearchParams(req.query).toString();
    const url = `${TMDB_BASE_URL}${endpoint}?api_key=${TMDB_API_KEY}&${queryString}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeoutId);

    const data = await response.json();
    res.status(response.status).json(data);
  } catch (error) {
    res.status(500).json({ error: 'Backend TimeOut or Network Error', details: error.message });
  }
});

if (process.env.NODE_ENV !== 'production') {
  app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));
}

export default app;