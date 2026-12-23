// 旅遊拼圖 Travel Puzzle 主程式 (v2.21)
// 支援「手札拍立得旅程大廳」、「完整規劃模式」、「隨身行程檢視＋記帳模式」與「三層快取省流量架構」

const APP_VERSION = 'v2.21';
const STORAGE_KEY = 'travel_puzzle_jp_state_v1';
const SAVED_TRIPS_KEY = 'travel_puzzle_saved_trips_v2';
const GMAPS_TTL_CACHE_KEY = 'travel_puzzle_gmaps_ttl_cache_v1';
const GMAPS_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 本機快取效期 30 天
const JPY_RATE_CACHE_KEY = 'travel_puzzle_jpy_rate_cache_v1';
const PHRASES_CACHE_KEY = 'travel_puzzle_phrases_v1';
const CONFIG_KEY = 'travel_puzzle_jp_config_v1';
const LEGACY_CONFIG_KEYS = ['travel_puzzle_config', 'jp_travel_config_v1', 'travelPuzzleConfig', 'travel_puzzle_api_keys', 'travel_puzzle_settings', 'tp_config_v1'];
const DEFAULT_SYNC_CODE = 'JP-GPVMP6';

const REGIONS_META = [
    { id: 'kansai', name: '關西地區', desc: '滋賀・京都・大阪・兵庫・奈良・和歌山', defaultHotel: '東橫INN 大阪難波西', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Fushimiinari-taisha%2C_gehaiden-1.jpg/960px-Fushimiinari-taisha%2C_gehaiden-1.jpg', weatherTip: '12月關西白天約 8–12°C，早晚偏冷建議洋蔥式穿搭；雨天可優先安排地下街或京都車站室內景點。' },
    { id: 'kanto', name: '關東地區', desc: '茨城・栃木・群馬・埼玉・千葉・東京・神奈川', defaultHotel: '東橫INN 東京站新大橋前', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ae/Kiyomizu-dera%2C_Kyoto%2C_November_2016_-02.jpg/960px-Kiyomizu-dera%2C_Kyoto%2C_November_2016_-02.jpg', weatherTip: '12月東京晴朗乾燥約 6–13°C，風大建議攜帶防風外套與護唇膏。' },
    { id: 'hokkaido', name: '北海道', desc: '札幌・小樽・函館・富良野・美瑛與登別溫泉', defaultHotel: 'JR Inn 札幌駅南口', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Himeji_castle_in_may_2015.jpg/960px-Himeji_castle_in_may_2015.jpg', weatherTip: '冬季零下積雪路面易滑，務必穿著防滑防水雪靴與發熱衣。' },
    { id: 'tohoku', name: '東北地區', desc: '青森・岩手・秋田・宮城・山形・福島', defaultHotel: '東橫INN 仙台站西口中央', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Himeji_castle_in_may_2015.jpg/960px-Himeji_castle_in_may_2015.jpg', weatherTip: '東北山區冬季降雪豐沛，搭乘地方 JR 線路請預留班次緩衝。' },
    { id: 'hokuriku', name: '北陸地區', desc: '新潟・富山・石川（金澤／能登）・福井', defaultHotel: 'Via Inn 金澤（JR金澤站直結）', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Himeji_castle_in_may_2015.jpg/960px-Himeji_castle_in_may_2015.jpg', weatherTip: '北陸冬季多雨雪且濕冷，建議攜帶折疊傘與防水鞋款。' },
    { id: 'chubu', name: '中部地區', desc: '長野・山梨・靜岡・岐阜・愛知・三重', defaultHotel: '東橫INN 名古屋站新幹線口', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Himeji_castle_in_may_2015.jpg/960px-Himeji_castle_in_may_2015.jpg', weatherTip: '中部山區（高山／白川鄉）氣溫較低，市區名古屋晴朗乾爽。' },
    { id: 'sanin', name: '山陰地區', desc: '鳥取縣（砂丘／柯南小鎮）・島根縣（出雲大社／松江城）', defaultHotel: 'Dormy Inn 出雲', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Fushimiinari-taisha%2C_gehaiden-1.jpg/960px-Fushimiinari-taisha%2C_gehaiden-1.jpg', weatherTip: '日本海側冬季雲量較多偶有陣雪，建議備妥雨具與保暖衣物。' },
    { id: 'sanyo', name: '山陽地區', desc: '岡山縣（倉敷）・廣島縣（宮島）・山口縣（下關／角島）', defaultHotel: 'Via Inn 廣島新幹線口', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Himeji_castle_in_may_2015.jpg/960px-Himeji_castle_in_may_2015.jpg', weatherTip: '瀨戶內海沿岸晴天率高、氣候溫和，非常適合鐵道跳島漫遊。' },
    { id: 'shikoku', name: '四國地區', desc: '香川・德島・愛媛・高知', defaultHotel: 'JR Clement Inn 高松', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/c/c1/Himeji_castle_in_may_2015.jpg/960px-Himeji_castle_in_may_2015.jpg', weatherTip: '四國瀨戶內側溫暖少雨，適合搭配 JR 四國周遊券慢活巡禮。' },
    { id: 'kyushu', name: '九州地區', desc: '福岡・佐賀・長崎・大分・熊本・宮崎・鹿兒島', defaultHotel: '東橫INN 博多口站前', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/a/a7/%E6%9D%B1%E5%A4%A7%E5%AF%BA_%E5%A4%A7%E4%BB%8F%E6%AE%BF%EF%BC%882024%E5%B9%B4%EF%BC%89.jpg/960px-%E6%9D%B1%E5%A4%A7%E5%AF%BA_%E5%A4%A7%E4%BB%8F%E6%AE%BF%EF%BC%882024%E5%B9%B4%EF%BC%89.jpg', weatherTip: '北九州冬季海風較強約 7–13°C，阿蘇山區氣溫更低需注意保暖。' },
    { id: 'okinawa', name: '沖繩地區', desc: '沖繩本島（那霸／美國村／美麗海水族館）與離島', defaultHotel: '東橫INN 那霸旭橋站前', coverFallback: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/1/1d/KOBE_PORT_TOWER_001.jpg/960px-KOBE_PORT_TOWER_001.jpg', weatherTip: '沖繩冬季約 17–21°C 舒適宜人，海邊風大建議帶件薄風衣。' }
];

const DEFAULT_JR_PASSES = [
    { id: 'jr-kansai-area-3', name: 'JR 關西地區鐵路周遊券 (3日)', priceJpy: 5800, days: 3, regions: ['kansai'], airportCovered: true },
    { id: 'jr-kansai-wide-5', name: 'JR 關西廣域鐵路周遊券 (5日)', priceJpy: 12000, days: 5, regions: ['kansai', 'sanyo', 'sanin'], airportCovered: true },
    { id: 'jr-haruka-oneway', name: 'JR 關西機場特快 HARUKA 車票 (單程)', priceJpy: 1800, days: 1, regions: ['kansai'], airportCovered: true },
    { id: 'jr-tokyo-wide-3', name: 'JR 東京廣域周遊券 (3日)', priceJpy: 15000, days: 3, regions: ['kanto'], airportCovered: true },
    { id: 'jr-whole-japan-7', name: 'JR 全日本鐵路通票 (7日普通車)', priceJpy: 50000, days: 7, regions: ['kansai', 'kanto', 'hokkaido', 'kyushu', 'hokuriku', 'chubu', 'tohoku', 'sanyo', 'sanin', 'shikoku'], airportCovered: true }
];

const DEFAULT_FLIGHTS_DB = {
    AK176: { airline: 'AirAsia 亞洲航空', airport: '關西國際機場 (KIX)', terminal: 'T1', time: '19:30', aircraft: 'A321neo', region: 'kansai' },
    AK177: { airline: 'AirAsia 亞洲航空', airport: '關西國際機場 (KIX)', terminal: 'T1', time: '20:45', aircraft: 'A321neo', region: 'kansai' }
};

const CORE_HUB_STATIONS = [
    { name: '関西国際空港', aliases: ['關西國際機場', '關西機場', 'KIX'], lat: 34.4347, lng: 135.2440 },
    { name: '新大阪', aliases: ['新大阪駅', '新大阪東口'], lat: 34.7335, lng: 135.5003 },
    { name: '大阪', aliases: ['梅田', '大阪駅'], lat: 34.7025, lng: 135.4959 },
    { name: '難波', aliases: ['なんば', '道頓堀', '心齋橋', '大阪難波'], lat: 34.6669, lng: 135.5003 },
    { name: '天王寺', aliases: ['阿倍野'], lat: 34.6476, lng: 135.5133 },
    { name: '京都', aliases: ['京都車站', '京都駅'], lat: 34.9858, lng: 135.7588 },
    { name: '祇園四条', aliases: ['清水寺', '二年坂', '祇園', '河原町'], lat: 35.0037, lng: 135.7720 },
    { name: '嵯峨嵐山', aliases: ['嵐山', '渡月橋'], lat: 35.0185, lng: 135.6812 },
    { name: '稲荷', aliases: ['伏見稻荷'], lat: 34.9671, lng: 135.7727 },
    { name: '三ノ宮', aliases: ['神戶', '三宮', '美利堅公園', '布引香草園'], lat: 34.6947, lng: 135.1955 },
    { name: '奈良', aliases: ['奈良公園', '東大寺'], lat: 34.6810, lng: 135.8190 },
    { name: '宇治', aliases: ['平等院'], lat: 34.8906, lng: 135.8008 }
];

let userConfig = {
    gmapsKey: '',
    geminiKey: '',
    githubToken: '',
    githubUser: 'JHANSIANGJYUN',
    githubRepo: 'travel-puzzle',
    cloudDbUrl: 'https://raw.githubusercontent.com/JHANSIANGJYUN/travel-puzzle/main/db.json',
    syncCode: 'JP-GPVMP6'
};

let cloudData = {
    updatedAt: '',
    jrPasses: [...DEFAULT_JR_PASSES],
    flights: { ...DEFAULT_FLIGHTS_DB },
    events: [],
    stations: [...CORE_HUB_STATIONS]
};

const DEFAULT_APP_STATE = {
    tripCode: 'JP-GPVMP6',
    tripTitle: '京阪冬季光影四日遊',
    tripAuthor: '旅人手札',
    coverUrl: 'https://thumb.wikimedia.org/wikipedia/commons/thumb/6/64/Fushimiinari-taisha%2C_gehaiden-1.jpg/960px-Fushimiinari-taisha%2C_gehaiden-1.jpg',
    startDate: '2026-12-18',
    endDate: '2026-12-21',
    travelers: 2,
    region: 'kansai',
    extraRegions: [],
    outboundFlight: { code: 'AK176', ...DEFAULT_FLIGHTS_DB.AK176 },
    inboundFlight: { code: 'AK177', ...DEFAULT_FLIGHTS_DB.AK177 },
    drivingMode: false,
    rentalCost: 32000,
    tollFuelCost: 8500,
    useJrPass: true,
    jrPassId: 'jr-kansai-area-3',
    jrPassStartDay: 2,
    useSecondJrPass: false,
    jrPassId2: 'jr-haruka-oneway',
    jrPassStartDay2: 1,
    activeDay: 1,
    timelineViewMode: 'single',
    sectionTwoTab: 'itinerary',
    jrPassCostOverrideJpy: null,
    dayStartTimes: { 1: '20:15', 2: '09:00', 3: '09:00', 4: '09:30' },
    dayHotels: { 1: '東橫INN 大阪難波西', 2: '東橫INN 新大阪東口', 3: '東橫INN 新大阪東口' },
    dropLuggageFirst: { 1: false, 2: true, 3: false },
    activitiesByDay: {
        1: [{ id: 'act-1', title: '道頓堀＆心齋橋晚餐逛街（固力果跑跑人）', tag: '美食逛街', duration: 90, note: '深夜一蘭拉麵或章魚燒宵夜' }],
        2: [{ id: 'act-2', title: '大阪光之饗宴・御堂筋彩燈大道', tag: '光影花火', duration: 90, note: '傍晚點燈後散步拍照最美' }],
        3: [
            { id: 'act-3', title: '清水寺＆二年坂三年坂散策', tag: '經典景點', duration: 150, note: '沿途品嚐抹茶甜點' },
            { id: 'act-4', title: '伏見稻荷大社・千本鳥居', tag: '傳統祭典', duration: 120, note: 'JR奈良線直達' }
        ],
        4: [{ id: 'act-6', title: '黑門市場＆難波最後伴手禮採買', tag: '美食逛街', duration: 120, note: '17:30前出發前往關西機場' }]
    },
    manualTransitMinutes: {},
    routeCache: {},
    trashBin: [],
    trashDrawerOpen: false,
    jpyRate: 0.215,
    fixedExpenses: [{ id: 'fx-1', type: '機票費用', item: '來回機票（2人含行李）', currency: 'TWD', amount: 16800 }],
    expensesByDay: { 1: [{ id: 'ex-1', category: '🍜 美食餐飲', item: '道頓堀章魚燒＆拉麵', amountJpy: 3200 }] },
    recFilter: 'all',
    customRecItems: [],
    expenseSelectedDay: 1,
    dismissedHotelExpenseDays: []
};

let appState = JSON.parse(JSON.stringify(DEFAULT_APP_STATE));
let savedTripsList = [];
let currentViewScreen = 'hub';
let lastRouteSnapshot = null;
const photoCache = {};
const googleTopSpotsCache = {};
const googleTopSpotsLoading = {};
const pendingPhotoQueries = {};
const pendingLocationQueries = {};

// =========================================================
// 本機 TTL 持久化快取層（降低 Google Maps Places / Routes 呼叫）
// =========================================================
let persistentGmapsCache = {
    places: {},
    photos: {},
    topSpots: {}
};

function loadPersistentGmapsCache() {
    try {
        const raw = JSON.parse(localStorage.getItem(GMAPS_TTL_CACHE_KEY) || '{}');
        const now = Date.now();
        if (raw.places && typeof raw.places === 'object') {
            Object.entries(raw.places).forEach(([k, v]) => {
                if (v && (now - (v.ts || 0)) < GMAPS_CACHE_TTL_MS) persistentGmapsCache.places[k] = v;
            });
        }
        if (raw.photos && typeof raw.photos === 'object') {
            Object.entries(raw.photos).forEach(([k, v]) => {
                if (v && (now - (v.ts || 0)) < GMAPS_CACHE_TTL_MS) {
                    persistentGmapsCache.photos[k] = v;
                    if (v.photoName && userConfig.gmapsKey) {
                        photoCache[k] = `https://places.googleapis.com/v1/${v.photoName}/media?maxWidthPx=600&key=${userConfig.gmapsKey}`;
                    } else if (v.photoName === '') {
                        photoCache[k] = '';
                    }
                }
            });
        }
        if (raw.topSpots && typeof raw.topSpots === 'object') {
            Object.entries(raw.topSpots).forEach(([regId, v]) => {
                if (v && Array.isArray(v.items) && (now - (v.ts || 0)) < GMAPS_CACHE_TTL_MS) {
                    persistentGmapsCache.topSpots[regId] = v;
                    googleTopSpotsCache[regId] = v.items.map(it => ({
                        ...it,
                        photoUrl: it.photoName && userConfig.gmapsKey
                            ? `https://places.googleapis.com/v1/${it.photoName}/media?maxWidthPx=600&key=${userConfig.gmapsKey}`
                            : (it.photoUrl || '')
                    }));
                }
            });
        }
    } catch (e) {}
}

function savePersistentGmapsCache() {
    try {
        localStorage.setItem(GMAPS_TTL_CACHE_KEY, JSON.stringify(persistentGmapsCache));
    } catch (e) {}
}

function updateGmapsCacheStatsBadge() {
    const el = document.getElementById('gmaps-cache-stats-text');
    if (!el) return;
    const pCount = Object.keys(persistentGmapsCache.places || {}).length;
    const imgCount = Object.keys(persistentGmapsCache.photos || {}).length;
    const rCount = Object.keys(appState.routeCache || {}).length;
    el.textContent = `已快取 ${pCount} 座標・${imgCount} 照片・${rCount} 路線（30 天內免重打 API）`;
}

function clearGmapsLocalCache() {
    persistentGmapsCache = { places: {}, photos: {}, topSpots: {} };
    appState.routeCache = {};
    Object.keys(photoCache).forEach(k => delete photoCache[k]);
    Object.keys(googleTopSpotsCache).forEach(k => delete googleTopSpotsCache[k]);
    try { localStorage.removeItem(GMAPS_TTL_CACHE_KEY); } catch (e) {}
    saveState();
    updateGmapsCacheStatsBadge();
    renderAll();
}

function generateNewTripCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let suffix = '';
    for (let i = 0; i < 6; i++) {
        suffix += chars[Math.floor(Math.random() * chars.length)];
    }
    return `JP-${suffix}`;
}

function showHealthBanner(msg) {
    const el = document.getElementById('health-check-banner');
    if (el) {
        el.textContent = msg;
        el.classList.remove('hidden');
    }
}

function mergeAppStateSafely(savedState) {
    if (!savedState || typeof savedState !== 'object') return;
    Object.assign(appState, savedState);
    if (!appState.tripCode) appState.tripCode = userConfig.syncCode || DEFAULT_SYNC_CODE;
    if (!appState.tripTitle) appState.tripTitle = '日本專屬手札之旅';
    if (!appState.tripAuthor) appState.tripAuthor = '旅人手札';
    if (!Array.isArray(appState.extraRegions)) appState.extraRegions = [];
    if (!appState.dayStartTimes || typeof appState.dayStartTimes !== 'object') appState.dayStartTimes = { ...DEFAULT_APP_STATE.dayStartTimes };
    if (!appState.dayHotels || typeof appState.dayHotels !== 'object') appState.dayHotels = { ...DEFAULT_APP_STATE.dayHotels };
    if (!appState.dropLuggageFirst || typeof appState.dropLuggageFirst !== 'object') appState.dropLuggageFirst = {};
    if (!appState.activitiesByDay || typeof appState.activitiesByDay !== 'object') appState.activitiesByDay = {};
    if (!appState.manualTransitMinutes || typeof appState.manualTransitMinutes !== 'object') appState.manualTransitMinutes = {};
    if (!appState.routeCache || typeof appState.routeCache !== 'object') appState.routeCache = {};
    if (!Array.isArray(appState.trashBin)) appState.trashBin = [];
    if (!Array.isArray(appState.fixedExpenses)) appState.fixedExpenses = [];
    if (!appState.expensesByDay || typeof appState.expensesByDay !== 'object') appState.expensesByDay = {};
    if (!Array.isArray(appState.customRecItems)) appState.customRecItems = [];
}

// =========================================================
// 多旅程管理、拍立得手札大廳與畫面切換
// =========================================================
function loadSavedTripsRegistry() {
    try {
        const raw = JSON.parse(localStorage.getItem(SAVED_TRIPS_KEY) || '[]');
        if (Array.isArray(raw) && raw.length > 0) {
            savedTripsList = raw;
        } else {
            savedTripsList = [buildTripEntryFromState(appState)];
            saveTripsRegistry();
        }
    } catch (e) {
        savedTripsList = [buildTripEntryFromState(appState)];
    }
}

function saveTripsRegistry() {
    try {
        localStorage.setItem(SAVED_TRIPS_KEY, JSON.stringify(savedTripsList));
    } catch (e) {}
}

function resolveBestCoverForState(stateObj) {
    if (stateObj.coverUrl && stateObj.coverUrl.trim()) return stateObj.coverUrl.trim();
    const firstDayActs = stateObj.activitiesByDay?.[1] || Object.values(stateObj.activitiesByDay || {}).flat();
    for (const act of firstDayActs || []) {
        if (act?.title && photoCache[act.title]) return photoCache[act.title];
        const dbMatch = (cloudData.events || []).find(ev => ev.title === act?.title && ev.photoUrl);
        if (dbMatch?.photoUrl) return dbMatch.photoUrl;
    }
    const meta = REGIONS_META.find(r => r.id === stateObj.region) || REGIONS_META[0];
    return meta.coverFallback;
}

function buildTripEntryFromState(stateObj) {
    const code = (stateObj.tripCode || DEFAULT_SYNC_CODE).trim().toUpperCase();
    return {
        code,
        title: (stateObj.tripTitle || '日本專屬手札之旅').trim(),
        author: (stateObj.tripAuthor || '旅人手札').trim(),
        coverUrl: resolveBestCoverForState(stateObj),
        region: stateObj.region || 'kansai',
        startDate: stateObj.startDate || '2026-12-18',
        endDate: stateObj.endDate || '2026-12-21',
        updatedAt: new Date().toISOString(),
        stateSnapshot: JSON.parse(JSON.stringify(stateObj))
    };
}

function upsertCurrentTripIntoRegistry() {
    const entry = buildTripEntryFromState(appState);
    const idx = savedTripsList.findIndex(t => t.code === entry.code);
    if (idx >= 0) savedTripsList[idx] = entry;
    else savedTripsList.unshift(entry);
    saveTripsRegistry();
}

let lastHubTripsSyncAt = 0;

function setHubCloudSyncStatus(text, tone = 'neutral') {
    const el = document.getElementById('hub-cloud-sync-status');
    if (!el) return;
    el.textContent = text;
    if (tone === 'success') {
        el.className = 'inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full';
    } else if (tone === 'warn') {
        el.className = 'inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full';
    } else {
        el.className = 'inline-flex items-center gap-1 text-[11px] font-bold text-stone-500 bg-[#EFE9DC] px-2.5 py-1 rounded-full';
    }
}

function switchWorkspaceMode(screenMode) {
    currentViewScreen = screenMode;
    const hubEl = document.getElementById('trips-hub-view');
    const wsEl = document.getElementById('trip-workspace-view');
    const backBtn = document.getElementById('back-to-hub-btn');
    const expBtn = document.getElementById('export-header-btn');

    if (screenMode === 'hub') {
        hubEl?.classList.remove('hidden');
        wsEl?.classList.add('hidden');
        backBtn?.classList.add('hidden');
        expBtn?.classList.add('hidden');
        renderTripsHub();
        syncAllHubTripsFromGitHub(false);
        return;
    }

    hubEl?.classList.add('hidden');
    wsEl?.classList.remove('hidden');
    backBtn?.classList.remove('hidden');
    expBtn?.classList.remove('hidden');

    const isEdit = screenMode === 'edit';
    document.getElementById('fixed-trip-summary-bar')?.classList.toggle('hidden', isEdit);
    document.getElementById('section-one-setup')?.classList.toggle('hidden', !isEdit);
    document.getElementById('section-three-recommendations')?.classList.toggle('hidden', !isEdit);

    const modePill = document.getElementById('workspace-mode-pill');
    const editBtn = document.getElementById('btn-enter-edit-mode');
    if (modePill) {
        modePill.textContent = isEdit ? '✏️ 完整規劃編輯模式' : '📖 隨身行程與記帳模式';
        modePill.className = isEdit
            ? 'text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900'
            : 'text-xs font-bold px-2.5 py-1 rounded-full bg-matcha/15 text-matcha';
    }
    if (editBtn) {
        editBtn.classList.toggle('hidden', isEdit);
    }

    renderAll();
    if (isEdit) {
        setTimeout(() => { tryLoadExternalJapanSvg(); }, 40);
    }
}

function goToTripsHub() {
    upsertCurrentTripIntoRegistry();
    switchWorkspaceMode('hub');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function openTripFromHub(code, targetMode = 'view') {
    const target = savedTripsList.find(t => t.code === code);
    if (!target || !target.stateSnapshot) return;
    appState = JSON.parse(JSON.stringify(DEFAULT_APP_STATE));
    mergeAppStateSafely(target.stateSnapshot);
    appState.tripCode = target.code;
    userConfig.syncCode = target.code;
    syncAllDayHotelsToFixedExpenses();
    saveConfig();
    saveState();
    switchWorkspaceMode(targetMode);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function createNewTripAndEdit() {
    const newCode = generateNewTripCode();
    const fresh = JSON.parse(JSON.stringify(DEFAULT_APP_STATE));
    fresh.tripCode = newCode;
    fresh.tripTitle = '我的日本新旅程手札';
    fresh.tripAuthor = '旅人手札';
    fresh.coverUrl = '';
    fresh.activitiesByDay = { 1: [], 2: [], 3: [], 4: [] };
    fresh.expensesByDay = {};
    fresh.fixedExpenses = [];
    fresh.trashBin = [];

    appState = fresh;
    userConfig.syncCode = newCode;
    saveConfig();
    saveState();
    upsertCurrentTripIntoRegistry();
    switchWorkspaceMode('edit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function saveCurrentTripToHub() {
    upsertCurrentTripIntoRegistry();
    saveState();
    const code = (appState.tripCode || userConfig.syncCode || DEFAULT_SYNC_CODE).trim().toUpperCase();
    const autoSaveEl = document.getElementById('auto-save-status');

    if (userConfig.githubToken) {
        if (autoSaveEl) autoSaveEl.textContent = `⏳ 正在儲存並上傳 ${code} 至 GitHub...`;
        setHubCloudSyncStatus(`⏳ 正在上傳 ${code} 至 GitHub...`);
        const ok = await pushTripToGitHub(true);
        lastHubTripsSyncAt = Date.now();
        if (ok) {
            if (autoSaveEl) autoSaveEl.textContent = `☁️ 已儲存並上傳至 GitHub (${code})`;
            setHubCloudSyncStatus(`☁️ 已儲存並上傳至 GitHub (${code})`, 'success');
        } else {
            if (autoSaveEl) autoSaveEl.textContent = `⚠️ 已存本機，GitHub 上傳失敗 (${code})`;
            setHubCloudSyncStatus(`⚠️ 已存本機，${code} 上傳 GitHub 失敗`, 'warn');
        }
    } else {
        if (autoSaveEl) autoSaveEl.textContent = `💾 已存本機（未設定 GitHub Token，尚未上傳）`;
        setHubCloudSyncStatus(`💾 已存本機（未設定 GitHub Token，未上傳雲端）`, 'warn');
    }

    switchWorkspaceMode('hub');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function deleteSavedTripFromHub(e, code) {
    e.stopPropagation();
    savedTripsList = savedTripsList.filter(t => t.code !== code);
    saveTripsRegistry();
    renderTripsHub();
}

async function importTripByCodeFromHub() {
    const input = document.getElementById('hub-import-code-input');
    const code = (input?.value || '').trim().toUpperCase();
    if (!code) return;
    input.value = '';
    userConfig.syncCode = code;
    saveConfig();
    const ok = await pullTripFromGitHub(true);
    if (ok) {
        appState.tripCode = code;
        upsertCurrentTripIntoRegistry();
        renderTripsHub();
    } else {
        showHealthBanner(`⚠️ 雲端找不到代碼 ${code} 的行程檔案，請確認對方是否已按上傳同步。`);
    }
}

function copyCurrentTripShareCode() {
    const code = appState.tripCode || userConfig.syncCode || DEFAULT_SYNC_CODE;
    navigator.clipboard?.writeText(code);
    const statusEl = document.getElementById('auto-save-status');
    if (statusEl) statusEl.textContent = `📋 已複製分享代碼 ${code}`;
}

function handleTripMetaChange() {
    appState.tripTitle = document.getElementById('trip-title-input')?.value || '';
    appState.tripAuthor = document.getElementById('trip-author-input')?.value || '';
    appState.coverUrl = document.getElementById('trip-cover-input')?.value || '';
    saveState();
    upsertCurrentTripIntoRegistry();
}

function renderTripsHub() {
    const grid = document.getElementById('trips-polaroid-grid');
    if (!grid) return;

    const verBadge = document.getElementById('app-version-badge');
    if (verBadge) verBadge.textContent = APP_VERSION;
    const syncLabel = document.getElementById('header-sync-code-label');
    if (syncLabel && userConfig.syncCode) syncLabel.textContent = userConfig.syncCode;

    const rankColors = ['#B5654D', '#6D8B74', '#5B7C8D', '#A68A56', '#8E6C88'];
    const tapeColors = ['#D6B8B2', '#C5D1C8', '#B8C9D4', '#DDD0B8', '#CFC3D1'];
    const tilts = ['-1.2deg', '0.9deg', '-0.7deg', '1.1deg'];

    const cardsHtml = savedTripsList.map((trip, idx) => {
        const rankNum = String(idx + 1).padStart(2, '0');
        const rankColor = rankColors[idx % rankColors.length];
        const tapeColor = tapeColors[idx % tapeColors.length];
        const tilt = tilts[idx % tilts.length];
        const regMeta = REGIONS_META.find(r => r.id === trip.region) || REGIONS_META[0];
        const sDate = new Date((trip.startDate || '2026-12-18') + 'T00:00:00');
        const eDate = new Date((trip.endDate || '2026-12-21') + 'T00:00:00');
        const days = (!isNaN(sDate) && !isNaN(eDate)) ? Math.max(1, Math.round((eDate - sDate) / 86400000) + 1) : 4;
        const cover = trip.coverUrl || regMeta.coverFallback;
        const actCount = Object.values(trip.stateSnapshot?.activitiesByDay || {}).reduce((acc, arr) => acc + (arr?.length || 0), 0);

        return `
            <div onclick="openTripFromHub('${trip.code}', 'view')" style="transform: rotate(${tilt});" class="journal-polaroid relative rounded-2xl p-4 pt-5 cursor-pointer select-none flex flex-col justify-between group">
                <span aria-hidden="true" class="pointer-events-none absolute -top-8 left-3 font-serif text-6xl font-bold tracking-tighter opacity-15 select-none" style="color: ${rankColor};">${rankNum}</span>
                <span aria-hidden="true" class="washi-tape" style="background-color: ${tapeColor};"></span>

                <div class="space-y-3">
                    <div class="stamp-photo-frame">
                        <div class="relative w-full h-44 rounded-xl overflow-hidden bg-stone-200">
                            <img src="${cover}" alt="${trip.title}" onerror="this.src='${regMeta.coverFallback}'" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500">
                            <span class="absolute bottom-2 left-2 text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-black/65 text-white backdrop-blur-2xs">${trip.code}</span>
                        </div>
                    </div>

                    <div class="px-1 space-y-1">
                        <div class="text-[11px] font-mono font-bold tracking-widest uppercase" style="color: ${rankColor};">JOURNAL ${rankNum}</div>
                        <h3 class="font-serif font-bold text-lg text-[#2B2B2B] leading-snug line-clamp-2 group-hover:text-vermilion transition-colors">${trip.title}</h3>
                        <p class="text-xs text-stone-500">日本・${regMeta.name}・${days} 日</p>
                    </div>
                </div>

                <div class="px-1 pt-3 mt-3 border-t border-dashed border-[#DFD7C5] flex items-center justify-between text-xs text-stone-500">
                    <div class="flex items-center gap-1.5 truncate">
                        <span class="w-5 h-5 rounded-full bg-indigoJp/15 text-indigoJp font-bold text-[10px] flex items-center justify-center shrink-0">${(trip.author || '旅').slice(0, 1)}</span>
                        <span class="truncate font-medium text-stone-700">${trip.author || '旅人手札'}</span>
                    </div>
                    <div class="flex items-center gap-2 shrink-0">
                        <span class="text-[11px]">🧩 ${actCount} 站</span>
                        <button type="button" onclick="event.stopPropagation(); openTripFromHub('${trip.code}', 'edit')" title="編輯旅程設定" class="px-1.5 py-0.5 rounded bg-washi hover:bg-amber-100 text-stone-600 text-[11px] font-bold cursor-pointer">✏️</button>
                        ${savedTripsList.length > 1 ? `<button type="button" onclick="deleteSavedTripFromHub(event, '${trip.code}')" title="移除此手札" class="px-1.5 py-0.5 rounded hover:bg-red-50 text-stone-400 hover:text-vermilion text-[11px] font-bold cursor-pointer">✕</button>` : ''}
                    </div>
                </div>
            </div>
        `;
    }).join('');

    const addNewCardHtml = `
        <button type="button" onclick="createNewTripAndEdit()" class="min-h-[340px] rounded-2xl border-2 border-dashed border-[#C9BFA8] bg-[#FCF9F2]/60 hover:bg-[#FCF9F2] hover:border-vermilion/60 p-6 flex flex-col items-center justify-center gap-3 text-center transition-all cursor-pointer group">
            <span class="w-12 h-12 rounded-full bg-vermilion/10 group-hover:bg-vermilion text-vermilion group-hover:text-white flex items-center justify-center text-2xl font-bold transition-colors">＋</span>
            <div>
                <div class="font-serif font-bold text-base text-indigoJp group-hover:text-vermilion">新增一趟日本手札</div>
                <p class="text-xs text-stone-500 mt-1">自動產生專屬分享代碼<br>自由安排地圖、班機與景點拼圖</p>
            </div>
        </button>
    `;

    grid.innerHTML = cardsHtml + addNewCardHtml;
}

function renderFixedSummaryBar() {
    const regMeta = REGIONS_META.find(r => r.id === appState.region) || REGIONS_META[0];
    const days = getTotalDays();
    const out = appState.outboundFlight || { code: 'AK176', ...DEFAULT_FLIGHTS_DB.AK176 };
    const inc = appState.inboundFlight || { code: 'AK177', ...DEFAULT_FLIGHTS_DB.AK177 };
    const passes = cloudData.jrPasses || DEFAULT_JR_PASSES;
    const p1 = passes.find(p => p.id === appState.jrPassId);
    const cover = resolveBestCoverForState(appState);

    const thumbEl = document.getElementById('summary-cover-thumb');
    if (thumbEl && cover) {
        thumbEl.src = cover;
        thumbEl.classList.remove('hidden');
    }

    const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setTxt('workspace-trip-code', appState.tripCode || userConfig.syncCode || DEFAULT_SYNC_CODE);
    setTxt('summary-region-badge', regMeta.name);
    setTxt('summary-days-badge', `${days} 天 ${Math.max(0, days - 1)} 夜`);
    setTxt('summary-author-badge', `✍️ ${appState.tripAuthor || '旅人手札'}`);
    setTxt('summary-trip-title', appState.tripTitle || '日本專屬手札之旅');
    setTxt('summary-date-range', `📅 ${appState.startDate} ～ ${appState.endDate}（${appState.travelers || 2} 人同行）`);
    setTxt('summary-outbound-flight', `${out.code}・${out.airport} ${out.time} 抵達`);
    setTxt('summary-inbound-flight', `${inc.code}・${inc.airport} ${inc.time} 起飛`);
    setTxt('summary-pass-info', appState.drivingMode
        ? `🚗 自駕租車模式（${appState.travelers} 人共乘）`
        : (appState.useJrPass ? `🚄 ${p1?.name || 'JR PASS'}（Day ${appState.jrPassStartDay} 啟用）` : '🎫 單買車票 / IC 卡自由行'));
}

// =========================================================
// 讀取倉庫內 japan.svg（47 都道府縣自動 11 分區著色＋滿版裁切）
// =========================================================
const PREF_TO_REGION_11 = [
    'hokkaido',
    'tohoku','tohoku','tohoku','tohoku','tohoku','tohoku',
    'kanto','kanto','kanto','kanto','kanto','kanto','kanto',
    'hokuriku','hokuriku','hokuriku','hokuriku',
    'chubu','chubu','chubu','chubu','chubu','chubu',
    'kansai','kansai','kansai','kansai','kansai','kansai',
    'sanin','sanin',
    'sanyo','sanyo','sanyo',
    'shikoku','shikoku','shikoku','shikoku',
    'kyushu','kyushu','kyushu','kyushu','kyushu','kyushu','kyushu',
    'okinawa'
];

function classifySvgNodeToRegion(el, idx, totalCount, svgBox) {
    const rawAttr = `${el.id || ''} ${el.getAttribute('class') || ''} ${el.getAttribute('data-name') || ''} ${el.getAttribute('title') || ''}`.toLowerCase();
    if (/hokkaido|北海道/.test(rawAttr)) return 'hokkaido';
    if (/aomori|iwate|miyagi|akita|yamagata|fukushima|東北/.test(rawAttr)) return 'tohoku';
    if (/ibaraki|tochigi|gunma|saitama|chiba|tokyo|kanagawa|關東|関東/.test(rawAttr)) return 'kanto';
    if (/niigata|toyama|ishikawa|fukui|北陸/.test(rawAttr)) return 'hokuriku';
    if (/yamanashi|nagano|gifu|shizuoka|aichi|mie|中部/.test(rawAttr)) return 'chubu';
    if (/shiga|kyoto|osaka|hyogo|nara|wakayama|關西|関西|近畿/.test(rawAttr)) return 'kansai';
    if (/tottori|shimane|山陰/.test(rawAttr)) return 'sanin';
    if (/okayama|hiroshima|yamaguchi|山陽/.test(rawAttr)) return 'sanyo';
    if (/tokushima|kagawa|ehime|kochi|四國|四国/.test(rawAttr)) return 'shikoku';
    if (/fukuoka|saga|nagasaki|kumamoto|oita|miyazaki|kagoshima|九州/.test(rawAttr)) return 'kyushu';
    if (/okinawa|沖繩|沖縄/.test(rawAttr)) return 'okinawa';

    const jisMatch = rawAttr.match(/(?:pref|jp|p)[-_]?0?([1-9]|[1-3][0-9]|4[0-7])(?:\D|$)/);
    if (jisMatch) return PREF_TO_REGION_11[Number(jisMatch[1]) - 1] || 'kansai';
    if (totalCount === 47 && idx < 47) return PREF_TO_REGION_11[idx];

    try {
        const bb = el.getBBox();
        const nx = (bb.x + bb.width / 2 - svgBox.x) / (svgBox.width || 1);
        const ny = (bb.y + bb.height / 2 - svgBox.y) / (svgBox.height || 1);
        if (nx < 0.24 && ny > 0.72) return 'okinawa';
        if (nx > 0.72 && ny < 0.26) return 'hokkaido';
        if (nx > 0.64 && ny >= 0.26 && ny < 0.51) return 'tohoku';
        if (nx > 0.59 && ny >= 0.51 && ny < 0.65) return 'kanto';
        if (nx >= 0.48 && nx <= 0.64 && ny >= 0.45 && ny < 0.56) return 'hokuriku';
        if (nx >= 0.47 && nx <= 0.60 && ny >= 0.56 && ny < 0.69) return 'chubu';
        if (nx >= 0.37 && nx < 0.48 && ny >= 0.57 && ny < 0.72) return 'kansai';
        if (nx >= 0.23 && nx < 0.38 && ny >= 0.56 && ny < 0.635) return 'sanin';
        if (nx >= 0.22 && nx < 0.37 && ny >= 0.635 && ny < 0.69) return 'sanyo';
        if (nx >= 0.28 && nx < 0.40 && ny >= 0.69 && ny < 0.76) return 'shikoku';
        return 'kyushu';
    } catch (e) {
        return 'kansai';
    }
}

async function tryLoadExternalJapanSvg() {
    const host = document.getElementById('external-japan-svg-host');
    if (!host) return;
    const owner = (userConfig.githubUser || 'JHANSIANGJYUN').trim();
    const repo = (userConfig.githubRepo || 'travel-puzzle').trim();
    const candidateUrls = [
        `./japan.svg?t=${Date.now()}`,
        `https://raw.githubusercontent.com/${owner}/${repo}/main/japan.svg?t=${Date.now()}`
    ];

    for (const url of candidateUrls) {
        try {
            const resp = await fetch(url, { cache: 'no-store' });
            if (!resp.ok) continue;
            const svgText = await resp.text();
            if (!svgText.includes('<svg')) continue;

            host.innerHTML = svgText;
            const extSvg = host.querySelector('svg');
            if (!extSvg) continue;

            extSvg.classList.add('w-full', 'h-full');
            extSvg.removeAttribute('width');
            extSvg.removeAttribute('height');

            const origVb = extSvg.viewBox?.baseVal;
            const vb = (origVb && origVb.width > 0) ? origVb : { x: 0, y: 0, width: 1000, height: 1000 };
            const shapes = Array.from(extSvg.querySelectorAll('path, polygon'));
            const okinawaShapes = [];
            const mainlandGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');

            shapes.forEach((shape, idx) => {
                const parentReg = shape.closest('[data-map-region]');
                const regId = parentReg
                    ? parentReg.getAttribute('data-map-region')
                    : classifySvgNodeToRegion(shape, idx, shapes.length, vb);
                shape.setAttribute('data-map-region', regId);
                shape.style.cursor = 'pointer';
                shape.style.transition = 'fill 0.2s ease, filter 0.2s ease';
                shape.setAttribute('stroke', '#FFFFFF');
                shape.addEventListener('click', () => selectRegion(regId));
                if (regId === 'okinawa') {
                    okinawaShapes.push(shape);
                } else {
                    mainlandGroup.appendChild(shape);
                }
            });

            extSvg.innerHTML = '';
            extSvg.appendChild(mainlandGroup);

            let mBox = { x: 0, y: 0, width: 1000, height: 1000 };
            try {
                const b = mainlandGroup.getBBox();
                if (b.width > 0 && b.height > 0) mBox = b;
            } catch (e) {}

            const padX = mBox.width * 0.04;
            const padY = mBox.height * 0.04;
            const cropX = mBox.x - padX;
            const cropY = mBox.y - padY;
            const cropW = mBox.width + padX * 2;
            const cropH = mBox.height + padY * 2;
            extSvg.setAttribute('viewBox', `${cropX} ${cropY} ${cropW} ${cropH}`);
            extSvg.setAttribute('preserveAspectRatio', 'xMidYMid meet');

            mainlandGroup.querySelectorAll('path, polygon').forEach(s => {
                s.setAttribute('stroke-width', String(Math.max(0.4, cropW / 550)));
            });

            if (okinawaShapes.length > 0) {
                const ns = 'http://www.w3.org/2000/svg';
                const insetGroup = document.createElementNS(ns, 'g');
                const boxX = cropX + cropW * 0.02;
                const boxY = cropY + cropH * 0.03;
                const boxW = cropW * 0.25;
                const boxH = cropH * 0.22;

                const frameRect = document.createElementNS(ns, 'rect');
                frameRect.setAttribute('x', boxX);
                frameRect.setAttribute('y', boxY);
                frameRect.setAttribute('width', boxW);
                frameRect.setAttribute('height', boxH);
                frameRect.setAttribute('rx', String(cropW * 0.018));
                frameRect.setAttribute('fill', 'rgba(255,255,255,0.92)');
                frameRect.setAttribute('stroke', '#94A3B8');
                frameRect.setAttribute('stroke-width', String(cropW * 0.0022));
                frameRect.setAttribute('stroke-dasharray', `${cropW * 0.007} ${cropW * 0.007}`);
                frameRect.style.cursor = 'pointer';
                frameRect.addEventListener('click', () => selectRegion('okinawa'));
                insetGroup.appendChild(frameRect);

                const okiWrapper = document.createElementNS(ns, 'g');
                okinawaShapes.forEach(s => {
                    s.setAttribute('stroke-width', String(Math.max(0.3, cropW / 700)));
                    okiWrapper.appendChild(s);
                });
                insetGroup.appendChild(okiWrapper);
                extSvg.appendChild(insetGroup);

                try {
                    const okiBox = okiWrapper.getBBox();
                    if (okiBox.width > 0 && okiBox.height > 0) {
                        const scale = Math.min((boxW * 0.80) / okiBox.width, (boxH * 0.64) / okiBox.height);
                        const targetCx = boxX + boxW * 0.5;
                        const targetCy = boxY + boxH * 0.42;
                        const srcCx = okiBox.x + okiBox.width * 0.5;
                        const srcCy = okiBox.y + okiBox.height * 0.5;
                        okiWrapper.setAttribute('transform', `translate(${targetCx - srcCx * scale}, ${targetCy - srcCy * scale}) scale(${scale})`);
                    }
                } catch (e) {}

                const labelTxt = document.createElementNS(ns, 'text');
                labelTxt.setAttribute('x', boxX + boxW * 0.5);
                labelTxt.setAttribute('y', boxY + boxH * 0.89);
                labelTxt.setAttribute('text-anchor', 'middle');
                labelTxt.setAttribute('font-size', String(cropW * 0.025));
                labelTxt.setAttribute('font-weight', '700');
                labelTxt.setAttribute('fill', '#1E293B');
                labelTxt.style.cursor = 'pointer';
                labelTxt.textContent = '沖繩列島';
                labelTxt.addEventListener('click', () => selectRegion('okinawa'));
                insetGroup.appendChild(labelTxt);
            }

            renderRegionMapAndButtons();
            return;
        } catch (e) {}
    }
    host.innerHTML = '<span class="text-xs text-stone-500">⚠️ 尚未讀取到 japan.svg，請確認已上傳至倉庫根目錄</span>';
}

// =========================================================
// 時間、設定持久化與讀取倉庫 db.json
// =========================================================
function parseClockToMinutes(clockStr) {
    const m = String(clockStr || '09:00').match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return 540;
    return Math.min(23, Math.max(0, Number(m[1]))) * 60 + Math.min(59, Math.max(0, Number(m[2])));
}

function formatMinutesToClock(totalMins) {
    const normalized = ((Math.round(totalMins) % 1440) + 1440) % 1440;
    const hh = String(Math.floor(normalized / 60)).padStart(2, '0');
    const mm = String(normalized % 60).padStart(2, '0');
    return `${hh}:${mm}`;
}

function applyConfigObjectWithAliases(rawObj) {
    if (!rawObj || typeof rawObj !== 'object') return;
    if (rawObj.c) userConfig.syncCode = String(rawObj.c).trim().toUpperCase();
    if (rawObj.p) userConfig.githubToken = String(rawObj.p).trim();
    if (rawObj.m) userConfig.gmapsKey = String(rawObj.m).trim();
    if (rawObj.g) userConfig.geminiKey = String(rawObj.g).trim();
    if (rawObj.d) userConfig.cloudDbUrl = String(rawObj.d).trim();
    if (rawObj.syncCode) userConfig.syncCode = String(rawObj.syncCode).trim().toUpperCase();
    if (rawObj.githubToken) userConfig.githubToken = String(rawObj.githubToken).trim();
    if (rawObj.gmapsKey) userConfig.gmapsKey = String(rawObj.gmapsKey).trim();
    if (rawObj.geminiKey) userConfig.geminiKey = String(rawObj.geminiKey).trim();
    if (rawObj.cloudDbUrl) userConfig.cloudDbUrl = String(rawObj.cloudDbUrl).trim();
    if (rawObj.githubUser) userConfig.githubUser = String(rawObj.githubUser).trim();
    if (rawObj.githubRepo) userConfig.githubRepo = String(rawObj.githubRepo).trim();
}

function getTotalDays() {
    const s = new Date((appState.startDate || '2026-12-18') + 'T00:00:00');
    const e = new Date((appState.endDate || '2026-12-21') + 'T00:00:00');
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return 4;
    return Math.min(14, Math.max(1, Math.round((e - s) / 86400000) + 1));
}

function getDateLabelForDay(dayNum) {
    const base = new Date((appState.startDate || '2026-12-18') + 'T00:00:00');
    if (isNaN(base.getTime())) return `Day ${dayNum}`;
    base.setDate(base.getDate() + (dayNum - 1));
    const weekdays = ['日', '一', '二', '三', '四', '五', '六'];
    return `${base.getMonth() + 1}/${base.getDate()} (${weekdays[base.getDay()]})`;
}

function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
        upsertCurrentTripIntoRegistry();
        const statusEl = document.getElementById('auto-save-status');
        if (statusEl) statusEl.textContent = `☁️ 已儲存 (${new Date().toTimeString().slice(0, 5)})`;
    } catch (e) {}
}

function saveConfig() {
    try {
        localStorage.setItem(CONFIG_KEY, JSON.stringify(userConfig));
        if (userConfig.gmapsKey) localStorage.setItem('gmaps_api_key', userConfig.gmapsKey);
        if (userConfig.geminiKey) localStorage.setItem('gemini_api_key', userConfig.geminiKey);
        if (userConfig.githubToken) localStorage.setItem('github_token', userConfig.githubToken);
        if (userConfig.syncCode) localStorage.setItem('sync_code', userConfig.syncCode);
    } catch (e) {}
}

function loadSavedData() {
    try {
        const hash = window.location.hash || '';
        if (hash.startsWith('#setup=')) {
            const encodedPart = decodeURIComponent(hash.slice(7));
            let rawStr = '';
            try { rawStr = decodeURIComponent(atob(encodedPart)); } catch (_) { rawStr = atob(encodedPart); }
            applyConfigObjectWithAliases(JSON.parse(rawStr));
            saveConfig();
            history.replaceState(null, '', window.location.pathname + window.location.search);
        }

        for (const legacyKey of LEGACY_CONFIG_KEYS) {
            const legacyRaw = localStorage.getItem(legacyKey);
            if (legacyRaw) applyConfigObjectWithAliases(JSON.parse(legacyRaw));
        }

        const savedCfg = JSON.parse(localStorage.getItem(CONFIG_KEY) || '{}');
        applyConfigObjectWithAliases(savedCfg);

        if (!userConfig.gmapsKey) userConfig.gmapsKey = localStorage.getItem('gmaps_api_key') || '';
        if (!userConfig.geminiKey) userConfig.geminiKey = localStorage.getItem('gemini_api_key') || '';
        if (!userConfig.githubToken) userConfig.githubToken = localStorage.getItem('github_token') || '';
        if (!userConfig.syncCode) userConfig.syncCode = localStorage.getItem('sync_code') || DEFAULT_SYNC_CODE;
        if (!userConfig.githubUser) userConfig.githubUser = 'JHANSIANGJYUN';
        if (!userConfig.githubRepo) userConfig.githubRepo = 'travel-puzzle';
        if (!userConfig.cloudDbUrl) userConfig.cloudDbUrl = `https://raw.githubusercontent.com/${userConfig.githubUser}/${userConfig.githubRepo}/main/db.json`;
        saveConfig();

        const savedState = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (savedState && typeof savedState === 'object') {
            mergeAppStateSafely(savedState);
        }
        loadPersistentGmapsCache();
        loadSavedTripsRegistry();
    } catch (e) {}
}

function normalizeDbEvent(ev, idx) {
    const cat = String(ev.category || ev.tag || '經典景點');
    const isEventType = ev.type === 'event' || /(祭典|光影|花火|賞花|紅葉|點燈)/.test(cat);
    const title = String(ev.title || '').trim();
    const img = String(ev.imageUrl || ev.photoUrl || '').trim();
    if (title && img) photoCache[title] = img;
    return {
        id: ev.id || `db-ev-${idx}`,
        region: String(ev.region || 'kansai').toLowerCase(),
        type: isEventType ? 'event' : 'spot',
        months: Array.isArray(ev.months) && ev.months.length ? ev.months : [1,2,3,4,5,6,7,8,9,10,11,12],
        tag: cat,
        periodText: String(ev.dateLabel || ev.periodText || '四季皆宜'),
        location: String(ev.location || ''),
        title,
        duration: Number(ev.duration || 90),
        note: String(ev.desc || ev.note || ''),
        isIndoor: Boolean(ev.isIndoor),
        wikiJa: String(ev.wikiJa || ''),
        photoUrl: img
    };
}

async function syncCloudDatabase() {
    const badge = document.getElementById('cloud-db-version-badge');
    const modalStatus = document.getElementById('modal-cloud-db-status');
    const candidateUrls = [
        `./db.json?t=${Date.now()}`,
        (userConfig.cloudDbUrl || '').trim()
    ].filter(Boolean);

    for (const rawUrl of candidateUrls) {
        try {
            const sep = rawUrl.includes('?') ? '&' : '?';
            const resp = await fetch(`${rawUrl}${sep}v=${Date.now()}`, { cache: 'no-store' });
            if (!resp.ok) continue;
            const data = await resp.json();
            if (!data || typeof data !== 'object') continue;

            if (Array.isArray(data.jrPasses) && data.jrPasses.length > 0) cloudData.jrPasses = data.jrPasses;
            if (data.flights && typeof data.flights === 'object') cloudData.flights = { ...DEFAULT_FLIGHTS_DB, ...data.flights };
            if (Array.isArray(data.events)) cloudData.events = data.events.map((ev, i) => normalizeDbEvent(ev, i)).filter(e => e.title);
            if (Array.isArray(data.stations) && data.stations.length > 0) cloudData.stations = data.stations;
            cloudData.updatedAt = data.updatedAt || '';

            const shortDate = cloudData.updatedAt ? cloudData.updatedAt.slice(0, 10) : '已連線';
            if (badge) badge.textContent = `🌐 db.json (${cloudData.events.length}筆・${shortDate})`;
            if (modalStatus) modalStatus.textContent = `🟢 已同步 (${cloudData.updatedAt || '最新'})`;
            if (currentViewScreen === 'hub') renderTripsHub();
            else renderAll();
            return;
        } catch (e) {}
    }

    if (badge) badge.textContent = '🌐 db.json 離線模式';
}

// =========================================================
// 表單控制與地圖渲染
// =========================================================
function handleDateRangeChange(which) {
    const sVal = document.getElementById('start-date')?.value || appState.startDate;
    const eVal = document.getElementById('end-date')?.value || appState.endDate;
    appState.startDate = sVal;
    appState.endDate = eVal < sVal ? sVal : eVal;
    saveState();
    renderAll();
}

function handleTravelerCountChange(val) {
    appState.travelers = Math.max(1, Number(val) || 2);
    appState.jrPassCostOverrideJpy = null;
    if (appState.travelers < 3) appState.drivingMode = false;
    saveState();
    renderAll();
}

function toggleDrivingMode(checked) {
    appState.drivingMode = Boolean(checked);
    appState.routeCache = {};
    saveState();
    renderAll();
}

function handleRentalCostChange() {
    appState.rentalCost = Math.max(0, Number(document.getElementById('rental-car-cost')?.value || 0));
    appState.tollFuelCost = Math.max(0, Number(document.getElementById('rental-toll-fuel')?.value || 0));
    saveState();
    renderAll();
}

function toggleJrPass(checked) {
    appState.useJrPass = Boolean(checked);
    saveState();
    renderAll();
}

function toggleSecondJrPass(checked) {
    appState.useSecondJrPass = Boolean(checked);
    appState.jrPassCostOverrideJpy = null;
    saveState();
    renderAll();
}

function handleJrPassConfigChange() {
    appState.jrPassId = document.getElementById('jr-pass-select')?.value || appState.jrPassId;
    appState.jrPassStartDay = Number(document.getElementById('jr-pass-start-day')?.value || 1);
    appState.jrPassId2 = document.getElementById('jr-pass-select-2')?.value || appState.jrPassId2;
    appState.jrPassStartDay2 = Number(document.getElementById('jr-pass-start-day-2')?.value || 1);
    appState.jrPassCostOverrideJpy = null;
    saveState();
    renderAll();
}

function updateDayStartTime(val) {
    if (!val) return;
    appState.dayStartTimes[appState.activeDay || 1] = val;
    saveState();
    renderTimeline();
}

function saveDayHotel(val) {
    const d = appState.activeDay || 1;
    const hotelName = String(val || '').trim();
    appState.dayHotels[d] = hotelName;
    syncHotelToFixedExpense(d, hotelName, true);
    saveState();
    renderAll();
}

function toggleDropLuggageFirst(checked) {
    const d = appState.activeDay || 1;
    appState.dropLuggageFirst[d] = Boolean(checked);
    saveState();
    renderTimeline();
}

function handleManualDaySwap() {
    const d1 = appState.activeDay || 1;
    const d2 = Number(document.getElementById('swap-target-day')?.value || 0);
    if (!d2 || d1 === d2) return;
    const tmp = appState.activitiesByDay[d1] || [];
    appState.activitiesByDay[d1] = appState.activitiesByDay[d2] || [];
    appState.activitiesByDay[d2] = tmp;
    saveState();
    renderAll();
}

function getLocalTodayKey() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function getCachedJpyRate() {
    try {
        const raw = localStorage.getItem(JPY_RATE_CACHE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (parsed && Number(parsed.rate) > 0 && parsed.dateKey) {
            return parsed;
        }
    } catch (e) {
        // 忽略損壞的快取資料
    }
    return null;
}

function formatRateTime(isoStr) {
    if (!isoStr) return '';
    const dt = new Date(isoStr);
    if (Number.isNaN(dt.getTime())) return '';
    return dt.toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function renderJpyRateStatus(customMsg = '') {
    const statusEl = document.getElementById('jpy-rate-status');
    if (!statusEl) return;
    if (customMsg) {
        statusEl.textContent = customMsg;
        return;
    }
    const cached = getCachedJpyRate();
    if (cached) {
        const timeStr = formatRateTime(cached.updatedAt);
        statusEl.textContent = `快取：${cached.dateKey}${timeStr ? ` ${timeStr}` : ''}`;
    } else {
        statusEl.textContent = '預設匯率';
    }
}

function updateJpyRate(val) {
    const num = Number(val);
    if (num > 0) {
        appState.jpyRate = num;
        const rInput = document.getElementById('jpy-rate-input');
        if (rInput) rInput.value = String(num);
        saveState();
        renderExpenseSummary();
    }
}

async function fetchLatestJpyRate() {
    const btn = document.getElementById('refresh-jpy-rate-btn');
    const todayKey = getLocalTodayKey();
    const cached = getCachedJpyRate();

    // 同一天內已快取則不重複打 API
    if (cached && cached.dateKey === todayKey && Number(cached.rate) > 0) {
        updateJpyRate(cached.rate);
        const timeStr = formatRateTime(cached.updatedAt);
        renderJpyRateStatus(`✅ 今日已快取 (${timeStr || todayKey})`);
        return;
    }

    if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ 更新中...';
    }
    renderJpyRateStatus('正在取得最新匯率...');

    try {
        const resp = await fetch('https://open.er-api.com/v6/latest/JPY');
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const data = await resp.json();
        const rawRate = Number(data?.rates?.TWD || 0);
        if (!(rawRate > 0)) throw new Error('無效的 TWD 匯率資料');

        const latestRate = Number(rawRate.toFixed(4));
        const nowIso = new Date().toISOString();
        localStorage.setItem(JPY_RATE_CACHE_KEY, JSON.stringify({
            rate: latestRate,
            dateKey: todayKey,
            updatedAt: nowIso
        }));

        updateJpyRate(latestRate);
        const timeStr = formatRateTime(nowIso);
        renderJpyRateStatus(`✅ 已更新 (${timeStr || todayKey})`);
    } catch (err) {
        console.warn('更新日圓匯率失敗:', err);
        renderJpyRateStatus('⚠️ 更新失敗，維持目前匯率');
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = '🔄 更新日圓匯率';
        }
    }
}

function selectRegion(regionId) {
    if (!REGIONS_META.some(r => r.id === regionId)) return;
    appState.region = regionId;
    appState.extraRegions = (appState.extraRegions || []).filter(r => r !== regionId);
    const meta = REGIONS_META.find(r => r.id === regionId);
    if (meta && !appState.dayHotels[1]) appState.dayHotels[1] = meta.defaultHotel;
    saveState();
    renderAll();
}

function toggleExtraRegion(regionId) {
    if (regionId === appState.region) return;
    const list = new Set(appState.extraRegions || []);
    if (list.has(regionId)) list.delete(regionId);
    else list.add(regionId);
    appState.extraRegions = Array.from(list);
    saveState();
    renderAll();
}

function renderRegionMapAndButtons() {
    const activeReg = appState.region || 'kansai';
    const extras = new Set(appState.extraRegions || []);
    const meta = REGIONS_META.find(r => r.id === activeReg) || REGIONS_META[0];

    const descEl = document.getElementById('region-desc-text');
    if (descEl) descEl.textContent = meta.desc;

    const BASE_REGION_COLORS = {
        hokkaido: '#7BA3C7', tohoku: '#8BB3D6', kanto: '#B6D0E8',
        hokuriku: '#C78A52', chubu: '#D6A168', kansai: '#DFCA68',
        sanin: '#CE8FA0', sanyo: '#BC7488', shikoku: '#DFD88A',
        kyushu: '#C97B8E', okinawa: '#E07A5F'
    };

    document.querySelectorAll('#external-japan-svg-host [data-map-region]').forEach(shape => {
        const rid = shape.getAttribute('data-map-region');
        const isMain = rid === activeReg;
        const isExtra = extras.has(rid);
        const fill = isMain ? '#D94E34' : (isExtra ? '#4A7C59' : (BASE_REGION_COLORS[rid] || '#94A3B8'));
        shape.style.fill = fill;
        shape.setAttribute('fill', fill);
        shape.style.filter = isMain ? 'drop-shadow(0 0 6px rgba(217,78,52,0.75))' : (isExtra ? 'drop-shadow(0 0 5px rgba(74,124,89,0.65))' : 'none');
    });

    const selectorEl = document.getElementById('region-selector');
    if (selectorEl) {
        selectorEl.innerHTML = REGIONS_META.map(r => {
            const active = r.id === activeReg;
            return `<button type="button" onclick="selectRegion('${r.id}')" class="px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${active ? 'bg-vermilion text-white shadow-2xs' : 'bg-washi hover:bg-stone-200 text-stone-700'}">${r.name}</button>`;
        }).join('');
    }

    const multiEl = document.getElementById('multi-region-container');
    if (multiEl) {
        multiEl.innerHTML = REGIONS_META.filter(r => r.id !== activeReg).map(r => {
            const checked = extras.has(r.id);
            return `<button type="button" onclick="toggleExtraRegion('${r.id}')" class="px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${checked ? 'bg-matcha text-white border-matcha' : 'bg-white hover:bg-emerald-50 text-stone-600 border-stone-200'}">${checked ? '✓ ' : '+ '}${r.name}</button>`;
        }).join('');
    }
}

async function lookupFlights() {
    const outCode = (document.getElementById('outbound-flight-input')?.value || '').trim().toUpperCase();
    const inCode = (document.getElementById('inbound-flight-input')?.value || '').trim().toUpperCase();
    const db = cloudData.flights || DEFAULT_FLIGHTS_DB;

    if (outCode) {
        if (db[outCode]) {
            appState.outboundFlight = { code: outCode, ...db[outCode] };
            appState.dayStartTimes[1] = formatMinutesToClock(parseClockToMinutes(db[outCode].time) + 45);
        } else {
            appState.outboundFlight = { code: outCode, airline: '自訂航班', airport: '日本入境機場', terminal: 'T1', time: '12:00', aircraft: '' };
        }
    }
    if (inCode) {
        if (db[inCode]) {
            appState.inboundFlight = { code: inCode, ...db[inCode] };
        } else {
            appState.inboundFlight = { code: inCode, airline: '自訂航班', airport: '日本離境機場', terminal: 'T1', time: '18:00', aircraft: '' };
        }
    }
    saveState();
    renderAll();
}

function renderFlightBanner() {
    const banner = document.getElementById('flight-result-banner');
    if (!banner) return;
    const out = appState.outboundFlight || { code: 'AK176', ...DEFAULT_FLIGHTS_DB.AK176 };
    const inc = appState.inboundFlight || { code: 'AK177', ...DEFAULT_FLIGHTS_DB.AK177 };
    banner.innerHTML = `
        <div class="bg-white px-3 py-2 rounded-lg border border-stone-200 flex items-center justify-between text-xs">
            <span>🛫 <strong>去程 ${out.code}</strong>（${out.airline || ''}）</span>
            <span class="font-mono font-bold text-indigoJp">${out.airport} ${out.time} 抵達</span>
        </div>
        <div class="bg-white px-3 py-2 rounded-lg border border-stone-200 flex items-center justify-between text-xs">
            <span>🛬 <strong>回程 ${inc.code}</strong>（${inc.airline || ''}）</span>
            <span class="font-mono font-bold text-vermilion">${inc.airport} ${inc.time} 起飛</span>
        </div>
    `;
}

function isPassActiveOnDay(dayNum) {
    if (!appState.useJrPass || appState.drivingMode) return false;
    const passes = cloudData.jrPasses || DEFAULT_JR_PASSES;
    const p1 = passes.find(p => p.id === appState.jrPassId);
    const s1 = Number(appState.jrPassStartDay || 1);
    const active1 = p1 && dayNum >= s1 && dayNum < s1 + (p1.days || 1);
    const p2 = appState.useSecondJrPass ? passes.find(p => p.id === appState.jrPassId2) : null;
    const s2 = Number(appState.jrPassStartDay2 || 1);
    const active2 = p2 && dayNum >= s2 && dayNum < s2 + (p2.days || 1);
    return Boolean(active1 || active2);
}

function renderJrPassAndDrivingSection() {
    const travelers = Number(appState.travelers || 2);
    const totalDays = getTotalDays();
    const driveToggle = document.getElementById('driving-mode-toggle');
    const driveInputs = document.getElementById('driving-cost-inputs');
    const driveBox = document.getElementById('driving-vs-jr-box');
    const lockHint = document.getElementById('driving-lock-hint');

    if (driveToggle) {
        driveToggle.disabled = travelers < 3;
        if (travelers < 3 && appState.drivingMode) appState.drivingMode = false;
        driveToggle.checked = !!appState.drivingMode;
    }
    if (lockHint) {
        lockHint.textContent = travelers >= 3
            ? `✅ 目前 ${travelers} 人同行已解鎖自駕模式，可切換比較租車與 PASS 總花費`
            : `🔒 需 3 人以上同行才會解鎖自駕模式（目前 ${travelers} 人）`;
    }
    if (driveInputs) {
        driveInputs.classList.toggle('hidden', !appState.drivingMode);
        driveInputs.classList.toggle('grid', !!appState.drivingMode);
    }

    const useJrCheck = document.getElementById('use-jr-pass');
    const jrPanel = document.getElementById('jr-pass-config-panel');
    if (useJrCheck) useJrCheck.checked = !!appState.useJrPass;
    if (jrPanel) jrPanel.classList.toggle('hidden', !appState.useJrPass || appState.drivingMode);

    const passes = cloudData.jrPasses || DEFAULT_JR_PASSES;
    const sel1 = document.getElementById('jr-pass-select');
    const sel2 = document.getElementById('jr-pass-select-2');
    const day1Sel = document.getElementById('jr-pass-start-day');
    const day2Sel = document.getElementById('jr-pass-start-day-2');

    const passOptions = passes.map(p => `<option value="${p.id}">${p.name} - ¥${p.priceJpy.toLocaleString()}</option>`).join('');
    const dayOptions = Array.from({ length: totalDays }, (_, i) => i + 1).map(d => `<option value="${d}">Day ${d} 啟用</option>`).join('');

    if (sel1) { sel1.innerHTML = passOptions; sel1.value = appState.jrPassId; }
    if (sel2) { sel2.innerHTML = passOptions; sel2.value = appState.jrPassId2; }
    if (day1Sel) { day1Sel.innerHTML = dayOptions; day1Sel.value = String(appState.jrPassStartDay || 1); }
    if (day2Sel) { day2Sel.innerHTML = dayOptions; day2Sel.value = String(appState.jrPassStartDay2 || 1); }

    const secCheck = document.getElementById('use-second-jr-pass');
    const secBox = document.getElementById('second-jr-pass-box');
    if (secCheck) secCheck.checked = !!appState.useSecondJrPass;
    if (secBox) {
        secBox.classList.toggle('hidden', !appState.useSecondJrPass);
        secBox.classList.toggle('grid', !!appState.useSecondJrPass);
    }

    const p1 = passes.find(p => p.id === appState.jrPassId) || passes[0];
    const p2 = appState.useSecondJrPass ? passes.find(p => p.id === appState.jrPassId2) : null;
    const totalPassJpy = ((p1?.priceJpy || 0) + (p2?.priceJpy || 0)) * travelers;

    const activeDays = [];
    for (let d = 1; d <= totalDays; d++) {
        if (isPassActiveOnDay(d)) activeDays.push(`Day ${d}`);
    }
    const bannerEl = document.getElementById('jr-pass-active-days-banner');
    if (bannerEl) {
        bannerEl.textContent = activeDays.length
            ? `📅 生效日：${activeDays.join('、')}（全員 ${travelers} 人票券總計 ¥${totalPassJpy.toLocaleString()}）`
            : '⚠️ 目前設定天數未涵蓋任何行程日';
    }

    const compEl = document.getElementById('jr-cost-comparison-box');
    if (compEl) {
        compEl.innerHTML = `<strong>票券試算：</strong>每人 ¥${((p1?.priceJpy || 0) + (p2?.priceJpy || 0)).toLocaleString()}，${travelers} 人共 <strong>¥${totalPassJpy.toLocaleString()}</strong>（時間軸於生效日優先排入 JR 特急／新快速路線）。`;
    }

    if (driveBox) {
        driveBox.classList.toggle('hidden', !appState.drivingMode);
        const driveTotal = Number(appState.rentalCost || 0) + Number(appState.tollFuelCost || 0);
        driveBox.innerHTML = `🚗 <strong>自駕總計 ¥${driveTotal.toLocaleString()}</strong>（人均 ¥${Math.round(driveTotal / travelers).toLocaleString()}） vs 全員 JR PASS ¥${totalPassJpy.toLocaleString()}`;
    }
}

// =========================================================
// 距離、詳細轉乘建議、預估車資與 JR PASS 折抵計算
// =========================================================
function findStationCoord(placeName) {
    const clean = String(placeName || '').trim();
    if (!clean) return null;
    const stations = [...(cloudData.stations || []), ...CORE_HUB_STATIONS];
    for (const st of stations) {
        if (clean.includes(st.name) || st.name.includes(clean)) return st;
        if (Array.isArray(st.aliases) && st.aliases.some(a => clean.includes(a))) return st;
    }
    return null;
}

function calcHaversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function buildSmartFareAndRouteInfo(fromPlace, toPlace, railKm, mins, passActive, isDrive) {
    if (isDrive) {
        const toll = railKm > 15 ? Math.round((railKm * 28) / 10) * 10 : 0;
        return {
            modeBadge: `🚗 自駕導航直達最快（約 ${Math.round(railKm)} km）`,
            detailText: `自駕點對點直達約 ${mins} 分（省去車站轉乘與步行）`,
            fareText: toll > 0 ? `預估過路費約 ¥${toll.toLocaleString()}（自駕模式）` : '市區一般道路免過路費（自駕模式）',
            jrCovered: false
        };
    }

    const f = String(fromPlace || '');
    const t = String(toPlace || '');
    const pair = `${f}|${t}`;

    if (/關西|KIX/.test(pair) && /難波|心齋橋|道頓堀/.test(pair)) {
        return {
            modeBadge: '🚆 南海電鐵特急 Rapi:t / 空港急行直達最快',
            detailText: `南海空港線一班車直達難波加兩端步行約 ${mins} 分（若改搭 JR 需在天王寺/新今宮轉乘約 ${mins + 12} 分）`,
            fareText: passActive
                ? '原價車資 ¥970（南海電鐵需自付／若改搭 JR 關空快速可用 PASS 折抵）'
                : '原價車資 ¥970（南海空港急行／特急 Rapi:t ¥1,490）',
            jrCovered: false
        };
    }

    if (/關西|KIX/.test(pair) && /新大阪|京都|天王寺/.test(pair)) {
        return {
            modeBadge: '🚄 JR 特急 HARUKA 直達最快',
            detailText: `JR 關西機場特快 HARUKA 直達加兩端步行約 ${mins} 分`,
            fareText: passActive ? '原價車資 ¥2,200（持 JR PASS 可全額折抵）' : '原價車資 ¥2,200（單買車票）',
            jrCovered: true
        };
    }

    if (/難波|心齋橋|道頓堀/.test(pair) && /新大阪|梅田|大阪/.test(pair)) {
        return {
            modeBadge: '🚇 地鐵御堂筋線直達最快（亦可搭 JR 轉乘）',
            detailText: `地鐵一班車直達加兩端步行約 ${mins} 分（若改搭 JR 轉乘約需 ${mins + 8} 分）`,
            fareText: passActive
                ? '原價車資 ¥290（地鐵需自付／若改搭 JR 轉乘可用 PASS）'
                : '原價車資 ¥290（ICOCA / 地鐵單程票）',
            jrCovered: false
        };
    }

    if (/新大阪|大阪/.test(pair) && /三ノ宮|神戶|元町|布引香草園/.test(pair)) {
        return {
            modeBadge: '🚄 JR 神戶線新快速直達',
            detailText: `JR 新快速直達神戶三宮/元町，含兩端步行約 ${mins} 分`,
            fareText: passActive ? '原價車資 ¥420（持 JR PASS 可全額折抵）' : '原價車資 ¥420（單買車票）',
            jrCovered: true
        };
    }

    if (/新大阪|大阪/.test(pair) && /京都|稲荷|伏見|嵐山/.test(pair)) {
        return {
            modeBadge: '🚄 JR 京都線新快速直達最快',
            detailText: `JR 新快速直達京都車站（轉乘奈良線/嵯峨野線），含兩端步行約 ${mins} 分`,
            fareText: passActive ? '原價車資 ¥580（持 JR PASS 可全額折抵）' : '原價車資 ¥580（單買車票）',
            jrCovered: true
        };
    }

    if (railKm < 2.2) {
        return {
            modeBadge: '🚶 步行散策直達最快',
            detailText: `沿途步行前往約 ${mins} 分（距離約 ${railKm.toFixed(1)} km）`,
            fareText: '步行免費 ¥0',
            jrCovered: false
        };
    }

    if (railKm <= 16) {
        const estFare = Math.max(210, Math.round((190 + railKm * 14) / 10) * 10);
        return {
            modeBadge: passActive ? '🚃 JR 在來線／地鐵轉乘' : '🚇 地鐵／私鐵直達最快',
            detailText: `市區電車轉乘含兩端進出站步行約 ${mins} 分（約 ${railKm.toFixed(1)} km）`,
            fareText: passActive
                ? `原價車資 ¥${estFare}（JR 路段可用 PASS 折抵／私鐵地鐵需自付）`
                : `原價車資 ¥${estFare}（IC 卡／單程票）`,
            jrCovered: passActive
        };
    }

    const estJrFare = Math.max(420, Math.round((240 + railKm * 16.5) / 10) * 10);
    return {
        modeBadge: passActive ? `🚄 JR 新快速／特急直達（約 ${Math.round(railKm)} km）` : `🚆 鐵道新快速／特急（約 ${Math.round(railKm)} km）`,
        detailText: `搭乘 JR 幹線列車含兩端步行轉乘約 ${mins} 分`,
        fareText: passActive
            ? `原價車資 ¥${estJrFare.toLocaleString()}（持 JR PASS 可全額折抵）`
            : `原價車資 ¥${estJrFare.toLocaleString()}（單買車票）`,
        jrCovered: true
    };
}

const REGION_CENTER_COORDS = {
    kansai: { latitude: 34.6937, longitude: 135.5023 },
    kanto: { latitude: 35.6762, longitude: 139.6503 },
    hokkaido: { latitude: 43.0618, longitude: 141.3545 },
    tohoku: { latitude: 38.2682, longitude: 140.8694 },
    hokuriku: { latitude: 36.5613, longitude: 136.6562 },
    chubu: { latitude: 35.1815, longitude: 136.9066 },
    sanin: { latitude: 35.4681, longitude: 133.0484 },
    sanyo: { latitude: 34.3853, longitude: 132.4553 },
    shikoku: { latitude: 34.3428, longitude: 134.0466 },
    kyushu: { latitude: 33.5902, longitude: 130.4017 },
    okinawa: { latitude: 26.2124, longitude: 127.6809 }
};

function buildTransitCacheKey(fromPlace, toPlace, isDrive, passActive) {
    const modeTag = isDrive ? 'DRIVE' : (passActive ? 'TRANSIT_JR' : 'TRANSIT_STD');
    return `${modeTag}|${fromPlace}|${toPlace}`;
}

function estimateTransitSegment(fromPlace, toPlace, dayNum, cursorMins = 570) {
    const manualKey = `${dayNum}|${fromPlace}|${toPlace}`;
    const passActive = isPassActiveOnDay(dayNum);
    const isDrive = Boolean(appState.drivingMode);

    if (!fromPlace || !toPlace || fromPlace === toPlace) {
        return {
            minutes: Number(appState.manualTransitMinutes[manualKey] || 10),
            modeBadge: '🚶 步行／站內轉乘',
            detailText: '同區域短距離步行移動約 10 分',
            fareText: '步行免費 ¥0'
        };
    }

    const cacheKey = buildTransitCacheKey(fromPlace, toPlace, isDrive, passActive);
    if (appState.routeCache && appState.routeCache[cacheKey]) {
        const cached = appState.routeCache[cacheKey];
        const finalMins = Number(appState.manualTransitMinutes[manualKey] || cached.minutes);
        return {
            minutes: finalMins,
            modeBadge: cached.modeBadge || '🚆 大眾運輸路線',
            detailText: cached.detailText || `含兩端步行轉乘約 ${finalMins} 分`,
            fareText: cached.fareText || (passActive ? '持 JR PASS 依路線折抵' : '依實際搭乘路線計費')
        };
    }

    if (userConfig.gmapsKey && !window._pendingRoutes?.[cacheKey]) {
        window._pendingRoutes = window._pendingRoutes || {};
        window._pendingRoutes[cacheKey] = true;
        fetchGoogleRouteEstimate(fromPlace, toPlace, cacheKey, dayNum, cursorMins);
    }

    const s1 = findStationCoord(fromPlace);
    const s2 = findStationCoord(toPlace);
    let railKm = 12;
    let calcMins = isDrive ? 32 : 38;

    if (s1 && s2) {
        railKm = s1.name === s2.name ? 1.2 : calcHaversineKm(s1.lat, s1.lng, s2.lat, s2.lng) * 1.22;
        const doorBuffer = (fromPlace.trim() !== s1.name ? 11 : 0) + (toPlace.trim() !== s2.name ? 11 : 0);
        if (isDrive) {
            calcMins = Math.max(15, Math.round((railKm / 42) * 60 + 10));
        } else if (railKm < 2.2) {
            calcMins = Math.max(10, Math.round(railKm * 13));
        } else if (railKm <= 18) {
            calcMins = Math.max(20, Math.round((railKm / 28) * 60 + 5 + doorBuffer));
        } else {
            const speed = railKm > 120 ? 175 : 95;
            calcMins = Math.max(28, Math.round((railKm / speed) * 60 + 10 + doorBuffer));
        }
    }

    const finalMins = Number(appState.manualTransitMinutes[manualKey] || calcMins);
    const info = buildSmartFareAndRouteInfo(fromPlace, toPlace, railKm, finalMins, passActive, isDrive);
    return {
        minutes: finalMins,
        modeBadge: info.modeBadge,
        detailText: info.detailText,
        fareText: info.fareText
    };
}

async function resolvePlaceLocation(apiKey, placeQuery) {
    const cleanKey = String(placeQuery || '').trim();
    const regionKey = `${appState.region || 'kansai'}::${cleanKey}`;
    const cached = persistentGmapsCache.places[regionKey] || persistentGmapsCache.places[cleanKey];
    if (cached && (Date.now() - cached.ts) < GMAPS_CACHE_TTL_MS && typeof cached.lat === 'number') {
        return { latLng: { latitude: cached.lat, longitude: cached.lng } };
    }

    if (pendingLocationQueries[regionKey]) {
        return pendingLocationQueries[regionKey];
    }

    const center = REGION_CENTER_COORDS[appState.region || 'kansai'] || REGION_CENTER_COORDS.kansai;

    pendingLocationQueries[regionKey] = (async () => {
        try {
            const resp = await fetch('https://places.googleapis.com/v1/places:searchText', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Goog-Api-Key': apiKey,
                    'X-Goog-FieldMask': 'places.location,places.displayName'
                },
                body: JSON.stringify({
                    textQuery: `${cleanKey} 日本`,
                    languageCode: 'zh-TW',
                    maxResultCount: 1,
                    locationBias: {
                        circle: {
                            center,
                            radius: 80000
                        }
                    }
                })
            });
            const data = await resp.json();
            const loc = data?.places?.[0]?.location;
            if (loc && typeof loc.latitude === 'number' && typeof loc.longitude === 'number') {
                persistentGmapsCache.places[regionKey] = { lat: loc.latitude, lng: loc.longitude, ts: Date.now() };
                savePersistentGmapsCache();
                updateGmapsCacheStatsBadge();
                return { latLng: { latitude: loc.latitude, longitude: loc.longitude } };
            }
            return { address: `${cleanKey} 日本` };
        } finally {
            delete pendingLocationQueries[regionKey];
        }
    })();

    return pendingLocationQueries[regionKey];
}

function buildFutureTokyoDepartureIso(dayNum, cursorMins = 570) {
    const baseStr = appState.startDate || '2026-12-18';
    const baseDate = new Date(`${baseStr}T00:00:00+09:00`);
    const safeDay = Math.max(1, Number(dayNum || 1));
    const safeMins = Math.max(0, Math.min(23 * 60 + 50, Math.round(Number(cursorMins || 570))));
    const targetMs = (Number.isNaN(baseDate.getTime()) ? Date.now() : baseDate.getTime())
        + (safeDay - 1) * 86400000
        + safeMins * 60000;

    // Google Routes API departureTime 必須為未來時間；若出發日已過則順延整週保持相同星期幾與日本時段
    let adjustedMs = targetMs;
    const minFutureMs = Date.now() + 600000;
    if (adjustedMs < minFutureMs) {
        const weeks = Math.ceil((minFutureMs - adjustedMs) / (7 * 86400000));
        adjustedMs += weeks * 7 * 86400000;
    }
    return new Date(adjustedMs).toISOString();
}

function analyzeTransitRoute(route) {
    const mins = Math.max(4, Math.round(parseInt(route?.duration || '0s', 10) / 60));
    const distMeters = Number(route?.distanceMeters || 0);
    const railKm = distMeters > 0 ? distMeters / 1000 : 12;
    const steps = route?.legs?.[0]?.steps || [];
    const lines = [];
    let jrSteps = 0;
    let nonJrSteps = 0;

    steps.forEach(s => {
        const td = s.transitDetails;
        if (td) {
            const lineName = td.transitLine?.nameShort || td.transitLine?.name || '';
            const agency = td.transitLine?.agencies?.[0]?.name || '';
            const vehicleType = td.transitLine?.vehicle?.type || '';
            const isJrLine = /JR|ＪＲ|新幹線|Shinkansen|Haruka|Thunderbird|Kuroshio|Narita Express/i.test(`${lineName} ${agency}`);
            if (isJrLine) jrSteps++;
            else if (lineName || vehicleType) nonJrSteps++;
            if (lineName) lines.push(lineName);
        }
    });

    const transitFareUnits = Number(route?.travelAdvisory?.transitFare?.units || 0);
    const transitFareCurrency = route?.travelAdvisory?.transitFare?.currencyCode || '';
    const realFareJpy = (transitFareCurrency === 'JPY' && transitFareUnits > 0) ? transitFareUnits : 0;

    return {
        route,
        mins,
        railKm,
        lines: Array.from(new Set(lines)),
        hasJr: jrSteps > 0,
        onlyJr: jrSteps > 0 && nonJrSteps === 0,
        hasSubwayOrPrivate: nonJrSteps > 0,
        transfers: Math.max(0, jrSteps + nonJrSteps - 1),
        realFareJpy
    };
}

function selectBestTransitRoute(routes, passActive) {
    const analyzed = (routes || []).filter(r => r && r.duration).map(analyzeTransitRoute);
    if (!analyzed.length) return null;

    const byFastest = [...analyzed].sort((a, b) => (a.mins - b.mins) || (a.transfers - b.transfers));
    const fastest = byFastest[0];

    if (!passActive) {
        return { ...fastest, selectedReason: 'fastest' };
    }

    const jrCandidates = analyzed.filter(r => r.hasJr).sort((a, b) => {
        // 若同為 JR 路線且時間相近（差 4 分內），優先純 JR 不需自付私鐵/地鐵段
        if (Math.abs(a.mins - b.mins) <= 4 && a.onlyJr !== b.onlyJr) {
            return a.onlyJr ? -1 : 1;
        }
        return (a.mins - b.mins) || (a.transfers - b.transfers);
    });

    if (jrCandidates.length > 0) {
        const bestJr = jrCandidates[0];
        const withinTolerance = bestJr.mins <= fastest.mins + 10 || bestJr.mins <= Math.round(fastest.mins * 1.25);
        if (withinTolerance) {
            return {
                ...bestJr,
                selectedReason: bestJr.mins <= fastest.mins ? 'jr_fastest' : 'jr_preferred'
            };
        }
        return { ...fastest, selectedReason: 'jr_too_slow_fallback' };
    }

    return { ...fastest, selectedReason: 'no_jr_fallback' };
}

async function computeSmartGoogleRoute(apiKey, fromPlace, toPlace, isDrive, passActive, departureIso) {
    const [originLoc, destLoc] = await Promise.all([
        resolvePlaceLocation(apiKey, fromPlace),
        resolvePlaceLocation(apiKey, toPlace)
    ]);

    const bodyPayload = {
        origin: { location: originLoc },
        destination: { location: destLoc },
        travelMode: isDrive ? 'DRIVE' : 'TRANSIT',
        languageCode: 'zh-TW'
    };

    if (!isDrive) {
        bodyPayload.departureTime = departureIso || buildFutureTokyoDepartureIso(1, 570);
        bodyPayload.computeAlternativeRoutes = true;
        if (passActive) {
            bodyPayload.transitPreferences = {
                allowedTravelModes: ['TRAIN', 'SUBWAY', 'LIGHT_RAIL', 'BUS'],
                routingPreference: 'FEWER_TRANSFERS'
            };
        }
    }

    const resp = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-Goog-Api-Key': apiKey,
            'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.travelAdvisory.transitFare,routes.legs.steps.travelMode,routes.legs.steps.staticDuration,routes.legs.steps.transitDetails'
        },
        body: JSON.stringify(bodyPayload)
    });
    const data = await resp.json();
    if (!resp.ok && data?.error?.message) throw new Error(data.error.message);
    if (Array.isArray(data?.routes) && data.routes.length > 0 && data.routes[0]?.duration) {
        return { routes: data.routes, fallbackFromDrive: false };
    }

    if (!isDrive) {
        const driveResp = await fetch('https://routes.googleapis.com/directions/v2:computeRoutes', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': apiKey,
                'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters'
            },
            body: JSON.stringify({
                origin: { location: originLoc },
                destination: { location: destLoc },
                travelMode: 'DRIVE',
                languageCode: 'zh-TW'
            })
        });
        const driveData = await driveResp.json();
        if (driveData?.routes?.[0]?.duration) {
            return { routes: [driveData.routes[0]], fallbackFromDrive: true };
        }
    }
    return null;
}

async function fetchGoogleRouteEstimate(fromPlace, toPlace, cacheKey, dayNum = null, cursorMins = 570) {
    try {
        const isDrive = Boolean(appState.drivingMode);
        const targetDay = Number(dayNum || appState.activeDay || 1);
        const passActive = isPassActiveOnDay(targetDay);
        const departureIso = buildFutureTokyoDepartureIso(targetDay, cursorMins);
        const result = await computeSmartGoogleRoute(userConfig.gmapsKey, fromPlace, toPlace, isDrive, passActive, departureIso);
        if (!result || !result.routes?.length) return;

        const chosen = selectBestTransitRoute(result.routes, passActive);
        if (!chosen) return;

        let mins = chosen.mins;
        const railKm = chosen.railKm;
        if (result.fallbackFromDrive) mins = Math.max(15, Math.round(mins * 1.15 + 14));

        const baseInfo = buildSmartFareAndRouteInfo(fromPlace, toPlace, railKm, mins, passActive, isDrive);
        let modeBadge = baseInfo.modeBadge;
        let detailText = baseInfo.detailText;
        let fareText = baseInfo.fareText;

        if (!isDrive && chosen.lines.length > 0) {
            const uniqueLines = chosen.lines.join(' ➔ ');
            if (chosen.selectedReason === 'jr_preferred' || chosen.selectedReason === 'jr_fastest') {
                modeBadge = `🚄 優先搭乘 ${uniqueLines}（JR PASS 適用）`;
            } else if (chosen.selectedReason === 'no_jr_fallback') {
                modeBadge = `🚇 改搭 ${uniqueLines}（無直達 JR・私鐵/地鐵）`;
            } else if (chosen.selectedReason === 'jr_too_slow_fallback') {
                modeBadge = `🚇 改搭 ${uniqueLines}（私鐵/地鐵明顯較快）`;
            } else {
                modeBadge = `${chosen.hasJr ? '🚄' : '🚇'} 搭乘 ${uniqueLines} 最快`;
            }

            detailText = `Google Maps 依時段精算轉乘加步行約 ${mins} 分（距離 ${railKm.toFixed(1)} km）`;
            const estFare = chosen.realFareJpy > 0
                ? chosen.realFareJpy
                : Math.max(210, Math.round((190 + railKm * 15) / 10) * 10);
            const farePrefix = chosen.realFareJpy > 0 ? '實查車資' : '預估車資';

            if (passActive && chosen.onlyJr) {
                fareText = `${farePrefix} ¥${estFare.toLocaleString()}（持 JR PASS 可全額折抵）`;
            } else if (passActive && chosen.hasJr && chosen.hasSubwayOrPrivate) {
                fareText = `${farePrefix} ¥${estFare.toLocaleString()}（JR 段可用 PASS／地鐵私鐵段需自付）`;
            } else if (passActive && !chosen.hasJr) {
                fareText = `${farePrefix} ¥${estFare.toLocaleString()}（此區間無直達 JR，改搭私鐵／地鐵自付）`;
            } else {
                fareText = `${farePrefix} ¥${estFare.toLocaleString()}（IC 卡／單買車票）`;
            }
        }

        appState.routeCache = appState.routeCache || {};
        appState.routeCache[cacheKey] = { minutes: mins, modeBadge, detailText, fareText, ts: Date.now() };
        saveState();
        updateGmapsCacheStatsBadge();
        renderTimeline();
    } catch (e) {
    } finally {
        if (window._pendingRoutes) delete window._pendingRoutes[cacheKey];
    }
}

function recalculateActiveDayRoutes() {
    const d = appState.activeDay || 1;
    const segments = buildDaySegments(d);
    const isDrive = Boolean(appState.drivingMode);
    const passActive = isPassActiveOnDay(d);
    if (appState.routeCache) {
        segments.forEach(seg => {
            if (seg.transit?.from && seg.transit?.to) {
                const k1 = buildTransitCacheKey(seg.transit.from, seg.transit.to, isDrive, passActive);
                const k2 = `${isDrive ? 'DRIVE' : 'TRANSIT'}|${seg.transit.from}|${seg.transit.to}`;
                delete appState.routeCache[k1];
                delete appState.routeCache[k2];
            }
        });
    }
    window._pendingRoutes = {};
    saveState();
    renderTimeline();
}

function buildDaySegments(dayNum) {
    const totalDays = getTotalDays();
    const startClock = appState.dayStartTimes[dayNum] || '09:30';
    let cursorMins = parseClockToMinutes(startClock);
    const segments = [];

    const startOrigin = dayNum === 1
        ? (appState.outboundFlight?.airport || '關西國際機場 (KIX)')
        : (appState.dayHotels[dayNum - 1] || appState.dayHotels[1] || '住宿飯店');

    segments.push({
        type: 'anchor',
        placeQuery: startOrigin,
        title: dayNum === 1 ? `🛬 抵達出發：${startOrigin}` : `🏨 飯店出發：${startOrigin}`,
        arriveTime: formatMinutesToClock(cursorMins),
        duration: 0,
        transit: null
    });

    let currentLoc = startOrigin;
    const todayHotel = appState.dayHotels[dayNum] || '';
    if (dayNum < totalDays && appState.dropLuggageFirst[dayNum] && todayHotel && todayHotel !== currentLoc) {
        const tr = estimateTransitSegment(currentLoc, todayHotel, dayNum, cursorMins);
        cursorMins += tr.minutes;
        segments.push({
            type: 'luggage',
            placeQuery: todayHotel,
            title: `🧳 先去飯店寄放行李：${todayHotel}`,
            arriveTime: formatMinutesToClock(cursorMins),
            duration: 20,
            transit: { ...tr, from: currentLoc, to: todayHotel }
        });
        cursorMins += 20;
        currentLoc = todayHotel;
    }

    const acts = appState.activitiesByDay[dayNum] || [];
    acts.forEach((act, idx) => {
        const tr = estimateTransitSegment(currentLoc, act.title, dayNum, cursorMins);
        cursorMins += tr.minutes;
        segments.push({
            type: 'activity',
            actIndex: idx,
            id: act.id,
            placeQuery: act.title,
            title: act.title,
            tag: act.tag || '景點',
            note: act.note || '',
            shoppingList: Array.isArray(act.shoppingList) ? act.shoppingList : [],
            foodNotes: act.foodNotes || '',
            noticeNotes: act.noticeNotes || '',
            arriveTime: formatMinutesToClock(cursorMins),
            duration: Number(act.duration || 90),
            transit: { ...tr, from: currentLoc, to: act.title }
        });
        cursorMins += Number(act.duration || 90);
        currentLoc = act.title;
    });

    if (dayNum === totalDays) {
        const depAirport = appState.inboundFlight?.airport || '關西國際機場 (KIX)';
        const tr = estimateTransitSegment(currentLoc, depAirport, dayNum, cursorMins);
        cursorMins += tr.minutes;
        segments.push({
            type: 'anchor',
            placeQuery: depAirport,
            title: `🛫 前往離境機場：${depAirport}（班機 ${appState.inboundFlight?.time || '20:45'} 起飛）`,
            arriveTime: formatMinutesToClock(cursorMins),
            duration: 0,
            transit: { ...tr, from: currentLoc, to: depAirport }
        });
    } else if (todayHotel) {
        const tr = estimateTransitSegment(currentLoc, todayHotel, dayNum, cursorMins);
        cursorMins += tr.minutes;
        segments.push({
            type: 'anchor',
            placeQuery: todayHotel,
            title: `🏨 返回今晚住宿：${todayHotel}`,
            arriveTime: formatMinutesToClock(cursorMins),
            duration: 0,
            transit: { ...tr, from: currentLoc, to: todayHotel }
        });
    }

    return segments;
}

// =========================================================
// 智慧順排
// =========================================================
function scoreSlotFit(item, arrivalMins) {
    const text = `${item.title || ''} ${item.tag || ''} ${item.note || ''}`;
    const isNight = /(點燈|燈飾|夜景|展望台|花燈|光雕|光之|聖誕樹|星光|屋台)/.test(text);
    const isFood = /(美食|拉麵|牛排|海鮮|燒肉|市場|壽司|烏龍麵|章魚燒|晚餐|午餐)/.test(text);
    const isDayOnly = /(寺|神社|城|美術館|博物館|動物園|水族館|兼六園|栗林公園|香草園)/.test(text) && !isNight;

    let penalty = 0;
    if (isNight && arrivalMins < 17 * 60) penalty += (17 * 60 - arrivalMins) * 1.4;
    if (isDayOnly && arrivalMins > 16 * 60 + 30) penalty += (arrivalMins - (16 * 60 + 30)) * 1.2;
    if (isFood && !isNight) {
        const inLunch = arrivalMins >= 11 * 60 && arrivalMins <= 14 * 60;
        const inDinner = arrivalMins >= 17 * 60 && arrivalMins <= 20 * 60 + 30;
        if (!inLunch && !inDinner) penalty += 45;
    }
    return penalty;
}

function optimizeActiveDayRoute() {
    const d = appState.activeDay || 1;
    const list = [...(appState.activitiesByDay[d] || [])];
    if (list.length < 2) return;

    lastRouteSnapshot = { day: d, list: list.map(x => ({ ...x })) };
    const totalDays = getTotalDays();
    const startOrigin = d === 1
        ? (appState.outboundFlight?.airport || '關西國際機場 (KIX)')
        : (appState.dayHotels[d - 1] || appState.dayHotels[1] || '住宿飯店');
    const endAnchor = d === totalDays
        ? (appState.inboundFlight?.airport || '關西國際機場 (KIX)')
        : (appState.dayHotels[d] || startOrigin);
    const startMins = parseClockToMinutes(appState.dayStartTimes[d] || '09:30');

    function evaluateOrder(perm) {
        let curLoc = startOrigin;
        let curTime = startMins;
        let totalScore = 0;
        for (const item of perm) {
            const tr = estimateTransitSegment(curLoc, item.title, d);
            curTime += tr.minutes;
            totalScore += tr.minutes + scoreSlotFit(item, curTime);
            curTime += Number(item.duration || 90);
            curLoc = item.title;
        }
        if (endAnchor) totalScore += estimateTransitSegment(curLoc, endAnchor, d).minutes;
        return totalScore;
    }

    let bestPerm = list;
    let bestScore = evaluateOrder(list);

    if (list.length <= 7) {
        const used = Array(list.length).fill(false);
        const curr = [];
        function dfs() {
            if (curr.length === list.length) {
                const sc = evaluateOrder(curr);
                if (sc < bestScore) {
                    bestScore = sc;
                    bestPerm = curr.map(x => ({ ...x }));
                }
                return;
            }
            for (let i = 0; i < list.length; i++) {
                if (used[i]) continue;
                used[i] = true;
                curr.push(list[i]);
                dfs();
                curr.pop();
                used[i] = false;
            }
        }
        dfs();
    }

    appState.activitiesByDay[d] = bestPerm;
    document.getElementById('undo-optimize-btn')?.classList.remove('hidden');
    saveState();
    renderAll();
}

function undoLastRouteOptimization() {
    if (!lastRouteSnapshot) return;
    appState.activitiesByDay[lastRouteSnapshot.day] = lastRouteSnapshot.list;
    appState.activeDay = lastRouteSnapshot.day;
    lastRouteSnapshot = null;
    document.getElementById('undo-optimize-btn')?.classList.add('hidden');
    saveState();
    renderAll();
}

// =========================================================
// 時間軸渲染（大尺寸實景圖卡片 ＋ 三層詳細交通車資卡片）
// =========================================================
function setSectionTwoTab(tab, persist = true) {
    const normalized = (tab === 'expense' || tab === 'phrases') ? tab : 'itinerary';
    appState.sectionTwoTab = normalized;
    const isItinerary = normalized === 'itinerary';
    const isExpense = normalized === 'expense';
    const isPhrases = normalized === 'phrases';

    document.getElementById('section2-itinerary-panel')?.classList.toggle('hidden', !isItinerary);
    document.getElementById('section2-expense-panel')?.classList.toggle('hidden', !isExpense);
    document.getElementById('section2-phrases-panel')?.classList.toggle('hidden', !isPhrases);
    document.getElementById('section2-itinerary-toolbar')?.classList.toggle('hidden', !isItinerary);

    const activeCls = 'px-3 py-1 rounded-lg bg-indigoJp text-white shadow-2xs transition-all cursor-pointer';
    const inactiveCls = 'px-3 py-1 rounded-lg text-stone-600 hover:text-indigoJp transition-all cursor-pointer';
    const itBtn = document.getElementById('section2-tab-itinerary-btn');
    const exBtn = document.getElementById('section2-tab-expense-btn');
    const phBtn = document.getElementById('section2-tab-phrases-btn');
    if (itBtn) itBtn.className = isItinerary ? activeCls : inactiveCls;
    if (exBtn) exBtn.className = isExpense ? activeCls : inactiveCls;
    if (phBtn) phBtn.className = isPhrases ? activeCls : inactiveCls;

    if (isPhrases) renderTravelPhrases();
    if (persist) saveState();
}

function setTimelineViewMode(mode) {
    appState.timelineViewMode = mode;
    const isSingle = mode === 'single';
    document.getElementById('single-day-detail-section')?.classList.toggle('hidden', !isSingle);
    document.getElementById('overview-board-section')?.classList.toggle('hidden', isSingle);

    const sBtn = document.getElementById('view-mode-single-btn');
    const oBtn = document.getElementById('view-mode-overview-btn');
    if (sBtn && oBtn) {
        sBtn.className = isSingle
            ? 'px-3 py-1 rounded-lg bg-indigoJp text-white shadow-2xs transition-all cursor-pointer'
            : 'px-3 py-1 rounded-lg text-stone-600 hover:text-indigoJp transition-all cursor-pointer';
        oBtn.className = !isSingle
            ? 'px-3 py-1 rounded-lg bg-indigoJp text-white shadow-2xs transition-all cursor-pointer'
            : 'px-3 py-1 rounded-lg text-stone-600 hover:text-indigoJp transition-all cursor-pointer';
    }
    if (!isSingle) renderOverviewPuzzleBoard();
}

function switchActiveDay(dayNum) {
    appState.activeDay = dayNum;
    saveState();
    renderAll();
}

function renderDayTabs() {
    const totalDays = getTotalDays();
    if (appState.activeDay > totalDays) appState.activeDay = totalDays;
    const d = appState.activeDay || 1;

    const optBtn = document.getElementById('optimize-route-btn');
    if (optBtn) optBtn.textContent = `✨ 智慧順排 Day ${d}`;

    const passBadge = document.getElementById('active-day-pass-badge');
    if (passBadge) {
        const active = isPassActiveOnDay(d);
        passBadge.textContent = appState.drivingMode
            ? '🚗 自駕導航日'
            : (active ? '🚄 JR PASS 生效日' : '🎫 單買車票／IC卡日');
        passBadge.className = active
            ? 'text-xs font-bold px-2.5 py-1 rounded-full bg-matcha/15 text-matcha'
            : 'text-xs font-bold px-2.5 py-1 rounded-full bg-stone-100 text-stone-600';
    }

    const tabsEl = document.getElementById('day-tabs-container');
    if (tabsEl) {
        tabsEl.innerHTML = Array.from({ length: totalDays }, (_, i) => i + 1).map(day => {
            const isActive = day === d;
            const count = (appState.activitiesByDay[day] || []).length;
            return `
                <button type="button" onclick="switchActiveDay(${day})" class="shrink-0 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${isActive ? 'bg-indigoJp text-white border-indigoJp shadow-xs' : 'bg-washi hover:bg-stone-100 text-stone-700 border-stone-200'}">
                    Day ${day}・${getDateLabelForDay(day)} <span class="ml-1 px-1.5 py-0.5 rounded-full text-[10px] ${isActive ? 'bg-white/20 text-white' : 'bg-stone-200 text-stone-600'}">${count}</span>
                </button>
            `;
        }).join('');
    }

    const startInput = document.getElementById('day-start-time');
    const hotelDayNum = document.getElementById('hotel-day-num');
    const hotelInput = document.getElementById('day-hotel-input');
    const hotelBox = document.getElementById('hotel-setting-box');
    const dropBox = document.getElementById('drop-luggage-box');
    const dropCheck = document.getElementById('drop-luggage-checkbox');
    const swapSel = document.getElementById('swap-target-day');

    if (startInput) startInput.value = appState.dayStartTimes[d] || '09:30';
    if (hotelDayNum) hotelDayNum.textContent = String(d);
    if (hotelInput) hotelInput.value = appState.dayHotels[d] || '';
    if (hotelBox) hotelBox.classList.toggle('opacity-50', d === totalDays);
    if (dropBox) dropBox.classList.toggle('hidden', d === totalDays);
    if (dropCheck) dropCheck.checked = !!appState.dropLuggageFirst[d];
    if (swapSel) {
        swapSel.innerHTML = Array.from({ length: totalDays }, (_, i) => i + 1)
            .filter(x => x !== d)
            .map(x => `<option value="${x}">與 Day ${x} 對調</option>`).join('');
    }

    const weatherEl = document.getElementById('weather-countdown-panel');
    if (weatherEl) {
        const meta = REGIONS_META.find(r => r.id === appState.region) || REGIONS_META[0];
        weatherEl.innerHTML = `🌤️ <strong>${meta.name}季節與穿著提醒：</strong>${meta.weatherTip}`;
    }
}

function updateManualTransit(dayNum, fromPlace, toPlace, mins) {
    const val = Math.max(1, Number(mins) || 15);
    appState.manualTransitMinutes[`${dayNum}|${fromPlace}|${toPlace}`] = val;
    saveState();
    renderTimeline();
}

function updateActivityDuration(dayNum, idx, mins) {
    const act = (appState.activitiesByDay[dayNum] || [])[idx];
    if (!act) return;
    act.duration = Math.max(15, Number(mins) || 60);
    saveState();
    renderTimeline();
}

function removeActivityToTrash(dayNum, idx) {
    const list = appState.activitiesByDay[dayNum] || [];
    const [removed] = list.splice(idx, 1);
    if (removed) {
        appState.trashBin.unshift({ ...removed, originalDay: dayNum });
        saveState();
        renderAll();
    }
}

function moveActivityOrder(dayNum, idx, delta) {
    const list = appState.activitiesByDay[dayNum] || [];
    const target = idx + delta;
    if (target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    saveState();
    renderAll();
}

function renderTimeline() {
    const container = document.getElementById('puzzle-timeline-container');
    if (!container) return;
    const d = appState.activeDay || 1;
    const segments = buildDaySegments(d);

    container.innerHTML = segments.map((seg, segIdx) => {
        const transitHtml = seg.transit ? `
            <div class="ml-8 sm:ml-11 my-2.5 bg-washi/95 border border-stone-200/90 rounded-2xl p-3.5 space-y-2 shadow-2xs">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex items-center gap-2 flex-wrap">
                        <span class="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-lg bg-emerald-100/90 text-emerald-950 border border-emerald-200/80">${seg.transit.modeBadge}</span>
                        <span class="text-xs sm:text-sm font-bold text-sumi">${seg.transit.from} <span class="text-stone-400">➔</span> ${seg.transit.to}</span>
                    </div>
                    <a href="https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(seg.transit.from)}&destination=${encodeURIComponent(seg.transit.to)}&travelmode=${appState.drivingMode ? 'driving' : 'transit'}" target="_blank" rel="noopener" class="shrink-0 bg-white hover:bg-indigoJp text-indigoJp hover:text-white border border-stone-300 text-xs font-bold px-3 py-1 rounded-xl transition-colors">Google Maps ↗</a>
                </div>
                <p class="text-xs text-stone-600 leading-relaxed">${seg.transit.detailText}</p>
                <div class="pt-1.5 border-t border-stone-200/70 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div class="inline-flex items-center gap-1.5 text-stone-600">
                        <span>約</span>
                        <input type="number" min="1" max="600" value="${seg.transit.minutes}"
                            onchange="updateManualTransit(${d}, '${seg.transit.from.replace(/'/g, "\\'")}', '${seg.transit.to.replace(/'/g, "\\'")}', this.value)"
                            class="w-16 bg-white border border-stone-300 rounded-lg px-2 py-0.5 text-center font-mono font-bold text-indigoJp">
                        <span>分鐘</span>
                    </div>
                    <span class="font-bold text-indigoJp">${seg.transit.fareText}</span>
                </div>
            </div>
        ` : '';

        if (seg.type === 'anchor' || seg.type === 'luggage') {
            const anchorBgId = `tl-anchor-bg-${d}-${segIdx}`;
            const qName = seg.placeQuery || seg.title.replace(/^[^：]+：/, '').replace(/（.*$/, '').trim();
            const anchorBg = photoCache[qName] || '';
            if (userConfig.gmapsKey && photoCache[qName] === undefined) {
                fetchPlacePhotoForCard(qName, anchorBgId);
            }
            return `
                ${transitHtml}
                <div class="relative z-10 flex items-center gap-3 bg-slate-50 border border-slate-200 rounded-2xl ${anchorBg ? 'min-h-[104px] px-5 py-4' : 'min-h-[68px] px-4 py-3'} overflow-hidden">
                    <div class="${anchorBg ? '' : 'hidden'} pointer-events-none absolute inset-0 rounded-2xl overflow-hidden z-0">
                        <div id="${anchorBgId}" class="absolute inset-y-0 right-0 w-[64%] bg-cover bg-center opacity-85 transition-opacity duration-500" style="${anchorBg ? `background-image:url('${anchorBg}');` : ''} -webkit-mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 35%, black 100%); mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 35%, black 100%);"></div>
                        <div class="absolute inset-0 bg-gradient-to-r from-slate-50 via-slate-50/75 to-transparent"></div>
                    </div>
                    <span class="relative z-10 font-mono font-bold text-xs text-indigoJp bg-white/95 border border-slate-200 px-3 py-1.5 rounded-lg shrink-0 shadow-2xs">${seg.arriveTime}</span>
                    <span class="relative z-10 text-sm sm:text-base font-bold text-slate-800">${seg.title}</span>
                </div>
            `;
        }

        const tlBgId = `tl-card-bg-${d}-${segIdx}`;
        const dbMatch = (cloudData.events || []).find(ev => ev.title === seg.title);
        const initialBg = photoCache[seg.title] || dbMatch?.photoUrl || '';
        if (userConfig.gmapsKey && photoCache[seg.title] === undefined) {
            fetchPlacePhotoForCard(seg.title, tlBgId);
        }

        const shopList = Array.isArray(seg.shoppingList) ? seg.shoppingList : [];
        const shopDoneCount = shopList.filter(s => s && s.done).length;
        const hasFood = Boolean(String(seg.foodNotes || '').trim());
        const hasNotice = Boolean(String(seg.noticeNotes || '').trim());
        const extraBadgesHtml = [
            shopList.length > 0 ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">🛍️ 購買清單 ${shopDoneCount}/${shopList.length}</span>` : '',
            hasFood ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">🍽️ 必點美食</span>` : '',
            hasNotice ? `<span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-900">⚠️ 注意事項</span>` : ''
        ].filter(Boolean).join('');

        return `
            ${transitHtml}
            <div data-act-id="${seg.id}" class="puzzle-card relative z-10 bg-white border-2 border-indigoJp/20 hover:border-vermilion/60 rounded-2xl ${initialBg ? 'min-h-[116px] p-5' : 'min-h-[84px] p-4'} shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden">
                <div class="${initialBg ? '' : 'hidden'} pointer-events-none absolute inset-0 rounded-2xl overflow-hidden z-0">
                    <div id="${tlBgId}" class="absolute inset-y-0 right-0 w-[68%] sm:w-[64%] bg-cover bg-center opacity-90 transition-opacity duration-500" style="${initialBg ? `background-image:url('${initialBg}');` : ''} -webkit-mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 32%, black 100%); mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 32%, black 100%);"></div>
                    <div class="absolute inset-0 bg-gradient-to-r from-white via-white/75 to-transparent"></div>
                </div>

                <div onclick="openActivityDetailModal(${d}, ${seg.actIndex})" title="點擊編輯購買清單、必點美食與注意事項" class="relative z-10 flex items-start gap-3.5 cursor-pointer group flex-1">
                    <span class="font-mono font-bold text-xs text-white bg-vermilion px-3 py-1.5 rounded-lg shrink-0 mt-0.5 shadow-2xs">${seg.arriveTime}</span>
                    <div class="space-y-1.5">
                        <div class="flex items-center gap-2 flex-wrap">
                            <span class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sakura text-vermilion">${seg.tag}</span>
                            <h4 class="font-serif font-bold text-base sm:text-lg text-indigoJp group-hover:text-vermilion transition-colors">${seg.title}</h4>
                            ${extraBadgesHtml}
                        </div>
                        ${seg.note ? `<p class="text-xs sm:text-sm text-stone-600">${seg.note}</p>` : ''}
                        ${hasFood ? `<p class="text-[11px] text-rose-800/90 line-clamp-1">🍽️ ${escapeExpenseHtml(seg.foodNotes)}</p>` : ''}
                        ${hasNotice ? `<p class="text-[11px] text-sky-900/90 line-clamp-1">⚠️ ${escapeExpenseHtml(seg.noticeNotes)}</p>` : ''}
                    </div>
                </div>
                <div class="relative z-10 flex items-center gap-1.5 self-end sm:self-center shrink-0 bg-white/85 backdrop-blur-2xs px-2.5 py-1.5 rounded-xl border border-stone-200/80 shadow-2xs">
                    <button type="button" onclick="openActivityDetailModal(${d}, ${seg.actIndex})" title="編輯筆記、購買清單與美食" class="px-2 py-1 rounded-lg bg-indigoJp/10 hover:bg-indigoJp text-indigoJp hover:text-white text-xs font-bold transition-colors cursor-pointer">📝 筆記</button>
                    <label class="inline-flex items-center gap-1 text-xs text-stone-600 px-1.5 py-0.5">
                        <span>停留</span>
                        <input type="number" min="15" step="15" value="${seg.duration}" onchange="updateActivityDuration(${d}, ${seg.actIndex}, this.value)" class="w-14 bg-white border border-stone-300 rounded-lg px-1.5 py-0.5 text-center font-mono font-bold text-indigoJp">
                        <span>分</span>
                    </label>
                    <button type="button" onclick="moveActivityOrder(${d}, ${seg.actIndex}, -1)" title="上移" class="px-2 py-1 rounded-lg bg-washi hover:bg-stone-200 text-xs font-bold text-stone-600 cursor-pointer">↑</button>
                    <button type="button" onclick="moveActivityOrder(${d}, ${seg.actIndex}, 1)" title="下移" class="px-2 py-1 rounded-lg bg-washi hover:bg-stone-200 text-xs font-bold text-stone-600 cursor-pointer">↓</button>
                    <button type="button" onclick="removeActivityToTrash(${d}, ${seg.actIndex})" title="拆下放進回收桶" class="px-2 py-1 rounded-lg bg-red-50 hover:bg-vermilion text-vermilion hover:text-white text-xs font-bold transition-colors cursor-pointer">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

let activeActivityEditTarget = null; // { dayNum, actIndex }
let draftShoppingList = [];

function openActivityDetailModal(dayNum, actIndex) {
    const act = (appState.activitiesByDay?.[dayNum] || [])[actIndex];
    if (!act) return;
    activeActivityEditTarget = { dayNum, actIndex };
    draftShoppingList = Array.isArray(act.shoppingList)
        ? act.shoppingList.map(it => ({ text: String(it?.text || ''), done: Boolean(it?.done) })).filter(it => it.text)
        : [];

    const subEl = document.getElementById('act-modal-subtitle');
    if (subEl) subEl.textContent = `Day ${dayNum}（${getDateLabelForDay(dayNum)}）第 ${actIndex + 1} 站`;

    const titleIn = document.getElementById('act-edit-title');
    const tagSel = document.getElementById('act-edit-tag');
    const durIn = document.getElementById('act-edit-duration');
    const foodIn = document.getElementById('act-edit-food-notes');
    const noticeIn = document.getElementById('act-edit-notice-notes');
    const noteIn = document.getElementById('act-edit-note');

    if (titleIn) titleIn.value = act.title || '';
    if (tagSel) {
        const tagVal = act.tag || '經典景點';
        if (!Array.from(tagSel.options).some(o => o.value === tagVal)) {
            const opt = document.createElement('option');
            opt.value = tagVal;
            opt.textContent = tagVal;
            tagSel.appendChild(opt);
        }
        tagSel.value = tagVal;
    }
    if (durIn) durIn.value = Number(act.duration || 90);
    if (foodIn) foodIn.value = act.foodNotes || '';
    if (noticeIn) noticeIn.value = act.noticeNotes || '';
    if (noteIn) noteIn.value = act.note || '';

    renderActivityShoppingList();
    document.getElementById('activity-detail-modal')?.classList.remove('hidden');
}

function closeActivityDetailModal() {
    document.getElementById('activity-detail-modal')?.classList.add('hidden');
    activeActivityEditTarget = null;
    draftShoppingList = [];
}

function renderActivityShoppingList() {
    const listEl = document.getElementById('act-shopping-list');
    const badgeEl = document.getElementById('act-shopping-count-badge');
    const doneCount = draftShoppingList.filter(it => it.done).length;
    if (badgeEl) badgeEl.textContent = `${doneCount} / ${draftShoppingList.length} 已買`;
    if (!listEl) return;

    listEl.innerHTML = draftShoppingList.length
        ? draftShoppingList.map((it, idx) => `
            <div class="flex items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-lg border border-stone-200 text-xs">
                <label class="flex items-center gap-2 cursor-pointer flex-1">
                    <input type="checkbox" ${it.done ? 'checked' : ''} onchange="toggleActivityShoppingItem(${idx})" class="w-4 h-4 rounded text-vermilion">
                    <span class="${it.done ? 'line-through text-stone-400' : 'text-sumi font-medium'}">${escapeExpenseHtml(it.text)}</span>
                </label>
                <button type="button" onclick="removeActivityShoppingItem(${idx})" class="text-stone-400 hover:text-vermilion font-bold cursor-pointer">✕</button>
            </div>
        `).join('')
        : '<div class="text-xs text-stone-400 py-3 text-center bg-washi rounded-xl border border-[#E5DEC9]">尚無購買清單項目，可於下方輸入商品加入。</div>';
}

function addActivityShoppingItem() {
    const input = document.getElementById('act-new-shopping-item');
    const val = (input?.value || '').trim();
    if (!val) return;
    draftShoppingList.push({ text: val, done: false });
    if (input) input.value = '';
    renderActivityShoppingList();
}

function toggleActivityShoppingItem(itemIdx) {
    if (!draftShoppingList[itemIdx]) return;
    draftShoppingList[itemIdx].done = !draftShoppingList[itemIdx].done;
    renderActivityShoppingList();
}

function removeActivityShoppingItem(itemIdx) {
    draftShoppingList.splice(itemIdx, 1);
    renderActivityShoppingList();
}

function saveActivityDetailModal() {
    if (!activeActivityEditTarget) return;
    const { dayNum, actIndex } = activeActivityEditTarget;
    const act = (appState.activitiesByDay?.[dayNum] || [])[actIndex];
    if (!act) return;

    const newTitle = (document.getElementById('act-edit-title')?.value || '').trim();
    if (newTitle) act.title = newTitle;
    act.tag = document.getElementById('act-edit-tag')?.value || act.tag || '經典景點';
    act.duration = Math.max(15, Number(document.getElementById('act-edit-duration')?.value || act.duration || 90));
    act.foodNotes = (document.getElementById('act-edit-food-notes')?.value || '').trim();
    act.noticeNotes = (document.getElementById('act-edit-notice-notes')?.value || '').trim();
    act.note = (document.getElementById('act-edit-note')?.value || '').trim();
    act.shoppingList = draftShoppingList.map(it => ({ text: it.text, done: Boolean(it.done) }));

    closeActivityDetailModal();
    saveState();
    renderAll();
}

function addRecommendedFromCard(idx) {
    const sel = document.getElementById(`rec-day-select-${idx}`);
    const targetDay = sel ? Number(sel.value) : (appState.activeDay || 1);
    const item = (window._currentRecItems || [])[idx];
    if (!item) return;

    const cardEl = document.getElementById(`rec-puzzle-card-${idx}`);
    if (cardEl) cardEl.classList.add('puzzle-leaving');

    setTimeout(() => {
        if (!appState.activitiesByDay[targetDay]) appState.activitiesByDay[targetDay] = [];
        const newId = 'act-' + Date.now();
        appState.activitiesByDay[targetDay].push({
            id: newId,
            title: item.title,
            tag: item.tag || '經典景點',
            duration: item.duration || 90,
            note: item.note || ''
        });
        appState.activeDay = targetDay;
        saveState();
        renderAll();
    }, 380);
}

// =========================================================
// 全行程總覽看板：FLIP 無抖動平滑擠開讓位拖曳系統
// =========================================================
let draggedPuzzleInfo = null;
let previewDropTarget = null;
let lastFlipMoveTs = 0;

function handlePuzzleDragStart(e, dayNum, idx) {
    const item = (appState.activitiesByDay[dayNum] || [])[idx];
    draggedPuzzleInfo = { dayNum, idx, id: item?.id || `drag-${dayNum}-${idx}`, item };
    previewDropTarget = { targetDay: dayNum, targetIdx: idx };
    lastFlipMoveTs = 0;

    if (e && e.dataTransfer) {
        e.dataTransfer.effectAllowed = 'move';
        try { e.dataTransfer.setData('text/plain', draggedPuzzleInfo.id); } catch (_) {}
    }

    requestAnimationFrame(() => {
        const draggingEl = document.querySelector(`[data-overview-id="${draggedPuzzleInfo.id}"]`);
        if (draggingEl) {
            draggingEl.style.opacity = '0.35';
            draggingEl.style.borderStyle = 'dashed';
        }
    });
}

function handlePuzzleDragEnd() {
    draggedPuzzleInfo = null;
    previewDropTarget = null;
    renderOverviewPuzzleBoard();
}

function handlePuzzleDragOver(e) {
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
}

function handlePuzzleDragLeave(e) {}

function applyFlipReorder(nextDay, nextIdx) {
    if (!draggedPuzzleInfo) return;
    if (previewDropTarget && previewDropTarget.targetDay === nextDay && previewDropTarget.targetIdx === nextIdx) return;

    const now = performance.now();
    if (now - lastFlipMoveTs < 110) return;
    lastFlipMoveTs = now;

    const oldRects = new Map();
    document.querySelectorAll('[data-overview-id]').forEach(el => {
        oldRects.set(el.getAttribute('data-overview-id'), el.getBoundingClientRect());
    });

    previewDropTarget = { targetDay: nextDay, targetIdx: nextIdx };
    renderOverviewPuzzleBoard();

    requestAnimationFrame(() => {
        document.querySelectorAll('[data-overview-id]').forEach(el => {
            const id = el.getAttribute('data-overview-id');
            const prev = oldRects.get(id);
            if (!prev) return;
            const curr = el.getBoundingClientRect();
            const dy = prev.top - curr.top;
            const dx = prev.left - curr.left;
            if (Math.abs(dy) > 1 || Math.abs(dx) > 1) {
                el.style.transition = 'none';
                el.style.transform = `translate(${dx}px, ${dy}px)`;
                requestAnimationFrame(() => {
                    el.style.transition = 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)';
                    el.style.transform = '';
                });
            }
        });
    });
}

function handleOverviewCardDragOver(e, targetDay, slotIdx) {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedPuzzleInfo) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relY = (e.clientY - rect.top) / (rect.height || 1);

    if (relY > 0.28 && relY < 0.72) return;
    const insertIdx = relY >= 0.5 ? slotIdx + 1 : slotIdx;
    applyFlipReorder(targetDay, insertIdx);
}

function handleOverviewColumnDragOver(e, targetDay, listLen) {
    e.preventDefault();
    if (!draggedPuzzleInfo) return;
    const listWrap = e.currentTarget.querySelector('[data-overview-list]');
    if (listWrap) {
        const cards = listWrap.querySelectorAll('[data-overview-id]');
        if (cards.length > 0) {
            const lastRect = cards[cards.length - 1].getBoundingClientRect();
            if (e.clientY <= lastRect.bottom + 4) return;
        }
    }
    applyFlipReorder(targetDay, listLen);
}

function handlePuzzleDropToDay(e, fallbackDay) {
    e.preventDefault();
    e.stopPropagation();
    if (!draggedPuzzleInfo) return;

    const { dayNum, idx } = draggedPuzzleInfo;
    const destDay = previewDropTarget ? previewDropTarget.targetDay : fallbackDay;
    const destIdx = previewDropTarget ? previewDropTarget.targetIdx : null;

    draggedPuzzleInfo = null;
    previewDropTarget = null;

    const srcList = appState.activitiesByDay[dayNum] || [];
    const [item] = srcList.splice(idx, 1);
    if (item) {
        if (!appState.activitiesByDay[destDay]) appState.activitiesByDay[destDay] = [];
        if (typeof destIdx === 'number' && destIdx >= 0) {
            const boundedIdx = Math.min(appState.activitiesByDay[destDay].length, destIdx);
            appState.activitiesByDay[destDay].splice(boundedIdx, 0, item);
        } else {
            appState.activitiesByDay[destDay].push(item);
        }
        saveState();
        renderAll();
    }
}

function handlePuzzleDropToDelete(e) {
    e.preventDefault();
    if (!draggedPuzzleInfo) return;
    const { dayNum, idx } = draggedPuzzleInfo;
    draggedPuzzleInfo = null;
    previewDropTarget = null;
    removeActivityToTrash(dayNum, idx);
}

function renderOverviewPuzzleBoard() {
    const grid = document.getElementById('overview-puzzle-grid');
    if (!grid) return;
    const totalDays = getTotalDays();

    grid.innerHTML = Array.from({ length: totalDays }, (_, i) => i + 1).map(d => {
        const rawActs = appState.activitiesByDay[d] || [];
        let displayActs = rawActs.map((a, origIdx) => ({ ...a, origIdx, isPreviewSlot: false }));

        if (draggedPuzzleInfo && previewDropTarget) {
            if (draggedPuzzleInfo.dayNum === d) {
                displayActs = displayActs.filter(x => x.origIdx !== draggedPuzzleInfo.idx);
            }
            if (previewDropTarget.targetDay === d && draggedPuzzleInfo.item) {
                const insertPos = Math.min(displayActs.length, Math.max(0, previewDropTarget.targetIdx));
                displayActs.splice(insertPos, 0, {
                    ...draggedPuzzleInfo.item,
                    origIdx: draggedPuzzleInfo.idx,
                    isPreviewSlot: true
                });
            }
        }

        const startAnchor = d === 1
            ? `🛬 抵達出發：${appState.outboundFlight?.airport || '關西國際機場 (KIX)'}`
            : `🏨 飯店出發：${appState.dayHotels[d - 1] || appState.dayHotels[1] || '住宿飯店'}`;
        const endAnchor = d === totalDays
            ? `🛫 離境起飛：${appState.inboundFlight?.airport || '關西國際機場 (KIX)'}`
            : `🏨 今晚住宿：${appState.dayHotels[d] || appState.dayHotels[1] || '住宿飯店'}`;

        return `
            <div ondragover="handleOverviewColumnDragOver(event, ${d}, ${displayActs.length})"
                 ondrop="handlePuzzleDropToDay(event, ${d})"
                 class="bg-washi border border-stone-200 rounded-2xl p-3 space-y-2 min-h-[230px] flex flex-col justify-between">
                <div class="space-y-1.5">
                    <div class="flex items-center justify-between border-b border-stone-200 pb-1.5">
                        <span class="text-xs font-bold text-indigoJp">Day ${d}・${getDateLabelForDay(d)}</span>
                        <button type="button" onclick="switchActiveDay(${d}); setTimelineViewMode('single');" class="text-[11px] font-bold text-vermilion underline cursor-pointer">詳情</button>
                    </div>
                    <div class="bg-slate-100/90 border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-700 truncate" title="${startAnchor}">
                        ${startAnchor}
                    </div>
                    <div data-overview-list="${d}" class="space-y-1.5">
                        ${displayActs.map((a, slotIdx) => {
                            if (a.isPreviewSlot) {
                                return `
                                    <div data-overview-id="${a.id}"
                                         class="pointer-events-none rounded-xl border-2 border-dashed border-vermilion bg-vermilion/10 p-2.5 text-xs flex items-center justify-between gap-2 shadow-inner">
                                        <div class="min-w-0 flex-1">
                                            <div class="font-bold text-vermilion truncate">🧩 ${a.title}</div>
                                            <div class="text-[10px] text-vermilion/80 mt-0.5">放開左鍵即嵌入此位置</div>
                                        </div>
                                        <span class="shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full bg-vermilion text-white">預留空位</span>
                                    </div>
                                `;
                            }
                            return `
                                <div data-overview-id="${a.id}"
                                     draggable="true"
                                     ondragstart="handlePuzzleDragStart(event, ${d}, ${a.origIdx})"
                                     ondragend="handlePuzzleDragEnd()"
                                     ondragover="handleOverviewCardDragOver(event, ${d}, ${slotIdx})"
                                     ondrop="handlePuzzleDropToDay(event, ${d})"
                                     class="bg-white border border-stone-200 hover:border-vermilion/60 rounded-xl p-2.5 text-xs shadow-2xs cursor-grab active:cursor-grabbing flex items-center justify-between gap-1.5 select-none">
                                    <div class="min-w-0 flex-1">
                                        <div class="font-bold text-indigoJp leading-snug">${a.title}</div>
                                        <div class="text-[10px] text-stone-400 mt-0.5">${a.tag || '景點'}・${a.duration || 90} 分</div>
                                    </div>
                                    <div class="flex flex-col gap-0.5 shrink-0">
                                        <button type="button" onclick="event.stopPropagation(); moveActivityOrder(${d}, ${a.origIdx}, -1)" ${a.origIdx === 0 ? 'disabled' : ''} title="上移順序" class="px-1.5 py-0.5 rounded bg-washi hover:bg-stone-200 disabled:opacity-30 text-[10px] font-bold text-stone-600 cursor-pointer">↑</button>
                                        <button type="button" onclick="event.stopPropagation(); moveActivityOrder(${d}, ${a.origIdx}, 1)" ${a.origIdx === rawActs.length - 1 ? 'disabled' : ''} title="下移順序" class="px-1.5 py-0.5 rounded bg-washi hover:bg-stone-200 disabled:opacity-30 text-[10px] font-bold text-stone-600 cursor-pointer">↓</button>
                                    </div>
                                </div>
                            `;
                        }).join('') || '<div class="text-[11px] text-stone-400 text-center py-4 border border-dashed border-stone-200 rounded-xl">可拖曳拼圖至此天</div>'}
                    </div>
                </div>
                <div class="bg-slate-100/90 border border-slate-200 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-700 truncate mt-1.5" title="${endAnchor}">
                    ${endAnchor}
                </div>
            </div>
        `;
    }).join('');
}

function toggleTrashBinDrawer() {
    appState.trashDrawerOpen = !appState.trashDrawerOpen;
    renderTrashBinUI();
}
function restoreFromTrashBin(idx) {
    const [item] = (appState.trashBin || []).splice(idx, 1);
    if (!item) return;
    const d = appState.activeDay || item.originalDay || 1;
    if (!appState.activitiesByDay[d]) appState.activitiesByDay[d] = [];
    appState.activitiesByDay[d].push({ id: item.id || ('act-' + Date.now()), title: item.title, tag: item.tag, duration: item.duration, note: item.note });
    saveState();
    renderAll();
}
function emptyPuzzleTrashBin() {
    appState.trashBin = [];
    saveState();
    renderTrashBinUI();
}
function renderTrashBinUI() {
    const bar = document.getElementById('puzzle-trash-bin-bar');
    const countBadge = document.getElementById('trash-bin-count-badge');
    const listEl = document.getElementById('puzzle-trash-bin-list');
    const bin = appState.trashBin || [];
    if (bar) bar.classList.toggle('hidden', bin.length === 0);
    if (countBadge) countBadge.textContent = `${bin.length} 塊`;
    if (listEl) {
        listEl.classList.toggle('hidden', !appState.trashDrawerOpen);
        listEl.innerHTML = bin.map((item, idx) => `
            <div class="flex items-center justify-between bg-white px-3 py-2 rounded-xl border border-stone-200 text-xs">
                <span class="truncate font-bold text-stone-700 mr-2">${item.title}</span>
                <button type="button" onclick="restoreFromTrashBin(${idx})" class="shrink-0 text-[11px] font-bold text-matcha hover:underline cursor-pointer">↩️ 放回 Day ${appState.activeDay}</button>
            </div>
        `).join('');
    }
}

// =========================================================
// 區塊三：推薦拼圖庫（直連 db.json 與本機 TTL 快取）
// =========================================================
function setRecFilter(filter) {
    appState.recFilter = filter;
    ['all', 'event', 'spot'].forEach(f => {
        const btn = document.getElementById(`rec-filter-${f}`);
        if (btn) {
            btn.className = f === filter
                ? 'px-3 py-1 rounded-full text-xs font-bold bg-indigoJp text-white cursor-pointer'
                : 'px-3 py-1 rounded-full text-xs font-bold bg-washi text-stone-600 hover:text-indigoJp border border-stone-200 cursor-pointer';
        }
    });
    loadBuiltinRecommendations();
}

async function fetchPlacePhotoForCard(queryTitle, domId) {
    const cleanTitle = String(queryTitle || '').trim();
    if (!cleanTitle || !userConfig.gmapsKey || photoCache[cleanTitle] !== undefined || pendingPhotoQueries[cleanTitle]) return;

    const cachedPhoto = persistentGmapsCache.photos[cleanTitle];
    if (cachedPhoto && (Date.now() - cachedPhoto.ts) < GMAPS_CACHE_TTL_MS) {
        const url = cachedPhoto.photoName
            ? `https://places.googleapis.com/v1/${cachedPhoto.photoName}/media?maxWidthPx=600&key=${userConfig.gmapsKey}`
            : '';
        photoCache[cleanTitle] = url;
        if (url) {
            const el = document.getElementById(domId);
            if (el) {
                el.style.backgroundImage = `url('${url}')`;
                el.parentElement?.classList.remove('hidden');
            }
        }
        return;
    }

    pendingPhotoQueries[cleanTitle] = true;
    photoCache[cleanTitle] = '';
    try {
        const resp = await fetch('https://places.googleapis.com/v1/places:searchText', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Goog-Api-Key': userConfig.gmapsKey,
                'X-Goog-FieldMask': 'places.photos'
            },
            body: JSON.stringify({ textQuery: `${cleanTitle} 日本`, maxResultCount: 1 })
        });
        const data = await resp.json();
        const photoName = data?.places?.[0]?.photos?.[0]?.name || '';
        persistentGmapsCache.photos[cleanTitle] = { photoName, ts: Date.now() };
        savePersistentGmapsCache();
        updateGmapsCacheStatsBadge();

        if (photoName) {
            const photoUrl = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=600&key=${userConfig.gmapsKey}`;
            photoCache[cleanTitle] = photoUrl;
            const el = document.getElementById(domId);
            if (el) {
                el.style.backgroundImage = `url('${photoUrl}')`;
                el.parentElement?.classList.remove('hidden');
            }
        }
    } catch (e) {
    } finally {
        delete pendingPhotoQueries[cleanTitle];
    }
}

function loadBuiltinRecommendations() {
    if (currentViewScreen !== 'edit') return;
    const grid = document.getElementById('recommendations-grid');
    if (!grid) return;

    const targetRegs = new Set([appState.region, ...(appState.extraRegions || [])]);
    const tripMonth = Number((appState.startDate || '2026-12-18').split('-')[1]) || 12;
    const totalDays = getTotalDays();

    const googleFetchedItems = [];
    targetRegs.forEach(regId => {
        if (Array.isArray(googleTopSpotsCache[regId])) googleFetchedItems.push(...googleTopSpotsCache[regId]);
    });

    const allItems = [
        ...(appState.customRecItems || []),
        ...(cloudData.events || []),
        ...googleFetchedItems
    ];

    const addedTitles = new Set();
    Object.values(appState.activitiesByDay || {}).forEach(dayList => {
        (dayList || []).forEach(act => {
            if (act && act.title) addedTitles.add(String(act.title).trim());
        });
    });

    const seen = new Set();
    const filtered = [];
    for (const item of allItems) {
        if (addedTitles.has(String(item.title || '').trim())) continue;
        if (!targetRegs.has(item.region) && item.region !== 'custom') continue;
        if (appState.recFilter !== 'all' && item.type !== appState.recFilter) continue;
        const key = `${item.region}::${item.title}`;
        if (seen.has(key)) continue;
        seen.add(key);
        filtered.push(item);
    }

    filtered.sort((a, b) => {
        const aSeason = (a.months || []).includes(tripMonth) ? 1 : 0;
        const bSeason = (b.months || []).includes(tripMonth) ? 1 : 0;
        return bSeason - aSeason;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `<div class="col-span-full text-center py-8 text-xs text-stone-400 bg-washi rounded-2xl border border-dashed border-stone-200">目前此篩選條件下的景點已全數加入行程，或正在載入 db.json 資料...</div>`;
        window._currentRecItems = [];
        return;
    }

    const dayOptionsHtml = Array.from({ length: totalDays }, (_, i) => i + 1)
        .map(d => `<option value="${d}" ${d === appState.activeDay ? 'selected' : ''}>Day ${d} (${getDateLabelForDay(d)})</option>`).join('');

    grid.innerHTML = filtered.map((item, idx) => {
        const isSeasonal = (item.months || []).includes(tripMonth) && (item.months || []).length < 12;
        const regName = REGIONS_META.find(r => r.id === item.region)?.name || '精選推薦';
        const periodLabel = item.periodText || (Array.isArray(item.months) && item.months.length < 12 ? `${item.months.join('・')}月限定` : '四季皆宜');
        const locText = item.location || `${regName}・建議停留 ${item.duration || 90} 分鐘`;
        const ratingBadge = item.rating
            ? `<span class="inline-flex items-center gap-0.5 font-mono font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">⭐ ${Number(item.rating).toFixed(1)}${item.userRatingCount ? ` (${item.userRatingCount.toLocaleString()})` : ''}</span>`
            : '';
        const cardId = `rec-puzzle-card-${idx}`;
        const bgImgId = `rec-puzzle-bg-${idx}`;
        const initialBg = photoCache[item.title] || item.photoUrl || '';

        return `
            <div id="${cardId}" class="jigsaw-tile relative bg-white rounded-2xl border-2 ${isSeasonal ? 'border-[#E8B84B]' : 'border-stone-200'} p-4 flex flex-col justify-between gap-3.5 shadow-xs overflow-visible">
                <span aria-hidden="true" class="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-white border-2 ${isSeasonal ? 'border-[#E8B84B]' : 'border-stone-200'} z-20"></span>
                <span aria-hidden="true" class="pointer-events-none absolute top-1/2 -right-3 -translate-y-1/2 w-6 h-6 rounded-full bg-[#FAF8F5] border-l-2 ${isSeasonal ? 'border-[#E8B84B]' : 'border-stone-200'} z-20"></span>

                <div class="${initialBg ? '' : 'hidden'} pointer-events-none absolute inset-0 rounded-2xl overflow-hidden z-0">
                    <div id="${bgImgId}" class="absolute inset-y-0 right-0 w-[72%] bg-cover bg-center opacity-80 transition-opacity duration-500" style="${initialBg ? `background-image:url('${initialBg}');` : ''} -webkit-mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 38%, black 100%); mask-image: linear-gradient(to right, transparent 0%, rgba(0,0,0,0.45) 38%, black 100%);"></div>
                    <div class="absolute inset-0 bg-gradient-to-r from-white via-white/75 to-transparent"></div>
                </div>

                <div class="relative z-10 space-y-2 pr-2">
                    <div class="flex items-center gap-1.5 flex-wrap text-[11px]">
                        ${isSeasonal ? `<span class="inline-flex items-center gap-1 font-bold px-2.5 py-0.5 rounded-full bg-[#E69D1E] text-white shadow-2xs">🔥 當季限定</span>` : `<span class="inline-flex items-center font-bold px-2.5 py-0.5 rounded-full bg-indigoJp/10 text-indigoJp">${regName}</span>`}
                        <span class="font-bold px-2.5 py-0.5 rounded-full bg-[#FBEAE8] text-[#B84A39]">${item.tag || '經典景點'}</span>
                        ${ratingBadge}
                        <span class="font-medium text-stone-600">${periodLabel}</span>
                    </div>

                    <h4 class="font-serif font-bold text-[16px] sm:text-[17px] text-[#1F2937] leading-snug tracking-tight">${item.title}</h4>

                    <div class="flex items-center gap-1 text-xs font-medium text-stone-600">
                        <span class="text-vermilion shrink-0">📍</span>
                        <span class="truncate">${locText}</span>
                    </div>

                    <p class="text-xs text-stone-600 leading-relaxed line-clamp-2">${item.note || '人氣必訪行程拼圖，可自由調整停留時間'}</p>
                </div>

                <div class="relative z-10 pt-2.5 border-t border-dashed border-stone-200 flex items-center justify-between gap-2">
                    <select id="rec-day-select-${idx}" aria-label="選擇嵌入天數" class="flex-1 min-w-0 bg-white/95 hover:bg-stone-50 border border-stone-300 rounded-xl px-2.5 py-2 text-xs font-bold text-[#1F2937] cursor-pointer focus:outline-none focus:border-indigoJp">
                        ${dayOptionsHtml}
                    </select>
                    <button type="button" onclick="addRecommendedFromCard(${idx})" class="shrink-0 bg-[#D14836] hover:bg-[#B83928] text-white font-bold text-xs px-4 py-2 rounded-xl shadow-xs transition-colors cursor-pointer">
                        ＋ 嵌入拼圖
                    </button>
                </div>
            </div>
        `;
    }).join('');
    window._currentRecItems = filtered;
}

async function fetchGoogleTopRatedSpots(forceRefresh = false, targetRegionId = null) {
    const regId = targetRegionId || appState.region || 'kansai';
    if (!userConfig.gmapsKey) {
        if (forceRefresh) openApiKeyModal();
        return;
    }

    const cachedEntry = persistentGmapsCache.topSpots[regId];
    if (!forceRefresh && cachedEntry && (Date.now() - cachedEntry.ts) < GMAPS_CACHE_TTL_MS) {
        googleTopSpotsCache[regId] = cachedEntry.items.map(it => ({
            ...it,
            photoUrl: it.photoName
                ? `https://places.googleapis.com/v1/${it.photoName}/media?maxWidthPx=600&key=${userConfig.gmapsKey}`
                : (it.photoUrl || '')
        }));
        loadBuiltinRecommendations();
        return;
    }
    if (googleTopSpotsLoading[regId]) return;
    googleTopSpotsLoading[regId] = true;

    const btn = document.getElementById('rec-refresh-gmaps-btn');
    if (btn && forceRefresh) btn.textContent = '⏳ 搜尋 4★+ 景點中...';

    const meta = REGIONS_META.find(r => r.id === regId) || REGIONS_META[0];
    const queries = [
        `${meta.desc.split('・')[0]} 必去 觀光景點 神社 夜景`,
        `${meta.desc.split('・')[0]} 必吃 名店 美食街`
    ];

    try {
        const collected = [];
        for (let qi = 0; qi < queries.length; qi++) {
            const resp = await fetch('https://places.googleapis.com/v1/places:searchText', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Goog-Api-Key': userConfig.gmapsKey,
                    'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.photos,places.editorialSummary'
                },
                body: JSON.stringify({ textQuery: queries[qi], minRating: 4.0, languageCode: 'zh-TW', maxResultCount: 8 })
            });
            const data = await resp.json();
            const places = Array.isArray(data?.places) ? data.places : [];
            places.forEach((p, idx) => {
                const rating = Number(p.rating || 0);
                const title = p.displayName?.text || '';
                if (!title || rating < 4.0) return;
                const photoName = p.photos?.[0]?.name || '';
                const photoUrl = photoName ? `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=600&key=${userConfig.gmapsKey}` : '';
                if (photoName) {
                    photoCache[title] = photoUrl;
                    persistentGmapsCache.photos[title] = { photoName, ts: Date.now() };
                }
                collected.push({
                    id: `gmaps-${regId}-${qi}-${idx}-${title}`,
                    region: regId,
                    type: 'spot',
                    months: [1,2,3,4,5,6,7,8,9,10,11,12],
                    tag: qi === 1 ? '4★+ 美食' : '4★+ 名勝',
                    periodText: 'Google 高分推薦',
                    rating,
                    userRatingCount: Number(p.userRatingCount || 0),
                    location: (p.formattedAddress || '').replace(/^日本、?/, ''),
                    title,
                    duration: 90,
                    note: p.editorialSummary?.text || `Google Maps 評價 ${rating.toFixed(1)} 星人氣推薦地點`,
                    photoName,
                    photoUrl
                });
            });
        }
        googleTopSpotsCache[regId] = collected;
        persistentGmapsCache.topSpots[regId] = {
            ts: Date.now(),
            items: collected.map(({ photoUrl, ...rest }) => rest)
        };
        savePersistentGmapsCache();
        updateGmapsCacheStatsBadge();
        loadBuiltinRecommendations();
    } catch (e) {
    } finally {
        googleTopSpotsLoading[regId] = false;
        if (btn) btn.textContent = '⭐ 探索 4★+ 熱門';
    }
}

// =========================================================
// 記帳本、搜尋、彈窗與雲端同步
// =========================================================
let editingFixedExpenseId = null;
let editingJrPassCost = false;
let editingDayExpenseKey = null;
let activeReceiptTarget = null; // { day, id }

function escapeExpenseHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

function getPayerOptionsList() {
    const travelers = Math.max(1, Number(appState.travelers || 2));
    const list = [];
    for (let i = 1; i <= travelers; i++) {
        list.push(`旅伴 ${i}`);
    }
    list.push('共同分攤');
    return list;
}

function renderPayerSelectOptions() {
    const options = getPayerOptionsList();
    const html = options.map(p => `<option value="${p}">👤 ${p}</option>`).join('');
    ['fixed-expense-payer', 'expense-payer'].forEach(selId => {
        const el = document.getElementById(selId);
        if (!el) return;
        const prev = el.value;
        el.innerHTML = html;
        if (options.includes(prev)) el.value = prev;
        else el.value = options[0];
    });
}

function addFixedExpenseRecord() {
    const type = document.getElementById('fixed-expense-type')?.value || '機票費用';
    const item = (document.getElementById('fixed-expense-item')?.value || '').trim();
    const payer = document.getElementById('fixed-expense-payer')?.value || getPayerOptionsList()[0];
    const currency = document.getElementById('fixed-expense-currency')?.value || 'TWD';
    const amount = Number(document.getElementById('fixed-expense-amount')?.value || 0);
    if (!item || amount <= 0) return;
    appState.fixedExpenses.push({ id: 'fx-' + Date.now(), type, item, payer, currency, amount });
    document.getElementById('fixed-expense-item').value = '';
    document.getElementById('fixed-expense-amount').value = '';
    saveState();
    renderExpenseSummary();
}

let pendingDeleteAction = null;

function syncHotelToFixedExpense(day, hotelName, forceRestore = false) {
    const d = Number(day || 0);
    if (!d) return;
    if (!Array.isArray(appState.fixedExpenses)) appState.fixedExpenses = [];
    if (!Array.isArray(appState.dismissedHotelExpenseDays)) appState.dismissedHotelExpenseDays = [];

    const cleanName = String(hotelName || '').trim();
    const targetId = `fx-hotel-day-${d}`;
    const existingIdx = appState.fixedExpenses.findIndex(f => f.id === targetId || Number(f.hotelDay) === d);

    if (forceRestore) {
        appState.dismissedHotelExpenseDays = appState.dismissedHotelExpenseDays.filter(x => Number(x) !== d);
    }

    if (!cleanName) {
        if (existingIdx >= 0 && Number(appState.fixedExpenses[existingIdx].amount || 0) === 0) {
            appState.fixedExpenses.splice(existingIdx, 1);
        }
        return;
    }

    if (appState.dismissedHotelExpenseDays.includes(d) && !forceRestore) return;

    if (existingIdx >= 0) {
        appState.fixedExpenses[existingIdx].type = '住宿費用';
        appState.fixedExpenses[existingIdx].item = cleanName;
        appState.fixedExpenses[existingIdx].hotelDay = d;
    } else {
        appState.fixedExpenses.push({
            id: targetId,
            type: '住宿費用',
            item: cleanName,
            hotelDay: d,
            payer: getPayerOptionsList()[0],
            currency: 'TWD',
            amount: 0
        });
    }
}

function syncAllDayHotelsToFixedExpenses() {
    const totalDays = getTotalDays();
    const hotels = appState.dayHotels || {};
    Object.entries(hotels).forEach(([dayStr, name]) => {
        const d = Number(dayStr);
        if (d >= 1 && d < totalDays && String(name || '').trim()) {
            syncHotelToFixedExpense(d, name, false);
        }
    });
}

function removeLocalReceiptPhoto(recordId) {
    try {
        const map = JSON.parse(localStorage.getItem(RECEIPT_PHOTO_CACHE_KEY) || '{}');
        if (map[recordId]) {
            delete map[recordId];
            localStorage.setItem(RECEIPT_PHOTO_CACHE_KEY, JSON.stringify(map));
        }
    } catch (e) {}
}

async function deleteReceiptTextFromGitHub(recordId) {
    const token = (userConfig.githubToken || '').trim();
    if (!token || !recordId) return false;
    const owner = (userConfig.githubUser || 'JHANSIANGJYUN').trim();
    const repo = (userConfig.githubRepo || 'travel-puzzle').trim();
    const code = (appState.tripCode || userConfig.syncCode || DEFAULT_SYNC_CODE).trim().toUpperCase();
    const filePath = `receipts/${code}/${recordId}.txt`;
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;
    const autoSaveEl = document.getElementById('auto-save-status');

    try {
        const getResp = await fetch(apiUrl, {
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
        });
        if (!getResp.ok) return false;
        const existing = await getResp.json();
        if (!existing?.sha) return false;

        const delResp = await fetch(apiUrl, {
            method: 'DELETE',
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: 'application/vnd.github+json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                message: `Delete receipt text for ${code}/${recordId}`,
                sha: existing.sha
            })
        });
        if (!delResp.ok) throw new Error(`HTTP ${delResp.status}`);
        if (autoSaveEl) autoSaveEl.textContent = `🗑️ 已同步刪除 GitHub 明細 (${recordId}.txt)`;
        return true;
    } catch (err) {
        console.warn('刪除 GitHub 明細文字檔失敗:', err);
        if (autoSaveEl) autoSaveEl.textContent = `⚠️ 本地已刪除，但 GitHub 刪除失敗`;
        return false;
    }
}

