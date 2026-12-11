require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');
const { attachMultiplayer } = require('./multiplayer');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.use(cors());
app.use(express.json({ limit: '8mb' }));

// Kötüye kullanımı önlemek için IP başına hız sınırı
const renderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: { error: 'Çok fazla render isteği gönderildi, lütfen biraz bekleyin.' }
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'carkifelek-api-server', multiplayer: true });
});

app.post('/api/render', renderLimiter, async (req, res) => {
  try {
    if (!GEMINI_API_KEY) {
      return res.status(500).json({ error: 'Sunucuda GEMINI_API_KEY tanımlı değil.' });
    }
    const { imageBase64, prompt } = req.body || {};
    if (!imageBase64 || !prompt) {
      return res.status(400).json({ error: 'imageBase64 ve prompt alanları zorunludur.' });
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            { inlineData: { mimeType: 'image/jpeg', data: imageBase64 } }
          ]
        }],
        generationConfig: {
          responseModalities: ['IMAGE']
        }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data?.error?.message || 'Gemini API hatası' });
    }

    const imgPart = (data?.candidates?.[0]?.content?.parts || []).find(p => p.inlineData && p.inlineData.data);
    if (!imgPart) {
      return res.status(502).json({ error: 'Model görsel döndürmedi.' });
    }

    const mime = imgPart.inlineData.mimeType || 'image/png';
    res.json({ imageDataUrl: `data:${mime};base64,${imgPart.inlineData.data}` });
  } catch (err) {
    console.error('Render error:', err);
    res.status(500).json({ error: 'Sunucu içi render hatası.' });
  }
});

// Gerçek Zamanlı Online Çok Oyunculu (Socket.IO)
attachMultiplayer(io);

server.listen(PORT, () => {
  console.log(`Carkifelek API + Online Multiplayer Sunucusu calisiyor: http://localhost:${PORT}`);
});
