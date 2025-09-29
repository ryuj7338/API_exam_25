async function loadRegions() {
  try {
    const res = await fetch('/api/regions');
    const data = await res.json();

    const regionSelect = document.getElementById('region');
    regionSelect.innerHTML = '<option value="">지역 선택</option>';

    data.forEach(r => {
      const opt = document.createElement('option');
      // lat → y, lng → x 로 변환
      opt.value = JSON.stringify({ x: r.lng, y: r.lat });
      opt.textContent = r.name;
      regionSelect.appendChild(opt);
    });
  } catch (err) {
    console.error('❌ 지역 불러오기 실패:', err);
  }
}

async function fetchPoi(x, y, radius = 5000, query = '') {
  try {
    if (!x || !y) {
      console.warn('⚠️ 좌표 값이 비어있음:', { x, y });
      alert('지역 좌표가 올바르지 않습니다.');
      return;
    }

    const url = `/api/poi?x=${encodeURIComponent(x)}&y=${encodeURIComponent(y)}&radius=${radius}&query=${encodeURIComponent(query)}`;
    const res = await fetch(url);

    if (!res.ok) {
      throw new Error(`서버 응답 오류: ${res.status}`);
    }

    const data = await res.json();
    const results = document.getElementById('results');
    results.innerHTML = '';

    if (!data.items || data.items.length === 0) {
      results.innerHTML = `<tr><td colspan="4" class="text-center py-4 text-gray-500">검색 결과 없음</td></tr>`;
      return;
    }

    data.items.forEach(item => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td class="px-4 py-2">${item.name}</td>
        <td class="px-4 py-2">${item.address}</td>
        <td class="px-4 py-2 text-center">${item.distance_m ?? '-'}</td>
        <td class="px-4 py-2 text-center">
          <a href="${item.kakao_url}" target="_blank" class="text-indigo-600 hover:underline">열기</a>
        </td>
      `;
      results.appendChild(tr);
    });
  } catch (err) {
    console.error('❌ 관광지 불러오기 실패:', err);
    alert('관광지 정보를 불러오는 중 오류가 발생했습니다.');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadRegions();

  document.getElementById('searchBtn').addEventListener('click', () => {
    const regionVal = document.getElementById('region').value;
    const keyword = document.getElementById('keyword').value.trim();

    if (!regionVal) {
      alert('⚠️ 지역을 먼저 선택하세요.');
      return;
    }

    let coords;
    try {
      coords = JSON.parse(regionVal);
    } catch (e) {
      console.error('❌ 지역 좌표 파싱 실패:', e);
      alert('지역 데이터 오류가 발생했습니다.');
      return;
    }

    if (!coords.x || !coords.y) {
      console.error('❌ 좌표 누락:', coords);
      alert('선택한 지역의 좌표가 올바르지 않습니다.');
      return;
    }

    fetchPoi(coords.x, coords.y, 5000, keyword);
  });
  
});