function openDeleteConfirmModal(message, actionObj) {
    pendingDeleteAction = actionObj;
    const msgEl = document.getElementById('confirm-delete-message');
    if (msgEl) msgEl.textContent = message;
    document.getElementById('confirm-delete-modal')?.classList.remove('hidden');
}

function closeDeleteConfirmModal() {
    pendingDeleteAction = null;
    document.getElementById('confirm-delete-modal')?.classList.add('hidden');
}

function confirmDeleteExpenseAction() {
    const action = pendingDeleteAction;
    closeDeleteConfirmModal();
    if (!action) return;
    if (action.kind === 'fixed') executeRemoveFixedExpense(action.id);
    else if (action.kind === 'day') executeRemoveDayExpense(action.day, action.id);
}

function executeRemoveFixedExpense(id) {
    if (editingFixedExpenseId === id) editingFixedExpenseId = null;
    const target = (appState.fixedExpenses || []).find(f => f.id === id);
    if (target?.hotelDay) {
        if (!Array.isArray(appState.dismissedHotelExpenseDays)) appState.dismissedHotelExpenseDays = [];
        if (!appState.dismissedHotelExpenseDays.includes(Number(target.hotelDay))) {
            appState.dismissedHotelExpenseDays.push(Number(target.hotelDay));
        }
    }
    appState.fixedExpenses = (appState.fixedExpenses || []).filter(f => f.id !== id);
    saveState();
    renderExpenseSummary();
}

