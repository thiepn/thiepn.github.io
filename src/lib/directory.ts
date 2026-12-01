export type Resource = {name:string;url:string;category:string;description:string;aliases:string};
export const resources: Resource[] = [
  {
    "name": "ADSB.lol",
    "url": "https://adsb.lol",
    "category": "OSINT",
    "description": "Track aircraft",
    "aliases": "track airplane flight Flugzeuge verfolgen 비행기 추적"
  },
  {
    "name": "Broadcastify",
    "url": "https://www.broadcastify.com",
    "category": "OSINT",
    "description": "Listen to public radio feeds",
    "aliases": "scanner Funk 경찰 무전"
  },
  {
    "name": "WiGLE",
    "url": "https://wigle.net",
    "category": "OSINT",
    "description": "Explore mapped wireless networks",
    "aliases": "wifi WLAN 와이파이"
  },
  {
    "name": "TinEye",
    "url": "https://tineye.com",
    "category": "OSINT",
    "description": "Reverse image search",
    "aliases": "find image origin Bildersuche 이미지 역검색"
  },
  {
    "name": "urlscan.io",
    "url": "https://urlscan.io",
    "category": "OSINT",
    "description": "Analyze websites; scans may be public",
    "aliases": "check malicious link URL prüfen 악성 링크 검사"
  },
  {
    "name": "Canarytokens",
    "url": "https://canarytokens.org",
    "category": "OSINT",
    "description": "Authorized security tripwires",
    "aliases": "security alert Sicherheitsalarm 보안 알림"
  },
  {
    "name": "Jimpl",
    "url": "https://jimpl.com",
    "category": "OSINT",
    "description": "Inspect photo metadata; avoid sensitive uploads",
    "aliases": "extract GPS EXIF Bildmetadaten auslesen 사진 위치 정보"
  },
  {
    "name": "Wayback Machine",
    "url": "https://web.archive.org",
    "category": "OSINT",
    "description": "Find archived websites",
    "aliases": "old version website alte Webseite Internetarchiv 웹사이트 과거"
  },
  {
    "name": "VirusTotal",
    "url": "https://www.virustotal.com",
    "category": "OSINT",
    "description": "Check suspicious files and links; avoid confidential submissions",
    "aliases": "malware scan Virus prüfen 바이러스 검사"
  },
  {
    "name": "Google Lens",
    "url": "https://lens.google",
    "category": "OSINT",
    "description": "Identify objects and images",
    "aliases": "Bild erkennen 이미지 검색"
  },
  {
    "name": "CyberChef",
    "url": "https://gchq.github.io/CyberChef/",
    "category": "Development",
    "description": "Encode and transform data",
    "aliases": "base64 decode Daten umwandeln 데이터 변환"
  },
  {
    "name": "Regex101",
    "url": "https://regex101.com",
    "category": "Development",
    "description": "Test regular expressions",
    "aliases": "regex reguläre Ausdrücke 정규 표현식"
  },
  {
    "name": "MDN",
    "url": "https://developer.mozilla.org",
    "category": "Development",
    "description": "Web development documentation",
    "aliases": "JavaScript CSS HTML Dokumentation 웹 개발"
  },
  {
    "name": "JSONLint",
    "url": "https://jsonlint.com",
    "category": "Development",
    "description": "Validate JSON",
    "aliases": "JSON prüfen JSON 검사"
  },
  {
    "name": "Mermaid Live",
    "url": "https://mermaid.live",
    "category": "Development",
    "description": "Create diagrams from text",
    "aliases": "flowchart Diagramm 순서도"
  },
  {
    "name": "Wolfram Alpha",
    "url": "https://www.wolframalpha.com",
    "category": "Mathematics",
    "description": "Solve equations and compute integrals",
    "aliases": "differential equation integral Gleichung lösen 미분방정식 풀기"
  },
  {
    "name": "Desmos",
    "url": "https://www.desmos.com/calculator",
    "category": "Mathematics",
    "description": "Plot functions",
    "aliases": "graph Funktion zeichnen 그래프 그리기"
  },
  {
    "name": "GeoGebra",
    "url": "https://www.geogebra.org",
    "category": "Mathematics",
    "description": "Interactive geometry and mathematics",
    "aliases": "Geometrie 기하"
  },
  {
    "name": "OEIS",
    "url": "https://oeis.org",
    "category": "Mathematics",
    "description": "Identify integer sequences",
    "aliases": "Zahlenfolge 수열"
  },
  {
    "name": "arXiv",
    "url": "https://arxiv.org",
    "category": "Research",
    "description": "Find research preprints",
    "aliases": "mathematical papers Forschung Artikel 논문 검색"
  },
  {
    "name": "Google Scholar",
    "url": "https://scholar.google.com",
    "category": "Research",
    "description": "Search scholarly papers",
    "aliases": "wissenschaftliche Artikel finden 학술 논문"
  },
  {
    "name": "Semantic Scholar",
    "url": "https://www.semanticscholar.org",
    "category": "Research",
    "description": "Discover related research",
    "aliases": "Literatur Recherche 연구 논문"
  },
  {
    "name": "Google AI Studio",
    "url": "https://aistudio.google.com",
    "category": "AI",
    "description": "Prototype with AI models",
    "aliases": "Gemini prompt KI 모델"
  },
  {
    "name": "Artificial Analysis",
    "url": "https://artificialanalysis.ai",
    "category": "AI",
    "description": "Compare AI model performance",
    "aliases": "LLM benchmark KI Modelle vergleichen AI 모델 비교"
  },
  {
    "name": "Hugging Face",
    "url": "https://huggingface.co",
    "category": "AI",
    "description": "Discover models and datasets",
    "aliases": "open source models Modelle 오픈소스 모델"
  },
  {
    "name": "PDF24",
    "url": "https://tools.pdf24.org",
    "category": "Documents",
    "description": "Compress merge and convert PDFs",
    "aliases": "PDF verkleinern zusammenfügen PDF 압축 병합"
  },
  {
    "name": "Overleaf",
    "url": "https://www.overleaf.com",
    "category": "Documents",
    "description": "Edit LaTeX documents",
    "aliases": "LaTeX schreiben 논문 작성"
  },
  {
    "name": "Detexify",
    "url": "https://detexify.kirelabs.org/classify.html",
    "category": "Documents",
    "description": "Find LaTeX symbols by drawing",
    "aliases": "Symbol finden 수학 기호"
  },
  {
    "name": "DeepL",
    "url": "https://www.deepl.com/translator",
    "category": "Languages",
    "description": "Translate text",
    "aliases": "übersetzen 번역"
  },
  {
    "name": "Forvo",
    "url": "https://forvo.com",
    "category": "Languages",
    "description": "Hear native pronunciations",
    "aliases": "Aussprache 발음"
  },
  {
    "name": "Jisho",
    "url": "https://jisho.org",
    "category": "Languages",
    "description": "Japanese dictionary",
    "aliases": "Japanisch Wörterbuch 일본어 사전"
  },
  {
    "name": "OJAD",
    "url": "https://www.gavo.t.u-tokyo.ac.jp/ojad/eng/pages/home",
    "category": "Languages",
    "description": "Japanese pitch accent",
    "aliases": "Japanisch Tonakzent 일본어 악센트"
  },
  {
    "name": "Photopea",
    "url": "https://www.photopea.com",
    "category": "Images",
    "description": "Edit images",
    "aliases": "Bild bearbeiten 이미지 편집"
  },
  {
    "name": "Squoosh",
    "url": "https://squoosh.app",
    "category": "Images",
    "description": "Compress images",
    "aliases": "Bild verkleinern 이미지 압축"
  },
  {
    "name": "Excalidraw",
    "url": "https://excalidraw.com",
    "category": "Images",
    "description": "Sketch diagrams",
    "aliases": "zeichnen 스케치"
  },
  {
    "name": "OpenStreetMap",
    "url": "https://www.openstreetmap.org",
    "category": "Maps",
    "description": "Explore open maps",
    "aliases": "Karte 지도"
  },
  {
    "name": "Windy",
    "url": "https://www.windy.com",
    "category": "Maps",
    "description": "Visualize weather",
    "aliases": "Wetter Wind 날씨"
  },
  {
    "name": "Our World in Data",
    "url": "https://ourworldindata.org",
    "category": "Data",
    "description": "Explore global statistics",
    "aliases": "Statistik Daten 통계"
  },
  {
    "name": "FRED",
    "url": "https://fred.stlouisfed.org",
    "category": "Data",
    "description": "Economic time series",
    "aliases": "Wirtschaftsdaten 경제 데이터"
  },
  {
    "name": "STEP Bible",
    "url": "https://www.stepbible.org",
    "category": "Bible",
    "description": "Study biblical original languages",
    "aliases": "Bibel Urtext 성경 원어 검색"
  },
  {
    "name": "Bible Hub",
    "url": "https://biblehub.com",
    "category": "Bible",
    "description": "Compare Bible translations and commentaries",
    "aliases": "Bibel Kommentar 성경 주석"
  },
  {
    "name": "BibleProject",
    "url": "https://bibleproject.com",
    "category": "Bible",
    "description": "Explore biblical themes",
    "aliases": "Bibel Überblick 성경 개관"
  },
  {
    "name": "Moises",
    "url": "https://moises.ai",
    "category": "Music",
    "description": "Separate audio stems",
    "aliases": "Gesang Instrumente trennen 음원 분리"
  },
  {
    "name": "Musicca",
    "url": "https://www.musicca.com",
    "category": "Music",
    "description": "Practice music theory",
    "aliases": "Musiktheorie 음악 이론"
  },
  {
    "name": "PairDrop",
    "url": "https://pairdrop.net",
    "category": "Utilities",
    "description": "Transfer files between devices",
    "aliases": "Dateien übertragen 파일 전송"
  },
  {
    "name": "Timeanddate",
    "url": "https://www.timeanddate.com",
    "category": "Utilities",
    "description": "Time zones and calendars",
    "aliases": "Zeitzonen 시차"
  },
  {
    "name": "Project Gutenberg",
    "url": "https://www.gutenberg.org",
    "category": "Libraries",
    "description": "Read public domain books",
    "aliases": "kostenlose Bücher 무료 도서"
  }
];
export function safeUrl(raw:string):string|null {try {const s=raw.trim(); if(!s||/\s/.test(s)) return null; const u=new URL(/^[a-z][a-z0-9+.-]*:/i.test(s)?s:'https://'+s); return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password&&u.hostname.includes('.')?u.href:null;}catch{return null;}}
const norm=(s:string)=>s.normalize('NFKD').replace(/\\p{M}/gu,'').toLowerCase().trim();
export function searchResources(items:Resource[],query:string):Resource[]{const q=norm(query);if(!q)return items;const words=q.split(/\\s+/);return items.map(r=>{const n=norm(r.name), hay=norm([r.name,r.url,r.description,r.aliases,r.category].join(' '));return {r,score:n===q?100:n.includes(q)?80:hay.includes(q)?60:words.every(w=>hay.includes(w))?40:0};}).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).map(x=>x.r);}
