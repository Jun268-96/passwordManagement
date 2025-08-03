// 캐시 이름 설정
const CACHE_NAME = 'student-account-manager-v2';

// 캐시할 파일 목록
const FILES_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icons/icon.png'
];

// 서비스 워커 설치 및 캐시 등록
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('캐시 열기 성공');
        return cache.addAll(FILES_TO_CACHE);
      })
  );
  // 새 서비스 워커 즉시 활성화
  self.skipWaiting();
});

// 서비스 워커 활성화 및 이전 캐시 정리
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keyList) => {
      return Promise.all(keyList.map((key) => {
        if (key !== CACHE_NAME) {
          console.log('이전 캐시 삭제:', key);
          return caches.delete(key);
        }
      }));
    })
  );
  // 활성화 후 모든 클라이언트 제어
  self.clients.claim();
});

// 네트워크 요청 가로채기 및 캐시 우선 전략
self.addEventListener('fetch', (event) => {
  event.respondWith(
    caches.match(event.request)
      .then((response) => {
        // 캐시에 있으면 캐시에서 반환
        if (response) {
          return response;
        }
        
        // 캐시에 없으면 네트워크 요청
        return fetch(event.request)
          .then((response) => {
            // 유효한 응답이 아니면 그대로 반환
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            
            // 응답을 복제하고 캐시에 저장
            const responseToCache = response.clone();
            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });
            
            return response;
          });
      })
      .catch(() => {
        // 오프라인 상태에서 이미지 요청 시 기본 이미지 제공 (선택적)
        if (event.request.url.match(/\.(jpg|jpeg|png|gif|svg)$/)) {
          return caches.match('/icons/icon.png');
        }
        // 기타 요청은 기본적으로 실패
        return new Response('오프라인 상태입니다. 인터넷 연결을 확인해주세요.', {
          status: 503,
          statusText: 'Service Unavailable',
          headers: new Headers({
            'Content-Type': 'text/plain'
          })
        });
      })
  );
}); 