function removeFixedExpense(id) {
    const target = (appState.fixedExpenses || []).find(f => f.id === id);
    if (!target) return;
    const dayTag = target.hotelDay ? `Day ${target.hotelDay} 住宿・` : '';
    const currPrefix = target.currency === 'TWD' ? 'NT$' : '¥';
    openDeleteConfirmModal(
        `確定要刪除「${target.type}（${dayTag}${target.item}・${currPrefix}${Number(target.amount || 0).toLocaleString()}）」嗎？`,
        { kind: 'fixed', id }
    );
}

function startEditFixedExpense(id) {
    editingFixedExpenseId = id;
    editingJrPassCost = false;
    renderExpenseSummary();
}

function cancelEditFixedExpense() {
    editingFixedExpenseId = null;
    renderExpenseSummary();
}

function saveEditFixedExpense(id) {
    const target = (appState.fixedExpenses || []).find(f => f.id === id);
    if (!target) return;
    const type = document.getElementById(`edit-fixed-type-${id}`)?.value || target.type;
    const item = (document.getElementById(`edit-fixed-item-${id}`)?.value || '').trim();
    const payer = document.getElementById(`edit-fixed-payer-${id}`)?.value || target.payer || getPayerOptionsList()[0];
    const currency = document.getElementById(`edit-fixed-currency-${id}`)?.value || target.currency;
    const amount = Number(document.getElementById(`edit-fixed-amount-${id}`)?.value);
    if (!item || !Number.isFinite(amount) || amount < 0) return;
    target.type = type;
    target.item = item;
    target.payer = payer;
    target.currency = currency;
    target.amount = amount;
    editingFixedExpenseId = null;
    saveState();
    renderExpenseSummary();
}

