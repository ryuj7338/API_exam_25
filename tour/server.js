import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import 'dotenv/config';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// regions.json 읽기
const regionsPath = path.join(__dirname, 'regions.json');
const regions = JSON.parse(fs.readFileSync(regionsPath, 'utf-8'));

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PORT = process.env.PORT || 5174;
const KAKAO_KEY = process.env.KAKAO_REST_KEY;

// 지역 목록 API
app.get('/api/regions', (req, res) => {
  res.json(regions);
});

// Kakao Local API 프록시
app.get('/api/poi', async (req, res) => {
  if (!KAKAO_KEY) return res.status(500).json({ error: '카카오 REST 키 필요' });

  const { x, y, radius = 5000, query } = req.query;
  if (!x || !y) return res.status(400).json({ error: 'x(경도), y(위도) 필요' });

  const endpoint = query
    ? `https://dapi.kakao.com/v2/local/search/keyword.json?query=${encodeURIComponent(query)}&x=${x}&y=${y}&radius=${radius}&size=10`
    : `https://dapi.kakao.com/v2/local/search/category.json?category_group_code=AT4&x=${x}&y=${y}&radius=${radius}&size=10`;

  try {
    const r = await fetch(endpoint, {
      headers: { Authorization: `KakaoAK ${KAKAO_KEY}` },
    });

    if (!r.ok) throw new Error(`Kakao API 실패: ${r.status}`);
    const data = await r.json();

    const items = (data.documents || []).map(d => ({
      name: d.place_name,
      address: d.road_address_name || d.address_name || '',
      distance_m: d.distance ? Number(d.distance) : null,
      phone: d.phone || '',
      kakao_url: d.place_url,
    }));

    res.json({ total: data.meta?.total_count ?? 0, items });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 기본 라우트 (SPA 지원)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`✅ Server running: http://localhost:${PORT}`);
});