function startEditJrPassCost() {
    editingJrPassCost = true;
    editingFixedExpenseId = null;
    renderExpenseSummary();
}

function cancelEditJrPassCost() {
    editingJrPassCost = false;
    renderExpenseSummary();
}

function saveEditJrPassCost() {
    const amount = Number(document.getElementById('edit-jr-pass-amount-input')?.value);
    if (!Number.isFinite(amount) || amount < 0) return;
    appState.jrPassCostOverrideJpy = Math.round(amount);
    editingJrPassCost = false;
    saveState();
    renderExpenseSummary();
}

function resetJrPassCostOverride() {
    appState.jrPassCostOverrideJpy = null;
    editingJrPassCost = false;
    saveState();
    renderExpenseSummary();
}

function formatJpySigned(amount) {
    const n = Math.round(Number(amount || 0));
    return n < 0 ? `-¥${Math.abs(n).toLocaleString()}` : `¥${n.toLocaleString()}`;
}

function addExpenseRecord() {
    const selDay = Number(document.getElementById('expense-day-select')?.value || 0);
    const day = selDay || appState.expenseSelectedDay || appState.activeDay || 1;
    appState.expenseSelectedDay = day;
    const category = document.getElementById('expense-category')?.value || '🍜 美食餐飲';
    const payer = document.getElementById('expense-payer')?.value || getPayerOptionsList()[0];
    const item = (document.getElementById('expense-item-name')?.value || '').trim();
    const rawVal = document.getElementById('expense-amount-jpy')?.value;
    const amountJpy = Number(rawVal);
    if (!item || rawVal === '' || !Number.isFinite(amountJpy) || amountJpy === 0) return;
    if (!appState.expensesByDay[day]) appState.expensesByDay[day] = [];
    appState.expensesByDay[day].push({ id: 'ex-' + Date.now(), category, payer, item, amountJpy: Math.round(amountJpy) });
    document.getElementById('expense-item-name').value = '';
    document.getElementById('expense-amount-jpy').value = '';
    saveState();
    renderExpenseSummary();
}

function handleExpenseDaySelectChange(val) {
    appState.expenseSelectedDay = Math.max(1, Number(val) || 1);
    editingDayExpenseKey = null;
    saveState();
    renderExpenseSummary();
}

function executeRemoveDayExpense(day, id) {
    if (editingDayExpenseKey === `${day}:${id}`) editingDayExpenseKey = null;
    const target = (appState.expensesByDay[day] || []).find(e => e.id === id);
    appState.expensesByDay[day] = (appState.expensesByDay[day] || []).filter(e => e.id !== id);
    removeLocalReceiptPhoto(id);
    saveState();
    renderExpenseSummary();
    if (target?.receiptTextUrl && userConfig.githubToken) {
        deleteReceiptTextFromGitHub(id);
    }
}

function removeDayExpense(day, id) {
    const target = (appState.expensesByDay[day] || []).find(e => e.id === id);
    if (!target) return;
    const cloudHint = target.receiptTextUrl ? '（將同步刪除 GitHub 雲端明細文字檔）' : '';
    openDeleteConfirmModal(
        `確定要刪除「Day ${day}・${target.category} ${target.item}（¥${Number(target.amountJpy || 0).toLocaleString()}）」嗎？${cloudHint}`,
        { kind: 'day', day, id }
    );
}

function startEditDayExpense(day, id) {
    editingDayExpenseKey = `${day}:${id}`;
    renderExpenseSummary();
}

function cancelEditDayExpense() {
    editingDayExpenseKey = null;
    renderExpenseSummary();
}

function saveEditDayExpense(day, id) {
    const rec = (appState.expensesByDay[day] || []).find(e => e.id === id);
    if (!rec) return;
    const category = document.getElementById(`edit-day-cat-${id}`)?.value || rec.category;
    const payer = document.getElementById(`edit-day-payer-${id}`)?.value || rec.payer || getPayerOptionsList()[0];
    const item = (document.getElementById(`edit-day-item-${id}`)?.value || '').trim();
    const rawVal = document.getElementById(`edit-day-amount-${id}`)?.value;
    const amountJpy = Number(rawVal);
    if (!item || rawVal === '' || !Number.isFinite(amountJpy) || amountJpy === 0) return;
    rec.category = category;
    rec.payer = payer;
    rec.item = item;
    rec.amountJpy = Math.round(amountJpy);
    editingDayExpenseKey = null;
    saveState();
    renderExpenseSummary();
}

function renderExpenseSummary() {
    const totalDays = getTotalDays();
    let day = Number(appState.expenseSelectedDay || appState.activeDay || 1);
    if (day > totalDays) day = totalDays;
    appState.expenseSelectedDay = day;
    const rate = Number(appState.jpyRate || 0.215);
    const travelers = Number(appState.travelers || 2);
    const payerOptions = getPayerOptionsList();
    renderPayerSelectOptions();

    const daySelectEl = document.getElementById('expense-day-select');
    const dayTitle = document.getElementById('expense-day-list-title');
    if (daySelectEl) {
        daySelectEl.innerHTML = Array.from({ length: totalDays }, (_, i) => i + 1)
            .map(d => `<option value="${d}" ${d === day ? 'selected' : ''}>Day ${d} 開銷</option>`).join('');
    }
    if (dayTitle) dayTitle.textContent = `Day ${day}（${getDateLabelForDay(day)}）消費明細`;

    const passes = cloudData.jrPasses || DEFAULT_JR_PASSES;
    const p1 = passes.find(p => p.id === appState.jrPassId);
    const p2 = appState.useSecondJrPass ? passes.find(p => p.id === appState.jrPassId2) : null;
    const autoPassJpy = appState.useJrPass && !appState.drivingMode
        ? ((p1?.priceJpy || 0) + (p2?.priceJpy || 0)) * travelers
        : 0;
    const hasJrPassOverride = appState.jrPassCostOverrideJpy !== null
        && appState.jrPassCostOverrideJpy !== undefined
        && Number(appState.jrPassCostOverrideJpy) >= 0;
    const jrPassTotalJpy = appState.useJrPass && !appState.drivingMode
        ? (hasJrPassOverride ? Number(appState.jrPassCostOverrideJpy) : autoPassJpy)
        : 0;

    const fixedListEl = document.getElementById('fixed-expense-list');
    let fixedTwdTotal = 0;
    let fixedJpyTotal = 0;
    const payerTwdMap = {};
    const addPayerTwd = (payerName, twdVal) => {
        const key = payerName || payerOptions[0];
        payerTwdMap[key] = (payerTwdMap[key] || 0) + twdVal;
    };

    if (fixedListEl) {
        const fixedTypeOptions = ['機票費用', '住宿費用', '📱 eSIM', '🛡️ 旅遊保險'];
        let jrPassRowHtml = '';
        if (appState.useJrPass && !appState.drivingMode) {
            const passTitle = [p1?.name, p2?.name].filter(Boolean).join(' ＋ ') || 'JR PASS';
            if (editingJrPassCost) {
                jrPassRowHtml = `
                    <div id="fixed-jr-pass-row" class="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/80 px-3 py-2 rounded-lg border border-emerald-300 text-xs">
                        <span class="font-bold text-emerald-900">🚄 JR PASS・${escapeExpenseHtml(passTitle)}（${travelers} 人）</span>
                        <div class="flex items-center gap-1.5">
                            <span class="text-stone-500 font-mono">¥</span>
                            <input type="number" id="edit-jr-pass-amount-input" value="${jrPassTotalJpy}" min="0" class="w-24 bg-white border border-emerald-400 rounded-lg px-2 py-1 text-xs font-mono font-bold text-indigoJp">
                            <button type="button" onclick="saveEditJrPassCost()" class="bg-indigoJp text-white font-bold px-2.5 py-1 rounded-lg cursor-pointer">儲存</button>
                            <button type="button" onclick="cancelEditJrPassCost()" class="bg-stone-200 text-stone-700 font-bold px-2 py-1 rounded-lg cursor-pointer">取消</button>
                        </div>
                    </div>
                `;
            } else {
                jrPassRowHtml = `
                    <div id="fixed-jr-pass-row" class="flex flex-wrap items-center justify-between gap-2 bg-emerald-50/70 px-3 py-1.5 rounded-lg border border-emerald-200 text-xs">
                        <span><strong>🚄 JR PASS</strong>・${escapeExpenseHtml(passTitle)}（${travelers} 人${hasJrPassOverride ? '・已自訂金額' : '・自動套用'}）</span>
                        <div class="flex items-center gap-2">
                            <span id="fixed-jr-pass-amount-display" class="font-mono font-bold text-indigoJp">¥${jrPassTotalJpy.toLocaleString()} <span class="text-[10px] text-stone-500 font-normal">(約 NT$${Math.round(jrPassTotalJpy * rate).toLocaleString()})</span></span>
                            <button type="button" id="edit-jr-pass-btn" onclick="startEditJrPassCost()" class="text-indigoJp hover:text-vermilion font-bold cursor-pointer">✏️ 修改</button>
                            ${hasJrPassOverride ? `<button type="button" onclick="resetJrPassCostOverride()" class="text-stone-500 hover:text-indigoJp underline cursor-pointer">↺ 恢復預設</button>` : ''}
                        </div>
                    </div>
                `;
            }
        }

        const fixedRowsHtml = (appState.fixedExpenses || []).map(f => {
            const payerLabel = f.payer || payerOptions[0];
            const twd = f.currency === 'TWD' ? f.amount : Math.round(f.amount * rate);
            fixedTwdTotal += twd;
            if (f.currency === 'JPY') fixedJpyTotal += f.amount;
            addPayerTwd(payerLabel, twd);

            if (editingFixedExpenseId === f.id) {
                const typeOpts = fixedTypeOptions.map(t => `<option value="${t}" ${f.type === t ? 'selected' : ''}>${t}</option>`).join('');
                const payerOpts = payerOptions.map(p => `<option value="${p}" ${payerLabel === p ? 'selected' : ''}>👤 ${p}</option>`).join('');
                return `
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center bg-amber-50/70 px-3 py-2 rounded-lg border border-amber-300 text-xs">
                        <div class="sm:col-span-2">
                            <select id="edit-fixed-type-${f.id}" class="w-full bg-white border border-stone-300 rounded-lg px-2 py-1 text-xs font-bold text-indigoJp">${typeOpts}</select>
                        </div>
                        <div class="sm:col-span-3">
                            <input type="text" id="edit-fixed-item-${f.id}" value="${escapeExpenseHtml(f.item)}" class="w-full bg-white border border-stone-300 rounded-lg px-2 py-1 text-xs">
                        </div>
                        <div class="sm:col-span-2">
                            <select id="edit-fixed-payer-${f.id}" class="w-full bg-white border border-stone-300 rounded-lg px-1.5 py-1 text-xs font-bold text-indigoJp">${payerOpts}</select>
                        </div>
                        <div class="sm:col-span-2">
                            <select id="edit-fixed-currency-${f.id}" class="w-full bg-white border border-stone-300 rounded-lg px-1.5 py-1 text-xs font-bold">
                                <option value="TWD" ${f.currency === 'TWD' ? 'selected' : ''}>TWD</option>
                                <option value="JPY" ${f.currency === 'JPY' ? 'selected' : ''}>JPY</option>
                            </select>
                        </div>
                        <div class="sm:col-span-2">
                            <input type="number" id="edit-fixed-amount-${f.id}" value="${f.amount}" min="0" class="w-full bg-white border border-stone-300 rounded-lg px-2 py-1 text-xs font-mono font-bold">
                        </div>
                        <div class="sm:col-span-1 flex items-center justify-end gap-1">
                            <button type="button" onclick="saveEditFixedExpense('${f.id}')" class="bg-indigoJp text-white font-bold px-2 py-1 rounded-lg cursor-pointer">存</button>
                            <button type="button" onclick="cancelEditFixedExpense()" class="bg-stone-200 text-stone-700 font-bold px-2 py-1 rounded-lg cursor-pointer">✕</button>
                        </div>
                    </div>
                `;
            }

            const hotelDayBadge = f.hotelDay
                ? `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">🏨 Day ${Number(f.hotelDay)} 住宿</span>`
                : '';
            const amountLabel = Number(f.amount || 0) === 0 && f.hotelDay
                ? `<span class="font-mono font-bold text-amber-700">待填金額 (${f.currency === 'TWD' ? 'NT$' : '¥'}0)</span>`
                : `<span class="font-mono font-bold text-indigoJp">${f.currency === 'TWD' ? 'NT$' : '¥'}${Number(f.amount || 0).toLocaleString()}</span>`;

            return `
                <div class="flex flex-wrap items-center justify-between gap-2 bg-white px-3 py-1.5 rounded-lg border border-stone-200 text-xs">
                    <div class="flex items-center flex-wrap gap-1.5">
                        <span><strong>${escapeExpenseHtml(f.type)}</strong></span>
                        ${hotelDayBadge}
                        <span>・${escapeExpenseHtml(f.item)}</span>
                        <span class="px-1.5 py-0.5 rounded bg-indigoJp/10 text-indigoJp text-[10px] font-bold">👤 ${escapeExpenseHtml(payerLabel)}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        ${amountLabel}
                        <button type="button" onclick="startEditFixedExpense('${f.id}')" class="text-indigoJp hover:text-vermilion font-bold cursor-pointer">✏️ 修改</button>
                        <button type="button" onclick="removeFixedExpense('${f.id}')" class="text-stone-400 hover:text-vermilion font-bold cursor-pointer">✕</button>
                    </div>
                </div>
            `;
        }).join('');

        fixedListEl.innerHTML = jrPassRowHtml + fixedRowsHtml;
    }

    const dayRecords = appState.expensesByDay[day] || [];
    const dayJpy = dayRecords.reduce((sum, r) => sum + Number(r.amountJpy || 0), 0);
    const subEl = document.getElementById('expense-day-subtotal');
    if (subEl) subEl.textContent = `¥${dayJpy.toLocaleString()} (約 NT$${Math.round(dayJpy * rate).toLocaleString()})`;

    const recListEl = document.getElementById('expense-day-records-list');
    if (recListEl) {
        const dayCategoryOptions = ['🍜 美食餐飲', '🎟️ 門票', '🛍️ 購物伴手禮', '🚇 交通IC卡/計程車', '🎮 休閒娛樂', '📦 其他開銷'];
        recListEl.innerHTML = dayRecords.length ? dayRecords.map(r => {
            const payerLabel = r.payer || payerOptions[0];
            if (editingDayExpenseKey === `${day}:${r.id}`) {
                const catOpts = dayCategoryOptions.map(c => `<option value="${c}" ${r.category === c ? 'selected' : ''}>${c}</option>`).join('');
                const payerOpts = payerOptions.map(p => `<option value="${p}" ${payerLabel === p ? 'selected' : ''}>👤 ${p}</option>`).join('');
                return `
                    <div class="grid grid-cols-1 sm:grid-cols-12 gap-1.5 items-center bg-amber-50/70 px-2.5 py-2 rounded-lg border border-amber-300 text-xs">
                        <div class="sm:col-span-3">
                            <select id="edit-day-cat-${r.id}" class="w-full bg-white border border-stone-300 rounded-lg px-2 py-1 text-xs font-bold">${catOpts}</select>
                        </div>
                        <div class="sm:col-span-2">
                            <select id="edit-day-payer-${r.id}" class="w-full bg-white border border-stone-300 rounded-lg px-1.5 py-1 text-xs font-bold text-indigoJp">${payerOpts}</select>
                        </div>
                        <div class="sm:col-span-3">
                            <input type="text" id="edit-day-item-${r.id}" value="${escapeExpenseHtml(r.item)}" class="w-full bg-white border border-stone-300 rounded-lg px-2 py-1 text-xs">
                        </div>
                        <div class="sm:col-span-2">
                            <input type="number" id="edit-day-amount-${r.id}" value="${r.amountJpy}" class="w-full bg-white border border-stone-300 rounded-lg px-2 py-1 text-xs font-mono font-bold">
                        </div>
                        <div class="sm:col-span-2 flex items-center justify-end gap-1">
                            <button type="button" onclick="saveEditDayExpense(${day}, '${r.id}')" class="bg-indigoJp text-white font-bold px-2 py-1 rounded-lg cursor-pointer">儲存</button>
                            <button type="button" onclick="cancelEditDayExpense()" class="bg-stone-200 text-stone-700 font-bold px-2 py-1 rounded-lg cursor-pointer">取消</button>
                        </div>
                    </div>
                `;
            }
            const receiptCount = Array.isArray(r.receiptItems) ? r.receiptItems.length : 0;
            const hasPhotoOrText = Boolean(r.receiptTextUrl || getLocalReceiptPhoto(r.id));
            const receiptBadgeText = receiptCount > 0
                ? `🧾 ${receiptCount}項明細`
                : (hasPhotoOrText ? '📷 附收據' : '📷 拍收據');
            const isDiscountRow = Number(r.amountJpy || 0) < 0;
            return `
                <div class="flex flex-wrap items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs">
                    <div class="flex items-center flex-wrap gap-1.5">
                        <button type="button" onclick="openReceiptModal(${day}, '${r.id}')" class="text-left hover:text-indigoJp hover:underline font-medium cursor-pointer" title="點擊拍攝/上傳收據並檢視品項明細">
                            ${escapeExpenseHtml(r.category)} ${escapeExpenseHtml(r.item)}
                        </button>
                        <span class="px-1.5 py-0.5 rounded bg-indigoJp/10 text-indigoJp text-[10px] font-bold">👤 ${escapeExpenseHtml(payerLabel)}</span>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="font-mono font-bold ${isDiscountRow ? 'text-emerald-700' : 'text-vermilion'}">${formatJpySigned(r.amountJpy)}</span>
                        <button type="button" onclick="openReceiptModal(${day}, '${r.id}')" class="px-1.5 py-0.5 rounded bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold cursor-pointer">${receiptBadgeText}</button>
                        <button type="button" onclick="startEditDayExpense(${day}, '${r.id}')" class="text-indigoJp hover:text-vermilion font-bold cursor-pointer">✏️ 修改</button>
                        <button type="button" onclick="removeDayExpense(${day}, '${r.id}')" class="text-stone-400 hover:text-vermilion font-bold cursor-pointer">✕</button>
                    </div>
                </div>
            `;
        }).join('') : '<div class="text-xs text-stone-400 py-3 text-center">尚無消費紀錄</div>';
    }

    let allDaysJpy = 0;
    Object.values(appState.expensesByDay || {}).forEach(arr => {
        (arr || []).forEach(r => {
            const amt = Number(r.amountJpy || 0);
            allDaysJpy += amt;
            addPayerTwd(r.payer || payerOptions[0], Math.round(amt * rate));
        });
    });

    const transportJpy = appState.drivingMode
        ? (Number(appState.rentalCost || 0) + Number(appState.tollFuelCost || 0))
        : jrPassTotalJpy;

    const totalJpy = allDaysJpy + transportJpy + fixedJpyTotal;
    const grandTwd = fixedTwdTotal + Math.round((allDaysJpy + transportJpy) * rate);

    const bdEl = document.getElementById('expense-trip-breakdown');
    if (bdEl) {
        bdEl.innerHTML = `
            <div class="flex justify-between"><span>✈️🏨 機票與住宿：</span><span>NT$${fixedTwdTotal.toLocaleString()}</span></div>
            <div class="flex justify-between"><span>🚄🚗 PASS／租車費：</span><span>¥${transportJpy.toLocaleString()}</span></div>
            <div class="flex justify-between"><span>🍜🛍️ 每日當地開銷：</span><span>¥${allDaysJpy.toLocaleString()}</span></div>
        `;
    }

    const payerBdEl = document.getElementById('expense-payer-breakdown');
    if (payerBdEl) {
        const entries = Object.entries(payerTwdMap);
        payerBdEl.innerHTML = entries.length
            ? `<div class="text-[10px] text-amber-200 font-bold mb-0.5">👥 各人墊付統計（機酒＋每日開銷）</div>` +
              entries.map(([p, twd]) => `<div class="flex justify-between"><span>👤 ${escapeExpenseHtml(p)}：</span><span class="font-mono font-bold">NT$${twd.toLocaleString()}</span></div>`).join('')
            : `<div class="text-[10px] text-slate-300">👥 尚無墊付紀錄</div>`;
    }

    const gtTwdEl = document.getElementById('expense-grand-total-twd');
    const gtJpyEl = document.getElementById('expense-grand-total-jpy');
    const ppEl = document.getElementById('expense-per-person-badge');
    const rateDisplayEl = document.getElementById('expense-current-rate-display');
    if (gtTwdEl) gtTwdEl.textContent = `NT$${grandTwd.toLocaleString()}`;
    if (gtJpyEl) gtJpyEl.textContent = `含當地日圓 ¥${totalJpy.toLocaleString()}`;
    if (ppEl) ppEl.textContent = `每人均攤約 NT$${Math.round(grandTwd / travelers).toLocaleString()}`;
    if (rateDisplayEl) rateDisplayEl.textContent = `目前套用匯率：1 JPY = ${rate} TWD`;
}

// =========================================================
// 收據拍照/上傳、Gemini 多模態視覺辨識與 GitHub 照片上傳
// =========================================================
const RECEIPT_PHOTO_CACHE_KEY = 'travel_puzzle_receipt_photos_v1';

function getLocalReceiptPhoto(recordId) {
    try {
        const map = JSON.parse(localStorage.getItem(RECEIPT_PHOTO_CACHE_KEY) || '{}');
        return map[recordId] || '';
    } catch (e) {
        return '';
    }
}

function saveLocalReceiptPhoto(recordId, dataUrl) {
    try {
        const map = JSON.parse(localStorage.getItem(RECEIPT_PHOTO_CACHE_KEY) || '{}');
        map[recordId] = dataUrl;
        localStorage.setItem(RECEIPT_PHOTO_CACHE_KEY, JSON.stringify(map));
    } catch (e) {
        // 若超出 localStorage 配額則忽略本機縮圖快取，不影響雲端上傳與明細儲存
    }
}

function getActiveReceiptRecord() {
    if (!activeReceiptTarget) return null;
    const list = appState.expensesByDay?.[activeReceiptTarget.day] || [];
    return list.find(e => e.id === activeReceiptTarget.id) || null;
}

function openReceiptModal(day, id) {
    activeReceiptTarget = { day, id };
    const modal = document.getElementById('receipt-detail-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    renderReceiptModalContent();
}

function closeReceiptModal() {
    document.getElementById('receipt-detail-modal')?.classList.add('hidden');
    activeReceiptTarget = null;
}

function renderReceiptModalContent() {
    const rec = getActiveReceiptRecord();
    if (!rec) return;

    const subEl = document.getElementById('receipt-modal-subtitle');
    if (subEl) {
        subEl.textContent = `Day ${activeReceiptTarget.day}・${rec.category} ${rec.item}（總額 ¥${Number(rec.amountJpy || 0).toLocaleString()}・👤 ${rec.payer || getPayerOptionsList()[0]}）`;
    }

    const previewBox = document.getElementById('receipt-photo-preview-box');
    const previewImg = document.getElementById('receipt-photo-preview');
    const ghLink = document.getElementById('receipt-github-text-link');
    const aiStatus = document.getElementById('receipt-ai-status');
    const upStatus = document.getElementById('receipt-upload-status');

    const localDataUrl = getLocalReceiptPhoto(rec.id);
    if (previewBox && previewImg) {
        if (localDataUrl) {
            previewImg.src = localDataUrl;
            previewBox.classList.remove('hidden');
        } else {
            previewImg.src = '';
            previewBox.classList.add('hidden');
        }
    }
    if (ghLink) {
        if (rec.receiptTextUrl) {
            ghLink.href = rec.receiptTextUrl;
            ghLink.classList.remove('hidden');
        } else {
            ghLink.classList.add('hidden');
        }
    }

    const items = Array.isArray(rec.receiptItems) ? rec.receiptItems : [];
    if (aiStatus) {
        if (items.length > 0) aiStatus.textContent = `✅ 已儲存 ${items.length} 筆收據明細`;
        else if (localDataUrl) aiStatus.textContent = '📷 已載入收據照片，可點擊「✨ AI 辨識收據明細」';
        else aiStatus.textContent = '尚未拍攝或上傳收據照片';
    }
    if (upStatus) {
        upStatus.textContent = rec.receiptTextUrl ? '☁️ 明細文字檔已上傳至 GitHub' : '';
    }

    const listEl = document.getElementById('receipt-items-list');
    const totalBadge = document.getElementById('receipt-items-total-badge');
    const totalItemsJpy = items.reduce((sum, it) => sum + Number(it.amountJpy || 0), 0);
    if (totalBadge) totalBadge.textContent = `明細合計 ${formatJpySigned(totalItemsJpy)}`;

    if (listEl) {
        listEl.innerHTML = items.length ? items.map((it, idx) => {
            const isDiscount = Number(it.amountJpy || 0) < 0;
            return `
            <div class="grid grid-cols-12 gap-1.5 items-center bg-white px-2.5 py-1.5 rounded-lg border ${isDiscount ? 'border-emerald-200 bg-emerald-50/40' : 'border-stone-200'} text-xs">
                <div class="col-span-7">
                    <input type="text" value="${escapeExpenseHtml(it.name)}" onchange="updateReceiptItemField(${idx}, 'name', this.value)" class="w-full bg-transparent border-b border-transparent focus:border-indigoJp focus:outline-none py-0.5 ${isDiscount ? 'text-emerald-800 font-medium' : ''}">
                </div>
                <div class="col-span-4 flex items-center gap-1">
                    <span class="text-stone-400 font-mono">¥</span>
                    <input type="number" value="${Number(it.amountJpy || 0)}" onchange="updateReceiptItemField(${idx}, 'amountJpy', this.value)" class="w-full bg-transparent border-b border-transparent focus:border-indigoJp focus:outline-none py-0.5 font-mono font-bold ${isDiscount ? 'text-emerald-700' : 'text-vermilion'} text-right">
                </div>
                <div class="col-span-1 text-right">
                    <button type="button" onclick="removeReceiptItem(${idx})" class="text-stone-400 hover:text-vermilion font-bold cursor-pointer">✕</button>
                </div>
            </div>
        `;
        }).join('') : '<div class="text-xs text-stone-400 py-4 text-center bg-washi rounded-xl border border-[#E5DEC9]">尚無收據品項明細，請拍照／上傳收據並使用 AI 辨識，或於下方手動補登（折扣可填負數）。</div>';
    }
}

function compressReceiptImageToJpeg(file, maxEdge = 1280, quality = 0.82) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('讀取圖片失敗'));
        reader.onload = () => {
            const img = new Image();
            img.onerror = () => reject(new Error('無法解析圖片格式'));
            img.onload = () => {
                let w = img.naturalWidth || img.width;
                let h = img.naturalHeight || img.height;
                if (w > maxEdge || h > maxEdge) {
                    if (w >= h) {
                        h = Math.round((h * maxEdge) / w);
                        w = maxEdge;
                    } else {
                        w = Math.round((w * maxEdge) / h);
                        h = maxEdge;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                const base64 = dataUrl.split(',')[1] || '';
                resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

async function handleReceiptFileSelected(inputEl) {
    const file = inputEl?.files?.[0];
    if (!file) return;
    const rec = getActiveReceiptRecord();
    if (!rec) return;

    const aiStatus = document.getElementById('receipt-ai-status');
    if (aiStatus) aiStatus.textContent = '⏳ 正在壓縮並載入收據照片...';

    try {
        const { dataUrl } = await compressReceiptImageToJpeg(file);
        saveLocalReceiptPhoto(rec.id, dataUrl);
        renderReceiptModalContent();
        renderExpenseSummary();

        if (userConfig.geminiKey) {
            await analyzeReceiptWithGemini();
        }
    } catch (err) {
        if (aiStatus) aiStatus.textContent = `⚠️ 圖片處理失敗：${err.message}`;
    } finally {
        inputEl.value = '';
    }
}

function buildReceiptPlainTextContent(day, rec) {
    const items = Array.isArray(rec.receiptItems) ? rec.receiptItems : [];
    const itemsSum = items.reduce((acc, it) => acc + Number(it.amountJpy || 0), 0);
    const lines = [
        `旅遊拼圖 Travel Puzzle - 消費明細紀錄`,
        `========================================`,
        `行程代碼：${(appState.tripCode || userConfig.syncCode || DEFAULT_SYNC_CODE).trim().toUpperCase()}`,
        `消費天數：Day ${day} (${getDateLabelForDay(day)})`,
        `消費分類：${rec.category || ''}`,
        `消費項目／商店：${rec.item || ''}`,
        `付款人：${rec.payer || getPayerOptionsList()[0]}`,
        `帳面總額：${formatJpySigned(rec.amountJpy)}`,
        `更新時間：${new Date().toISOString()}`,
        ``,
        `【品項與日圓金額清單】`,
        ...(items.length
            ? items.map((it, idx) => `${idx + 1}. ${it.name}：${formatJpySigned(it.amountJpy)}`)
            : ['（尚無細項清單）']),
        `----------------------------------------`,
        `明細合計：${formatJpySigned(itemsSum)}`
    ];
    return lines.join('\n');
}

async function uploadReceiptTextToGitHub(explicitDay = null, explicitRec = null) {
    const day = explicitDay !== null ? explicitDay : activeReceiptTarget?.day;
    const rec = explicitRec || getActiveReceiptRecord();
    if (!rec || !day) return false;
    const upStatus = document.getElementById('receipt-upload-status');
    const btn = document.getElementById('receipt-github-text-upload-btn');
    const token = (userConfig.githubToken || '').trim();
    if (!token) {
        if (!explicitRec && upStatus) upStatus.textContent = '⚠️ 請先於「🔑 API 設定」填入 GitHub Token 再上傳明細文字檔';
        return false;
    }

    const items = Array.isArray(rec.receiptItems) ? rec.receiptItems : [];
    if (items.length === 0) {
        if (!explicitRec && upStatus) upStatus.textContent = '⚠️ 尚無辨識或建立的品項明細可上傳';
        return false;
    }

    const owner = (userConfig.githubUser || 'JHANSIANGJYUN').trim();
    const repo = (userConfig.githubRepo || 'travel-puzzle').trim();
    const code = (appState.tripCode || userConfig.syncCode || DEFAULT_SYNC_CODE).trim().toUpperCase();
    const filePath = `receipts/${code}/${rec.id}.txt`;
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;

    if (!explicitRec && btn) btn.disabled = true;
    if (!explicitRec && upStatus) upStatus.textContent = '⏳ 正在上傳明細文字檔至 GitHub...';

    try {
        let sha = undefined;
        const getResp = await fetch(apiUrl, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } });
        if (getResp.ok) {
            const existing = await getResp.json();
            sha = existing.sha;
        }
        const textContent = buildReceiptPlainTextContent(day, rec);
        const base64Content = btoa(unescape(encodeURIComponent(textContent)));
        const putResp = await fetch(apiUrl, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: `Upload receipt text summary for ${code}/${rec.id}`,
                content: base64Content,
                ...(sha ? { sha } : {})
            })
        });
        if (!putResp.ok) throw new Error(`HTTP ${putResp.status}`);
        rec.receiptTextUrl = `https://raw.githubusercontent.com/${owner}/${repo}/main/${filePath}`;
        saveState();
        if (activeReceiptTarget?.id === rec.id) renderReceiptModalContent();
        renderExpenseSummary();
        if (!explicitRec && upStatus) upStatus.textContent = '☁️ 明細文字檔已上傳至 GitHub';
        return true;
    } catch (err) {
        if (!explicitRec && upStatus) upStatus.textContent = `❌ 明細文字檔上傳失敗：${err.message}`;
        return false;
    } finally {
        if (!explicitRec && btn) btn.disabled = false;
    }
}

async function parseReceiptImageWithGemini(base64Data) {
    const key = (userConfig.geminiKey || '').trim();
    if (!key) throw new Error('請先於「🔑 API 設定」綁定 Gemini API Key');
    if (!base64Data) throw new Error('無有效的圖片資料');

    const allowedCategories = ['🍜 美食餐飲', '🎟️ 門票', '🛍️ 購物伴手禮', '🚇 交通IC卡/計程車', '🎮 休閒娛樂', '📦 其他開銷'];
    const prompt = [
        '請辨識這張日本收據圖片中的「商店名稱」、「消費分類」、「購買品項與日圓金額清單（包含折扣/折價券/退稅，折扣金額請使用負整數）」以及「實付總金額」。',
        `category 請從以下選一：${allowedCategories.join('、')}。`,
        '請只回傳純 JSON 物件（不要包含 markdown 標記或額外文字），格式為：',
        '{"storeName":"商店名稱","category":"🛍️ 購物伴手禮","totalJpy":整數實付總金額,"items":[{"name":"品項或折扣名稱（可附簡短中文）","amountJpy":整數日圓金額（折扣為負數）}]}'
    ].join('\n');

    const candidateModels = ['gemini-2.5-flash', 'gemini-3-flash-preview'];
    let lastErr = 'Gemini 回傳格式異常';

    for (const model of candidateModels) {
        const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{
                    parts: [
                        { text: prompt },
                        { inlineData: { mimeType: 'image/jpeg', data: base64Data } }
                    ]
                }]
            })
        });
        const data = await resp.json();
        if (!resp.ok) {
            lastErr = data?.error?.message || `HTTP ${resp.status}`;
            if (resp.status === 400 || resp.status === 401 || resp.status === 403) break;
            continue;
        }

        const rawText = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
        const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
        let parsed = null;
        try {
            parsed = JSON.parse(cleaned);
        } catch (e) {
            const objMatch = cleaned.match(/\{[\s\S]*\}/);
            const arrMatch = cleaned.match(/\[[\s\S]*\]/);
            if (objMatch) {
                try { parsed = JSON.parse(objMatch[0]); } catch (e2) {}
            } else if (arrMatch) {
                try { parsed = JSON.parse(arrMatch[0]); } catch (e2) {}
            }
        }

        if (Array.isArray(parsed)) {
            const items = parsed
                .map(x => ({
                    name: String(x?.name || '').trim(),
                    amountJpy: Math.round(Number(x?.amountJpy || 0))
                }))
                .filter(x => x.name && Number.isFinite(x.amountJpy));
            const sum = items.reduce((acc, it) => acc + it.amountJpy, 0);
            return { storeName: '', category: '', totalJpy: sum, items };
        }

        if (parsed && typeof parsed === 'object') {
            const rawItems = Array.isArray(parsed.items) ? parsed.items : [];
            const items = rawItems
                .map(x => ({
                    name: String(x?.name || '').trim(),
                    amountJpy: Math.round(Number(x?.amountJpy || 0))
                }))
                .filter(x => x.name && Number.isFinite(x.amountJpy));
            const itemsSum = items.reduce((acc, it) => acc + it.amountJpy, 0);
            const rawTotal = Number(parsed.totalJpy);
            const totalJpy = (Number.isFinite(rawTotal) && rawTotal !== 0) ? Math.round(rawTotal) : itemsSum;
            const storeName = String(parsed.storeName || '').trim();
            const category = allowedCategories.includes(parsed.category) ? parsed.category : '';
            return { storeName, category, totalJpy, items };
        }
    }

    throw new Error(lastErr);
}

async function handleQuickReceiptExpense(inputEl) {
    const file = inputEl?.files?.[0];
    if (!file) return;

    const statusEl = document.getElementById('quick-receipt-status');
    const camBtn = document.getElementById('quick-receipt-camera-btn');
    const upBtn = document.getElementById('quick-receipt-upload-btn');

    if (!(userConfig.geminiKey || '').trim()) {
        if (statusEl) {
            statusEl.className = 'text-[11px] font-bold text-amber-700';
            statusEl.textContent = '⚠️ 請先於「🔑 API 設定」綁定 Gemini API Key';
        }
        inputEl.value = '';
        return;
    }

    if (camBtn) camBtn.disabled = true;
    if (upBtn) upBtn.disabled = true;
    if (statusEl) {
        statusEl.className = 'text-[11px] font-bold text-indigoJp';
        statusEl.textContent = '⏳ 正在壓縮照片並以 Gemini 辨識商店與明細...';
    }

    try {
        const { dataUrl, base64 } = await compressReceiptImageToJpeg(file);
        const result = await parseReceiptImageWithGemini(base64);

        const selDay = Number(document.getElementById('expense-day-select')?.value || 0);
        const day = selDay || appState.expenseSelectedDay || appState.activeDay || 1;
        appState.expenseSelectedDay = day;

        const defaultCat = document.getElementById('expense-category')?.value || '🛍️ 購物伴手禮';
        const payer = document.getElementById('expense-payer')?.value || getPayerOptionsList()[0];
        const newId = 'ex-' + Date.now();
        const storeName = result.storeName || '收據掃描消費';
        const finalCategory = result.category || defaultCat;
        const finalAmount = Number.isFinite(result.totalJpy) ? result.totalJpy : 0;

        const newRecord = {
            id: newId,
            category: finalCategory,
            payer,
            item: storeName,
            amountJpy: finalAmount,
            receiptItems: result.items || []
        };

        if (!appState.expensesByDay[day]) appState.expensesByDay[day] = [];
        appState.expensesByDay[day].push(newRecord);
        saveLocalReceiptPhoto(newId, dataUrl);
        saveState();
        renderExpenseSummary();

        let syncNote = '';
        if (userConfig.githubToken && newRecord.receiptItems.length > 0) {
            const ok = await uploadReceiptTextToGitHub(day, newRecord);
            syncNote = ok ? '・已同步文字檔至 GitHub' : '';
        }

        if (statusEl) {
            statusEl.className = 'text-[11px] font-bold text-emerald-700';
            statusEl.textContent = `✅ 已加入「${storeName}」${formatJpySigned(finalAmount)}（${newRecord.receiptItems.length} 項明細）${syncNote}`;
        }
    } catch (err) {
        if (statusEl) {
            statusEl.className = 'text-[11px] font-bold text-red-700';
            statusEl.textContent = `❌ 辨識失敗：${err.message}`;
        }
    } finally {
        if (camBtn) camBtn.disabled = false;
        if (upBtn) upBtn.disabled = false;
        inputEl.value = '';
    }
}

async function analyzeReceiptWithGemini() {
    const rec = getActiveReceiptRecord();
    if (!rec) return;
    const aiStatus = document.getElementById('receipt-ai-status');
    const btn = document.getElementById('receipt-ai-parse-btn');
    const key = (userConfig.geminiKey || '').trim();
    if (!key) {
        if (aiStatus) aiStatus.textContent = '⚠️ 請先於「🔑 API 設定」綁定 Gemini API Key';
        return;
    }

    const dataUrl = getLocalReceiptPhoto(rec.id);
    const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : '';
    if (!base64Data) {
        if (aiStatus) aiStatus.textContent = '⚠️ 請先拍攝或上傳收據照片再辨識';
        return;
    }

    if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ AI 辨識中...';
    }
    if (aiStatus) aiStatus.textContent = '✨ 正在呼叫 Gemini 視覺辨識商店名稱與收據品項...';

    try {
        const result = await parseReceiptImageWithGemini(base64Data);
        rec.receiptItems = result.items || [];
        if (result.storeName && (!rec.item || rec.item === '收據掃描消費')) {
            rec.item = result.storeName;
        }
        saveState();
        renderReceiptModalContent();
        renderExpenseSummary();
        const storeHint = result.storeName ? `（商店：${result.storeName}）` : '';
        if (aiStatus) aiStatus.textContent = `✅ AI 已辨識 ${rec.receiptItems.length} 筆品項明細！${storeHint}`;

        if (userConfig.githubToken && rec.receiptItems.length > 0) {
            await uploadReceiptTextToGitHub();
        }
    } catch (err) {
        if (aiStatus) aiStatus.textContent = `❌ AI 辨識失敗：${err.message}`;
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = '✨ AI 辨識收據明細';
        }
    }
}

function addManualReceiptItem() {
    const rec = getActiveReceiptRecord();
    if (!rec) return;
    const nameIn = document.getElementById('receipt-new-item-name');
    const jpyIn = document.getElementById('receipt-new-item-jpy');
    const name = (nameIn?.value || '').trim();
    const parsedNum = Number(jpyIn?.value || 0);
    const amountJpy = Number.isFinite(parsedNum) ? Math.round(parsedNum) : 0;
    if (!name) return;
    if (!Array.isArray(rec.receiptItems)) rec.receiptItems = [];
    rec.receiptItems.push({ name, amountJpy });
    if (nameIn) nameIn.value = '';
    if (jpyIn) jpyIn.value = '';
    saveState();
    renderReceiptModalContent();
    renderExpenseSummary();
}

function updateReceiptItemField(idx, field, val) {
    const rec = getActiveReceiptRecord();
    if (!rec || !Array.isArray(rec.receiptItems) || !rec.receiptItems[idx]) return;
    if (field === 'name') {
        rec.receiptItems[idx].name = String(val || '').trim();
    } else if (field === 'amountJpy') {
        const parsedNum = Number(val || 0);
        rec.receiptItems[idx].amountJpy = Number.isFinite(parsedNum) ? Math.round(parsedNum) : 0;
    }
    saveState();
    renderReceiptModalContent();
    renderExpenseSummary();
}

function removeReceiptItem(idx) {
    const rec = getActiveReceiptRecord();
    if (!rec || !Array.isArray(rec.receiptItems)) return;
    rec.receiptItems.splice(idx, 1);
    saveState();
    renderReceiptModalContent();
    renderExpenseSummary();
}

function applyReceiptItemsTotalToExpense() {
    const rec = getActiveReceiptRecord();
    if (!rec || !Array.isArray(rec.receiptItems)) return;
    const sum = rec.receiptItems.reduce((acc, it) => acc + Number(it.amountJpy || 0), 0);
    if (Number.isFinite(sum)) {
        rec.amountJpy = Math.round(sum);
        saveState();
        renderReceiptModalContent();
        renderExpenseSummary();
    }
}

async function searchCustomPlaceOrQuickAdd() {
    const input = document.getElementById('spot-search-input');
    const val = (input?.value || '').trim();
    if (!val) return;
    input.value = '';

    let rating = 0;
    let userRatingCount = 0;
    let photoUrl = '';
    let locationText = `${REGIONS_META.find(r => r.id === appState.region)?.name || '日本'}・自訂搜尋地點`;
    let noteText = '使用者自訂搜尋加入的行程拼圖，可選擇天數嵌入。';

    if (userConfig.gmapsKey) {
        try {
            const resp = await fetch('https://places.googleapis.com/v1/places:searchText', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Goog-Api-Key': userConfig.gmapsKey,
                    'X-Goog-FieldMask': 'places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.photos,places.editorialSummary'
                },
                body: JSON.stringify({ textQuery: `${val} 日本`, languageCode: 'zh-TW', maxResultCount: 1 })
            });
            const data = await resp.json();
            const p = data?.places?.[0];
            if (p) {
                rating = Number(p.rating || 0);
                userRatingCount = Number(p.userRatingCount || 0);
                if (p.formattedAddress) locationText = p.formattedAddress.replace(/^日本、?/, '');
                if (p.editorialSummary?.text) noteText = p.editorialSummary.text;
                const photoName = p.photos?.[0]?.name || '';
                if (photoName) {
                    photoUrl = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=600&key=${userConfig.gmapsKey}`;
                    photoCache[val] = photoUrl;
                    persistentGmapsCache.photos[val] = { photoName, ts: Date.now() };
                    savePersistentGmapsCache();
                    updateGmapsCacheStatsBadge();
                }
            }
        } catch (e) {}
    }

    appState.customRecItems.unshift({
        id: 'custom-rec-' + Date.now(),
        region: appState.region,
        type: 'spot',
        months: [1,2,3,4,5,6,7,8,9,10,11,12],
        tag: rating >= 4.0 ? '4★+ 搜尋' : '自訂搜尋',
        periodText: '即時加入',
        rating,
        userRatingCount,
        location: locationText,
        title: val,
        duration: 90,
        note: noteText,
        photoUrl
    });
    saveState();
    loadBuiltinRecommendations();
}

function openCustomPieceModal() { document.getElementById('custom-piece-modal')?.classList.remove('hidden'); }
function closeCustomPieceModal() { document.getElementById('custom-piece-modal')?.classList.add('hidden'); }
function submitCustomPiece() {
    const title = (document.getElementById('custom-piece-title')?.value || '').trim();
    if (!title) return;
    const tag = document.getElementById('custom-piece-tag')?.value || '經典景點';
    const duration = Math.max(15, Number(document.getElementById('custom-piece-duration')?.value || 90));
    const note = (document.getElementById('custom-piece-note')?.value || '').trim();
    const d = appState.activeDay || 1;
    if (!appState.activitiesByDay[d]) appState.activitiesByDay[d] = [];
    appState.activitiesByDay[d].push({ id: 'act-' + Date.now(), title, tag, duration, note });
    document.getElementById('custom-piece-title').value = '';
    document.getElementById('custom-piece-note').value = '';
    closeCustomPieceModal();
    saveState();
    renderAll();
}

function openExportModal() {
    const totalDays = getTotalDays();
    const lines = [`【${appState.tripTitle || '旅遊拼圖 Travel Puzzle 行程手札'}】`, `分享代碼：${appState.tripCode || userConfig.syncCode}`, `出發日期：${appState.startDate} ～ ${appState.endDate}（${totalDays}天，${appState.travelers}人）`, ``];
    for (let d = 1; d <= totalDays; d++) {
        lines.push(`=== Day ${d} (${getDateLabelForDay(d)}) ===`);
        const nodes = buildDaySegments(d);
        nodes.forEach(n => {
            if (n.transit) lines.push(`   ↳ ${n.transit.modeBadge}（約 ${n.transit.minutes} 分｜${n.transit.fareText}）`);
            lines.push(`${n.arriveTime} ${n.title}`);
        });
        lines.push('');
    }
    const area = document.getElementById('export-text-area');
    if (area) area.value = lines.join('\n');
    document.getElementById('export-modal')?.classList.remove('hidden');
}
function closeExportModal() { document.getElementById('export-modal')?.classList.add('hidden'); }
function copyExportText() {
    const area = document.getElementById('export-text-area');
    if (area) { area.select(); navigator.clipboard?.writeText(area.value); }
}

function openApiKeyModal() {
    document.getElementById('modal-gmaps-key').value = userConfig.gmapsKey || '';
    document.getElementById('modal-gemini-key').value = userConfig.geminiKey || '';
    document.getElementById('modal-github-token').value = userConfig.githubToken || '';
    document.getElementById('modal-github-user').value = userConfig.githubUser || 'JHANSIANGJYUN';
    document.getElementById('modal-github-repo').value = userConfig.githubRepo || 'travel-puzzle';
    document.getElementById('modal-cloud-db-url').value = userConfig.cloudDbUrl || `https://raw.githubusercontent.com/${userConfig.githubUser || 'JHANSIANGJYUN'}/${userConfig.githubRepo || 'travel-puzzle'}/main/db.json`;
    document.getElementById('modal-sync-code-input').value = appState.tripCode || userConfig.syncCode || DEFAULT_SYNC_CODE;
    const statusLine = document.getElementById('github-sync-status-line');
    if (statusLine) {
        statusLine.textContent = userConfig.githubToken
            ? `🟢 GitHub 雙向同步已就緒 (${appState.tripCode || userConfig.syncCode || DEFAULT_SYNC_CODE})`
            : `🟡 僅唯讀模式（填入 GitHub Token 即可上傳同步）`;
    }
    document.getElementById('gmaps-test-result')?.classList.add('hidden');
    document.getElementById('gemini-test-result')?.classList.add('hidden');
    updateGmapsCacheStatsBadge();
    document.getElementById('api-key-modal')?.classList.remove('hidden');
}
function closeApiKeyModal() { document.getElementById('api-key-modal')?.classList.add('hidden'); }

async function testGoogleMapsApiKey() {
    const key = (document.getElementById('modal-gmaps-key')?.value || '').trim();
    const resEl = document.getElementById('gmaps-test-result');
    const btn = document.getElementById('btn-test-gmaps');
    if (!resEl) return;
    resEl.classList.remove('hidden');
    if (!key) {
        resEl.className = 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900';
        resEl.textContent = '⚠️ 請先輸入 Google Maps API Key 再測試';
        return;
    }
    if (btn) btn.textContent = '⏳ 測試中...';
    resEl.className = 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700';
    resEl.textContent = '正在實測新版 Routes API 與 Places API (New) 連線...';
    try {
        const result = await computeSmartGoogleRoute(key, '東橫INN 大阪難波西', '東橫INN 新大阪東口', false);
        if (!result || !result.route?.duration) throw new Error('查無路線資料，請確認金鑰權限');
        let mins = Math.round(parseInt(result.route.duration, 10) / 60);
        if (result.fallbackFromDrive) mins = Math.round(mins * 1.15 + 14);
        userConfig.gmapsKey = key;
        appState.routeCache = {};
        saveConfig();
        saveState();
        renderTimeline();
        resEl.className = 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900';
        resEl.textContent = `✅ Google Maps 連線成功（實測約 ${mins} 分鐘）！已自動重算時間軸。`;
    } catch (err) {
        resEl.className = 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-red-100 text-red-800';
        resEl.textContent = `❌ ${err.message}`;
    } finally {
        if (btn) btn.textContent = '🧪 測試連線';
    }
}

async function testGeminiApiKey() {
    const key = (document.getElementById('modal-gemini-key')?.value || '').trim();
    const resEl = document.getElementById('gemini-test-result');
    const btn = document.getElementById('btn-test-gemini');
    if (!resEl) return;
    resEl.classList.remove('hidden');
    if (!key) {
        resEl.className = 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900';
        resEl.textContent = '⚠️ 請先輸入 Gemini API Key 再測試';
        return;
    }
    if (btn) btn.textContent = '⏳ 測試中...';
    resEl.className = 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700';
    resEl.textContent = '正在連線測試 Gemini API...';
    try {
        const candidateModels = ['gemini-3.8-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash'];
        let okModel = '';
        let lastErr = '無法連線 Gemini';
        for (const model of candidateModels) {
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: '請只回覆 OK 兩個字' }] }] })
            });
            const data = await resp.json();
            if (resp.ok && data?.candidates?.[0]?.content?.parts?.[0]?.text) { okModel = model; break; }
            lastErr = data?.error?.message || `HTTP ${resp.status}`;
            if (resp.status === 400 || resp.status === 401 || resp.status === 403) break;
        }
        if (!okModel) throw new Error(lastErr);
        userConfig.geminiKey = key;
        saveConfig();
        resEl.className = 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900';
        resEl.textContent = `✅ Gemini API 連線成功（${okModel}）！已自動儲存。`;
    } catch (err) {
        resEl.className = 'text-[11px] font-bold px-2.5 py-1 rounded-lg bg-red-100 text-red-800';
        resEl.textContent = `❌ Gemini 測試失敗：${err.message}`;
    } finally {
        if (btn) btn.textContent = '🧪 測試連線';
    }
}

function updateCloudUrlPreview() {
    const u = (document.getElementById('modal-github-user')?.value || '').trim();
    const r = (document.getElementById('modal-github-repo')?.value || '').trim();
    const urlInput = document.getElementById('modal-cloud-db-url');
    if (u && r && urlInput) urlInput.value = `https://raw.githubusercontent.com/${u}/${r}/main/db.json`;
}
function copySyncCodeText() {
    const code = (document.getElementById('modal-sync-code-input')?.value || '').trim().toUpperCase();
    if (code) navigator.clipboard?.writeText(code);
}
function applySyncCodeFromModal() {
    const code = (document.getElementById('modal-sync-code-input')?.value || '').trim().toUpperCase();
    if (code) {
        userConfig.syncCode = code;
        appState.tripCode = code;
        saveConfig();
        const lbl = document.getElementById('header-sync-code-label');
        if (lbl) lbl.textContent = code;
    }
}

async function pushTripToGitHub(silent = false) {
    if (!silent) saveApiAndCloudSettings(false);
    const statusLine = document.getElementById('github-sync-status-line');
    const token = (userConfig.githubToken || '').trim();
    const owner = (userConfig.githubUser || 'JHANSIANGJYUN').trim();
    const repo = (userConfig.githubRepo || 'travel-puzzle').trim();
    const code = (appState.tripCode || userConfig.syncCode || 'JP-GPVMP6').trim().toUpperCase();
    if (!token) {
        if (statusLine) statusLine.textContent = '⚠️ 請先填入 GitHub Personal Access Token 再上傳';
        return false;
    }
    if (statusLine) statusLine.textContent = '⏳ 正在上傳行程至 GitHub 雲端...';
    const path = `trips/${code}.json`;
    const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
    try {
        let sha = undefined;
        const getResp = await fetch(apiUrl, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } });
        if (getResp.ok) { const existing = await getResp.json(); sha = existing.sha; }
        const payloadObj = { updatedAt: new Date().toISOString(), syncCode: code, appState };
        const base64Content = btoa(unescape(encodeURIComponent(JSON.stringify(payloadObj, null, 2))));
        const putResp = await fetch(apiUrl, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: `Sync travel puzzle trip ${code}`, content: base64Content, ...(sha ? { sha } : {}) })
        });
        if (!putResp.ok) throw new Error(`HTTP ${putResp.status}`);
        const regIdx = savedTripsList.findIndex(t => t.code === code);
        if (regIdx >= 0) {
            savedTripsList[regIdx].updatedAt = payloadObj.updatedAt;
            saveTripsRegistry();
        }
        if (statusLine) statusLine.textContent = `✅ 已成功上傳至 GitHub (${code})！`;
        const hdrBadge = document.getElementById('cloud-sync-header-badge');
        if (hdrBadge) hdrBadge.textContent = `・☁️ ${code} 已同步`;
        return true;
    } catch (err) {
        if (statusLine) statusLine.textContent = `❌ 上傳失敗：${err.message}`;
        return false;
    }
}

async function fetchTripJsonFromGitHub(code) {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) return null;
    const owner = (userConfig.githubUser || 'JHANSIANGJYUN').trim();
    const repo = (userConfig.githubRepo || 'travel-puzzle').trim();
    const candidatePaths = [`trips/${cleanCode}.json`, `sync/${cleanCode}.json`, `data/${cleanCode}.json`, `${cleanCode}.json`];

    for (const filePath of candidatePaths) {
        try {
            if (userConfig.githubToken) {
                const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;
                const resp = await fetch(apiUrl, {
                    headers: { Authorization: `Bearer ${userConfig.githubToken}`, Accept: 'application/vnd.github+json' },
                    cache: 'no-store'
                });
                if (resp.ok) {
                    const fileMeta = await resp.json();
                    return JSON.parse(decodeURIComponent(escape(atob(fileMeta.content.replace(/\n/g, '')))));
                }
            }
            for (const branch of ['main', 'master']) {
                const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}?t=${Date.now()}`;
                const resp = await fetch(rawUrl, { cache: 'no-store' });
                if (resp.ok) return await resp.json();
            }
        } catch (e) {
            // 單一路徑讀取失敗時繼續嘗試下一個候選路徑
        }
    }
    return null;
}

let hubTripsSyncInFlight = false;
async function syncAllHubTripsFromGitHub(force = false) {
    if (hubTripsSyncInFlight) return;
    const now = Date.now();
    if (!force && lastHubTripsSyncAt > 0 && now - lastHubTripsSyncAt < 30000) return;
    if (!Array.isArray(savedTripsList) || savedTripsList.length === 0) {
        setHubCloudSyncStatus('☁️ 目前尚無行程可同步');
        return;
    }

    hubTripsSyncInFlight = true;
    lastHubTripsSyncAt = now;
    setHubCloudSyncStatus(`🔄 正在同步首頁 ${savedTripsList.length} 筆行程最新資料...`);

    try {
        const results = await Promise.allSettled(
            savedTripsList.map(async (trip) => {
                const data = await fetchTripJsonFromGitHub(trip.code);
                return { code: trip.code, data };
            })
        );

        let updatedCount = 0;
        let reachableCount = 0;

        results.forEach((res) => {
            if (res.status !== 'fulfilled' || !res.value?.data) return;
            const { code, data } = res.value;
            const loadedState = data.appState || data.state || data.trip || (data.activitiesByDay ? data : null);
            if (!loadedState) return;
            reachableCount++;

            const idx = savedTripsList.findIndex(t => t.code === code);
            if (idx < 0) return;

            const remoteTs = Date.parse(data.updatedAt || '') || 0;
            const localTs = Date.parse(savedTripsList[idx].updatedAt || '') || 0;
            if (remoteTs > localTs || (!savedTripsList[idx].updatedAt && remoteTs > 0)) {
                const mergedSnapshot = JSON.parse(JSON.stringify({ ...DEFAULT_APP_STATE, ...loadedState, tripCode: code }));
                savedTripsList[idx] = {
                    ...buildTripEntryFromState(mergedSnapshot),
                    updatedAt: data.updatedAt || new Date().toISOString()
                };
                if ((appState.tripCode || '').toUpperCase() === code) {
                    mergeAppStateSafely(mergedSnapshot);
                    appState.tripCode = code;
                    saveState();
                }
                updatedCount++;
            }
        });

        if (updatedCount > 0) {
            saveTripsRegistry();
            if (currentViewScreen === 'hub') renderTripsHub();
            else renderAll();
        }

        if (updatedCount > 0) {
            setHubCloudSyncStatus(`☁️ 已自動更新 ${updatedCount} 筆首頁行程（共 ${savedTripsList.length} 筆）`, 'success');
        } else if (reachableCount > 0) {
            setHubCloudSyncStatus(`☁️ 首頁 ${savedTripsList.length} 筆行程皆為最新雲端資料`, 'success');
        } else {
            setHubCloudSyncStatus(`💾 首頁顯示本機行程（雲端尚無對應代碼檔）`);
        }
    } catch (err) {
        console.warn('首頁自動同步失敗:', err);
        setHubCloudSyncStatus('⚠️ 雲端同步暫時失敗，顯示本機快取資料', 'warn');
    } finally {
        hubTripsSyncInFlight = false;
    }
}

async function pullTripFromGitHub(silent = false) {
    if (!silent) saveApiAndCloudSettings(false);
    const statusLine = document.getElementById('github-sync-status-line');
    const owner = (userConfig.githubUser || 'JHANSIANGJYUN').trim();
    const repo = (userConfig.githubRepo || 'travel-puzzle').trim();
    const code = (userConfig.syncCode || 'JP-GPVMP6').trim().toUpperCase();
    if (statusLine) statusLine.textContent = `⏳ 正在從 GitHub 讀取 ${code}...`;

    const candidatePaths = [`trips/${code}.json`, `sync/${code}.json`, `data/${code}.json`, `${code}.json`];
    async function tryFetchPath(filePath) {
        if (userConfig.githubToken) {
            const apiUrl = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}`;
            const resp = await fetch(apiUrl, { headers: { Authorization: `Bearer ${userConfig.githubToken}`, Accept: 'application/vnd.github+json' } });
            if (resp.ok) {
                const fileMeta = await resp.json();
                return JSON.parse(decodeURIComponent(escape(atob(fileMeta.content.replace(/\n/g, '')))));
            }
        }
        for (const branch of ['main', 'master']) {
            const rawUrl = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}?t=${Date.now()}`;
            const resp = await fetch(rawUrl, { cache: 'no-store' });
            if (resp.ok) return await resp.json();
        }
        return null;
    }

    try {
        let data = null;
        for (const p of candidatePaths) {
            data = await tryFetchPath(p);
            if (data) break;
        }
        if (!data || typeof data !== 'object') throw new Error(`找不到代碼 ${code} 的雲端行程檔`);
        const loadedState = data.appState || data.state || data.trip || (data.activitiesByDay ? data : null);
        if (!loadedState) throw new Error('雲端檔案格式無法辨識');
        mergeAppStateSafely(loadedState);
        appState.tripCode = code;
        saveState();
        if (currentViewScreen === 'hub') renderTripsHub();
        else renderAll();
        if (statusLine) statusLine.textContent = `✅ 已成功載入雲端行程 (${code})！`;
        const hdrBadge = document.getElementById('cloud-sync-header-badge');
        if (hdrBadge) hdrBadge.textContent = `・☁️ ${code} 已載入`;
        return true;
    } catch (err) {
        if (statusLine) statusLine.textContent = `⚠️ 讀取失敗：${err.message}`;
        return false;
    }
}

function saveApiAndCloudSettings(shouldClose = true) {
    userConfig.gmapsKey = (document.getElementById('modal-gmaps-key')?.value || '').trim();
    userConfig.geminiKey = (document.getElementById('modal-gemini-key')?.value || '').trim();
    userConfig.githubToken = (document.getElementById('modal-github-token')?.value || '').trim();
    userConfig.githubUser = (document.getElementById('modal-github-user')?.value || 'JHANSIANGJYUN').trim();
    userConfig.githubRepo = (document.getElementById('modal-github-repo')?.value || 'travel-puzzle').trim();
    userConfig.cloudDbUrl = (document.getElementById('modal-cloud-db-url')?.value || '').trim();
    applySyncCodeFromModal();
    saveConfig();
    if (shouldClose) { closeApiKeyModal(); syncCloudDatabase(); }
}

function copyShareSetupLink() {
    saveApiAndCloudSettings(false);
    const compactPayload = {
        c: appState.tripCode || userConfig.syncCode || DEFAULT_SYNC_CODE,
        p: userConfig.githubToken || '',
        m: userConfig.gmapsKey || '',
        g: userConfig.geminiKey || '',
        d: userConfig.cloudDbUrl || ''
    };
    const encoded = btoa(encodeURIComponent(JSON.stringify(compactPayload)));
    const shareUrl = `${window.location.origin}${window.location.pathname}#setup=${encoded}`;
    navigator.clipboard?.writeText(shareUrl);
    const statusLine = document.getElementById('github-sync-status-line');
    if (statusLine) statusLine.textContent = '🔗 已複製一鍵自動設定連結！貼到手機打開即可免重打金鑰';
}

// =========================================================
// 統一渲染管線 renderAll() 與雙保險啟動器
// =========================================================
function renderAll() {
    const verBadge = document.getElementById('app-version-badge');
    if (verBadge) verBadge.textContent = APP_VERSION;

    const titleIn = document.getElementById('trip-title-input');
    const authorIn = document.getElementById('trip-author-input');
    const coverIn = document.getElementById('trip-cover-input');
    if (titleIn) titleIn.value = appState.tripTitle || '';
    if (authorIn) authorIn.value = appState.tripAuthor || '';
    if (coverIn) coverIn.value = appState.coverUrl || '';

    const sInput = document.getElementById('start-date');
    const eInput = document.getElementById('end-date');
    const tInput = document.getElementById('traveler-count');
    const rInput = document.getElementById('jpy-rate-input');
    const outInput = document.getElementById('outbound-flight-input');
    const inInput = document.getElementById('inbound-flight-input');
    const syncLabel = document.getElementById('header-sync-code-label');

    if (sInput) sInput.value = appState.startDate;
    if (eInput) eInput.value = appState.endDate;
    if (tInput) tInput.value = String(appState.travelers || 2);
    if (rInput) rInput.value = appState.jpyRate || 0.215;
    if (outInput && appState.outboundFlight?.code) outInput.value = appState.outboundFlight.code;
    if (inInput && appState.inboundFlight?.code) inInput.value = appState.inboundFlight.code;
    if (syncLabel) syncLabel.textContent = appState.tripCode || userConfig.syncCode || DEFAULT_SYNC_CODE;

    const days = getTotalDays();
    const badge = document.getElementById('trip-days-badge');
    if (badge) badge.textContent = `${days} 天 ${Math.max(0, days - 1)} 夜`;

    renderFixedSummaryBar();
    renderRegionMapAndButtons();
    renderFlightBanner();
    renderJrPassAndDrivingSection();
    renderDayTabs();
    renderTimeline();
    renderOverviewPuzzleBoard();
    renderTrashBinUI();
    renderExpenseSummary();
    renderJpyRateStatus();
    setSectionTwoTab(appState.sectionTwoTab || 'itinerary', false);
    loadBuiltinRecommendations();
}

// =========================================================
// 中日旅遊常用翻譯小卡（內建高頻情境・自訂小卡・Gemini 翻譯）
// =========================================================
const DEFAULT_TRAVEL_PHRASES = [
    { id: 'ph-1', category: '住宿行李', zh: '請問入住前可以寄放行李嗎？', ja: 'チェックイン前に荷物を預かっていただけますか？', kana: 'ちぇっくいん まえに にもつを あずかって いただけますか？ (Check-in mae ni nimotsu o azukatte itadakemasu ka?)' },
    { id: 'ph-2', category: '住宿行李', zh: '請問退房後可以寄放行李嗎？', ja: 'チェックアウト後に荷物を預かっていただけますか？', kana: 'ちぇっくあうと ごに にもつを あずかって いただけますか？ (Check-out go ni nimotsu o azukatte itadakemasu ka?)' },
    { id: 'ph-3', category: '住宿行李', zh: '不好意思，我要辦理入住。', ja: 'すみません、チェックインをお願いします。', kana: 'すみません、ちぇっくいんを おねがいします (Sumimasen, check-in o onegaishimasu)' },
    { id: 'ph-4', category: '住宿行李', zh: '可以幫我叫一輛計程車嗎？', ja: 'タクシーを呼んでいただけますか？', kana: 'たくしーを よんで いただけますか？ (Takushii o yonde itadakemasu ka?)' },
    { id: 'ph-5', category: '餐飲點餐', zh: '請問有中文或英文菜單嗎？', ja: '中国語か英語のメニューはありますか？', kana: 'ちゅうごくご か えいごの めにゅーは ありますか？ (Chuugokugo ka eigo no menyuu wa arimasu ka?)' },
    { id: 'ph-6', category: '餐飲點餐', zh: '不好意思，我要點這個。', ja: 'すみません、これを注文したいです。', kana: 'すみません、これを ちゅうもん したいです (Sumimasen, kore o chuumon shitai desu)' },
    { id: 'ph-7', category: '餐飲點餐', zh: '請問可以不要加蔥／香菜嗎？', ja: 'ネギ／パクチーを抜いていただけますか？', kana: 'ねぎ／ぱくちーを ぬいて いただけますか？ (Negi / pakuchii o nuite itadakemasu ka?)' },
    { id: 'ph-8', category: '餐飲點餐', zh: '不好意思，麻煩結帳（買單）。', ja: 'すみません、お会計をお願いします。', kana: 'すみません、おかいけいを おねがいします (Sumimasen, okaikei o onegaishimasu)' },
    { id: 'ph-9', category: '餐飲點餐', zh: '請問可以刷信用卡嗎？', ja: 'クレジットカードは使えますか？', kana: 'くれじっとかーどは つかえますか？ (Kurejitto kaado wa tsukaemasu ka?)' },
    { id: 'ph-10', category: '購物退稅', zh: '請問這裡可以辦理退稅（免稅）嗎？', ja: 'こちらは免税手続きができますか？', kana: 'こちらは めんぜいてつづきが できますか？ (Kochira wa menzei tetsuzuki ga dekimasu ka?)' },
    { id: 'ph-11', category: '購物退稅', zh: '請問可以給我一個袋子嗎？', ja: '袋をいただけますか？', kana: 'ふくろを いただけますか？ (Fukuro o itadakemasu ka?)' },
    { id: 'ph-12', category: '購物退稅', zh: '請問有更大／更小的尺寸嗎？', ja: 'もう少し大きい／小さいサイズはありますか？', kana: 'もうすこし おおきい／ちいさい さいずは ありますか？ (Mou sukoshi ookii / chiisai saizu wa arimasu ka?)' },
    { id: 'ph-13', category: '購物退稅', zh: '請問這個多少錢？', ja: 'これはいくらですか？', kana: 'これは いくらですか？ (Kore wa ikura desu ka?)' },
    { id: 'ph-14', category: '交通問路', zh: '請問往這個方向的月台在哪裡？', ja: 'この方面のホームはどこですか？', kana: 'この ほうめんの ほーむは どこですか？ (Kono houmen no hoomu wa doko desu ka?)' },
    { id: 'ph-15', category: '交通問路', zh: '請問可以使用 JR PASS 嗎？', ja: 'JRパスは使えますか？', kana: 'JRぱすは つかえますか？ (JR pasu wa tsukaemasu ka?)' },
    { id: 'ph-16', category: '交通問路', zh: '請問廁所在哪裡？', ja: 'トイレはどこですか？', kana: 'といれは どこですか？ (Toire wa doko desu ka?)' },
    { id: 'ph-17', category: '緊急常用', zh: '不好意思，請問可以幫我一下嗎？', ja: 'すみません、少し手伝っていただけますか？', kana: 'すみません、すこし てつだって いただけますか？ (Sumimasen, sukoshi tetsudatte itadakemasu ka?)' },
    { id: 'ph-18', category: '緊急常用', zh: '不好意思，可以請您說慢一點嗎？', ja: 'もう少しゆっくり話していただけますか？', kana: 'もうすこし ゆっくり はなして いただけますか？ (Mou sukoshi yukkuri hanashite itadakemasu ka?)' },
    { id: 'ph-19', category: '緊急常用', zh: '不好意思，我聽不太懂日文。', ja: 'すみません、日本語があまり分かりません。', kana: 'すみません、にほんごが あまり わかりません (Sumimasen, nihongo ga amari wakarimasen)' }
];

const PHRASE_CATEGORIES = ['全部', '住宿行李', '餐飲點餐', '購物退稅', '交通問路', '緊急常用', '自訂小卡'];
const PHRASE_CATEGORY_ICON = {
    '住宿行李': '🏨',
    '餐飲點餐': '🍜',
    '購物退稅': '🛍️',
    '交通問路': '🚉',
    '緊急常用': '🆘',
    '自訂小卡': '⭐'
};

let activePhraseCategory = '全部';
let activeFullscreenPhrase = null;

function loadTravelPhrases() {
    try {
        const raw = localStorage.getItem(PHRASES_CACHE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) return parsed;
        }
    } catch (e) {
        // 忽略損壞快取，改用預設小卡
    }
    return DEFAULT_TRAVEL_PHRASES.map(p => ({ ...p }));
}

function saveTravelPhrases(list) {
    try {
        localStorage.setItem(PHRASES_CACHE_KEY, JSON.stringify(list));
    } catch (e) {}
}

function setPhraseCategoryFilter(cat) {
    activePhraseCategory = cat || '全部';
    renderTravelPhrases();
}

function renderTravelPhrases() {
    const filterEl = document.getElementById('phrase-category-filters');
    const gridEl = document.getElementById('phrase-cards-grid');
    if (!gridEl) return;

    const phrases = loadTravelPhrases();

    if (filterEl) {
        filterEl.innerHTML = PHRASE_CATEGORIES.map(cat => {
            const isActive = cat === activePhraseCategory;
            const count = cat === '全部' ? phrases.length : phrases.filter(p => p.category === cat).length;
            const icon = PHRASE_CATEGORY_ICON[cat] || '📚';
            return `<button type="button" onclick="setPhraseCategoryFilter('${cat}')" class="px-3 py-1 rounded-full border font-bold transition-colors cursor-pointer ${isActive ? 'bg-indigoJp text-white border-indigoJp shadow-2xs' : 'bg-white hover:bg-washi text-stone-600 border-stone-200'}">${icon} ${cat} <span class="text-[10px] opacity-80">${count}</span></button>`;
        }).join('');
    }

    const filtered = activePhraseCategory === '全部'
        ? phrases
        : phrases.filter(p => p.category === activePhraseCategory);

    if (!filtered.length) {
        gridEl.innerHTML = '<div class="col-span-full text-xs text-stone-400 py-8 text-center bg-washi rounded-xl border border-[#E5DEC9]">此分類目前沒有小卡，歡迎使用上方表單自行新增或以 Gemini 翻譯！</div>';
        return;
    }

    gridEl.innerHTML = filtered.map(p => {
        const icon = PHRASE_CATEGORY_ICON[p.category] || '⭐';
        return `
            <div class="bg-white rounded-2xl border border-[#DFD7C5] p-4 shadow-2xs flex flex-col justify-between gap-3 hover:border-indigoJp/50 transition-colors">
                <div class="space-y-2">
                    <div class="flex items-center justify-between gap-2">
                        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigoJp/10 text-indigoJp">${icon} ${escapeExpenseHtml(p.category)}</span>
                        <button type="button" onclick="deleteTravelPhrase('${escapeExpenseHtml(p.id)}')" title="刪除此小卡" class="text-stone-400 hover:text-vermilion text-xs font-bold cursor-pointer">✕</button>
                    </div>
                    <p class="text-xs font-bold text-stone-600">${escapeExpenseHtml(p.zh)}</p>
                    <p onclick="openPhraseFullscreenModal('${escapeExpenseHtml(p.id)}')" class="font-serif font-bold text-base text-indigoJp leading-snug cursor-pointer hover:text-vermilion transition-colors" title="點擊放大給店員看">${escapeExpenseHtml(p.ja)}</p>
                    ${p.kana ? `<p class="text-[11px] text-stone-500 leading-relaxed break-words">${escapeExpenseHtml(p.kana)}</p>` : ''}
                </div>
                <div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-stone-100 text-[11px]">
                    <button type="button" onclick="openPhraseFullscreenModal('${escapeExpenseHtml(p.id)}')" class="px-2 py-1 rounded-lg bg-indigoJp text-white font-bold hover:bg-vermilion transition-colors cursor-pointer">🔍 放大給店員看</button>
                    <button type="button" onclick="speakJapanesePhrase('${escapeExpenseHtml(p.id)}')" class="px-2 py-1 rounded-lg bg-washi hover:bg-amber-100 text-indigoJp border border-stone-200 font-bold cursor-pointer">🔊 發音</button>
                    <button type="button" onclick="copyJapanesePhrase('${escapeExpenseHtml(p.id)}')" class="px-2 py-1 rounded-lg bg-white hover:bg-stone-100 text-stone-600 border border-stone-200 font-bold cursor-pointer">📋 複製</button>
                </div>
            </div>
        `;
    }).join('');
}

async function translatePhraseWithGemini() {
    const zhIn = document.getElementById('phrase-new-zh');
    const jaIn = document.getElementById('phrase-new-ja');
    const kanaIn = document.getElementById('phrase-new-kana');
    const statusEl = document.getElementById('phrase-ai-status');
    const btn = document.getElementById('phrase-ai-translate-btn');

    const zhText = (zhIn?.value || '').trim();
    if (!zhText) {
        if (statusEl) {
            statusEl.className = 'text-[11px] font-bold text-amber-700';
            statusEl.textContent = '⚠️ 請先輸入要翻譯的中文句子';
        }
        return;
    }

    const key = (userConfig.geminiKey || '').trim();
    if (!key) {
        if (statusEl) {
            statusEl.className = 'text-[11px] font-bold text-amber-700';
            statusEl.textContent = '⚠️ 請先於「🔑 API 設定」綁定 Gemini API Key（或直接手動填入日文）';
        }
        return;
    }

    if (btn) {
        btn.disabled = true;
        btn.textContent = '⏳ AI 翻譯中...';
    }
    if (statusEl) {
        statusEl.className = 'text-[11px] font-bold text-indigoJp';
        statusEl.textContent = '✨ 正在呼叫 Gemini 翻譯成自然禮貌日文...';
    }

    try {
        const prompt = `請將以下台灣繁體中文旅遊句子翻譯成「日本店員聽起來自然且有禮貌的日文」，並附上平假名與羅馬拼音。請只回傳純 JSON 物件（不要包含 markdown 標記或額外說明），格式為：{"ja":"日文句子","kana":"平假名讀音","romaji":"羅馬拼音"}\n句子：${zhText}`;
        const candidateModels = ['gemini-2.5-flash', 'gemini-3-flash-preview'];
        let parsed = null;
        let lastErr = 'Gemini 回傳格式異常';

        for (const model of candidateModels) {
            const resp = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
            });
            const data = await resp.json();
            if (!resp.ok) {
                lastErr = data?.error?.message || `HTTP ${resp.status}`;
                if (resp.status === 400 || resp.status === 401 || resp.status === 403) break;
                continue;
            }
            const rawText = (data?.candidates?.[0]?.content?.parts?.[0]?.text || '').trim();
            const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
            const objMatch = cleaned.match(/\{[\s\S]*\}/);
            if (objMatch) {
                const candidate = JSON.parse(objMatch[0]);
                if (candidate && candidate.ja) {
                    parsed = candidate;
                    break;
                }
            }
        }

        if (!parsed || !parsed.ja) throw new Error(lastErr);
        if (jaIn) jaIn.value = String(parsed.ja).trim();
        const combinedReading = [parsed.kana, parsed.romaji ? `(${parsed.romaji})` : ''].filter(Boolean).join(' ').trim();
        if (kanaIn) kanaIn.value = combinedReading;
        if (statusEl) {
            statusEl.className = 'text-[11px] font-bold text-emerald-700';
            statusEl.textContent = '✅ 已完成翻譯！確認內容無誤後按下「＋ 新增小卡」即可保存';
        }
    } catch (err) {
        if (statusEl) {
            statusEl.className = 'text-[11px] font-bold text-red-700';
            statusEl.textContent = `❌ AI 翻譯失敗：${err.message}`;
        }
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.textContent = '✨ AI 翻譯成日文';
        }
    }
}

function addCustomTravelPhrase() {
    const catSel = document.getElementById('phrase-new-category');
    const zhIn = document.getElementById('phrase-new-zh');
    const jaIn = document.getElementById('phrase-new-ja');
    const kanaIn = document.getElementById('phrase-new-kana');
    const statusEl = document.getElementById('phrase-ai-status');

    const category = catSel?.value || '自訂小卡';
    const zh = (zhIn?.value || '').trim();
    const ja = (jaIn?.value || '').trim();
    const kana = (kanaIn?.value || '').trim();
    if (!zh || !ja) {
        if (statusEl) {
            statusEl.className = 'text-[11px] font-bold text-amber-700';
            statusEl.textContent = '⚠️ 請至少填入中文與日文內容後再新增小卡';
        }
        return;
    }

    const list = loadTravelPhrases();
    list.unshift({ id: 'ph-' + Date.now(), category, zh, ja, kana, isCustom: true });
    saveTravelPhrases(list);

    if (zhIn) zhIn.value = '';
    if (jaIn) jaIn.value = '';
    if (kanaIn) kanaIn.value = '';
    if (statusEl) {
        statusEl.className = 'text-[11px] font-bold text-emerald-700';
        statusEl.textContent = `✅ 已新增小卡「${zh}」並儲存於本機！`;
    }
    if (activePhraseCategory !== '全部' && activePhraseCategory !== category) {
        activePhraseCategory = '全部';
    }
    renderTravelPhrases();
}

function deleteTravelPhrase(id) {
    const list = loadTravelPhrases().filter(p => p.id !== id);
    saveTravelPhrases(list);
    renderTravelPhrases();
}

function resetTravelPhrasesToDefault() {
    saveTravelPhrases(DEFAULT_TRAVEL_PHRASES.map(p => ({ ...p })));
    activePhraseCategory = '全部';
    const statusEl = document.getElementById('phrase-ai-status');
    if (statusEl) {
        statusEl.className = 'text-[11px] font-bold text-indigoJp';
        statusEl.textContent = '↺ 已恢復預設常用旅遊日文小卡';
    }
    renderTravelPhrases();
}

function openPhraseFullscreenModal(id) {
    const found = loadTravelPhrases().find(p => p.id === id);
    if (!found) return;
    activeFullscreenPhrase = found;
    const catEl = document.getElementById('phrase-fs-category');
    const jaEl = document.getElementById('phrase-fs-ja');
    const kanaEl = document.getElementById('phrase-fs-kana');
    const zhEl = document.getElementById('phrase-fs-zh');
    if (catEl) catEl.textContent = `${PHRASE_CATEGORY_ICON[found.category] || '⭐'} ${found.category}`;
    if (jaEl) jaEl.textContent = found.ja;
    if (kanaEl) kanaEl.textContent = found.kana || '';
    if (zhEl) zhEl.textContent = found.zh;
    document.getElementById('phrase-fullscreen-modal')?.classList.remove('hidden');
}

function closePhraseFullscreenModal() {
    document.getElementById('phrase-fullscreen-modal')?.classList.add('hidden');
    activeFullscreenPhrase = null;
}

function speakJapaneseText(text) {
    if (!text) return;
    try {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = 'ja-JP';
            utter.rate = 0.9;
            window.speechSynthesis.speak(utter);
        }
    } catch (e) {}
}

function speakJapanesePhrase(id) {
    const found = loadTravelPhrases().find(p => p.id === id);
    if (found?.ja) speakJapaneseText(found.ja);
}

function speakPhraseFromFullscreen() {
    if (activeFullscreenPhrase?.ja) speakJapaneseText(activeFullscreenPhrase.ja);
}

function copyJapanesePhrase(id) {
    const found = loadTravelPhrases().find(p => p.id === id);
    if (!found?.ja) return;
    navigator.clipboard?.writeText(found.ja);
    const statusEl = document.getElementById('phrase-ai-status');
    if (statusEl) {
        statusEl.className = 'text-[11px] font-bold text-indigoJp';
        statusEl.textContent = `📋 已複製日文：「${found.ja}」`;
    }
}

function copyPhraseFromFullscreen() {
    if (!activeFullscreenPhrase?.ja) return;
    navigator.clipboard?.writeText(activeFullscreenPhrase.ja);
    const copyBtn = document.getElementById('phrase-fs-copy-btn');
    if (copyBtn) {
        copyBtn.textContent = '✅ 已複製！';
        setTimeout(() => { copyBtn.textContent = '📋 複製日文'; }, 1500);
    }
}

function bootTravelPuzzleApp() {
    loadSavedData();
    if (appState.routeCache) {
        Object.keys(appState.routeCache).forEach(k => {
            if (!appState.routeCache[k]?.modeBadge || (appState.routeCache[k]?.modeLabel || '').includes('門到門路線')) {
                delete appState.routeCache[k];
            }
        });
    }
    switchWorkspaceMode('hub');
    syncCloudDatabase();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootTravelPuzzleApp);
} else {
    bootTravelPuzzleApp();
}
