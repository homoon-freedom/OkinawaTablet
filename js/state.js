// 기본 장소 데이터를 모두 비운 초기 상태
const defaultPlacesData = {
    south: [],
    central: [],
    north: []
};
let placesData = JSON.parse(JSON.stringify(defaultPlacesData));

try {
    const savedPlaces = localStorage.getItem('okinawa_placesData');
    if (savedPlaces) {
        const parsed = JSON.parse(savedPlaces);
        ['south', 'central', 'north'].forEach(region => {
            if (parsed[region]) {
                parsed[region].forEach(customPlace => {
                    let target = placesData[region].find(p => p.id === customPlace.id);
                    if (target) {
                        target.recommended = customPlace.recommended;
                    } else {
                        placesData[region].push(customPlace);
                    }
                });
            }
        });
    }
} catch(e) { console.error('기존 장소 데이터 로드 실패'); }

let tripData = { startDate: '2026-12-27', endDate: '2027-01-03', days: [], activeDay: -1 };
try {
    const savedTrip = localStorage.getItem('okinawa_tripData');
    if (savedTrip) tripData = JSON.parse(savedTrip);
} catch(e) { console.error('기존 일정 데이터 로드 실패'); }

// --- 체크리스트 데이터 및 뷰 상태 ('itinerary' 또는 'checklist') ---
const defaultChecklistItems = [
    { id: 'chk-1', text: "여권 만기일 확인 (출발일 기준 6개월 이상)", checked: false, link: "" },
    { id: 'chk-2', text: "입국 신고서 어플 (Visit Japan 등)", checked: false, link: "" },
    { id: 'chk-3', text: "구글 맵스 (오프라인 지도 및 장소)", checked: false, link: "" },
    { id: 'chk-4', text: "환전 및 결제 어플 (트래블월렛 등)", checked: false, link: "" },
    { id: 'chk-5', text: "여권 및 신분증 (사본 포함)", checked: false, link: "" },
    { id: 'chk-6', text: "항공권 E-Ticket / 숙소 바우처", checked: false, link: "" },
    { id: 'chk-7', text: "해외용 멀티 어댑터", checked: false, link: "" },
    { id: 'chk-8', text: "보조배터리 및 케이블 (기내 반입)", checked: false, link: "" },
    { id: 'chk-9', text: "상비약 (소화제, 진통제 등)", checked: false, link: "" }
];

let checklistItems = JSON.parse(JSON.stringify(defaultChecklistItems));
let centerViewMode = 'itinerary'; // 'itinerary' 또는 'checklist'
let isChecklistPanelEditing = false;
let isMobileChecklistEditing = false;

try {
    const savedChecklist = localStorage.getItem('okinawa_checklistItems');
    if (savedChecklist) {
        const parsedList = JSON.parse(savedChecklist);
        if (Array.isArray(parsedList)) {
            checklistItems = parsedList.map(item => ({
                ...item,
                link: item.link || ''
            }));
        }
    }
} catch(e) { console.error('기존 체크리스트 데이터 로드 실패'); }

// UI 및 지도 전역 상태
let currentRegion = 'south'; 
let currentCategory = '관광지';
let placeSearchQuery = '';
let isPlaceSearchActive = false;
let addMode = 'place'; 
let rightPanelMode = 'place'; // 'place' or 'expense'
let leafletMap = null; 
let userLocationMarker = null;

let headerFp = null;
let settingsFp = null;

// 장소 선택 모달 관련 상태 변수
let activeSelectModalDayIdx = 0;
let selectModalRegion = 'south';
let selectModalCategory = '관광지';

// 경비 정산 변수
let participants = ["찬팅", "미르", "마스터", "샤인"];
let settlementMode = "individual"; 
let couples = [
    { id: 1, member1: "찬팅", member2: "미르", rep: "찬팅" },
    { id: 2, member1: "마스터", member2: "샤인", rep: "마스터" }
];
let expenses = [
    { id: 1, title: "숙박", amount: 70000, payer: "찬팅", targets: ["찬팅", "미르", "마스터", "샤인"] },
    { id: 2, title: "식사", amount: 65000, payer: "미르", targets: ["찬팅", "미르", "마스터", "샤인"] }
];

try {
    const savedExpenseData = localStorage.getItem('okinawa_expenseAppData');
    if (savedExpenseData) {
        const parsedExp = JSON.parse(savedExpenseData);
        if (parsedExp.participants) participants = parsedExp.participants;
        if (parsedExp.expenses) expenses = parsedExp.expenses;
        if (parsedExp.settlementMode) settlementMode = parsedExp.settlementMode;
        if (Array.isArray(parsedExp.couples)) couples = parsedExp.couples;
        if (parsedExp.tripTitle !== undefined) {
            setTimeout(() => {
                const titleInput = document.getElementById('tripTitleInput');
                if (titleInput) {
                    titleInput.value = parsedExp.tripTitle;
                    updateTripTitle();
                }
            }, 100);
        }
    }
} catch(e) { console.error('경비 데이터 로드 실패'); }

// 공통 저장 함수
function saveDataToLocalStorage() {
    localStorage.setItem('okinawa_placesData', JSON.stringify(placesData));
    localStorage.setItem('okinawa_tripData', JSON.stringify(tripData));
    localStorage.setItem('okinawa_checklistItems', JSON.stringify(checklistItems));
}

function saveChecklistToLocalStorage() {
    localStorage.setItem('okinawa_checklistItems', JSON.stringify(checklistItems));
}

function manualSaveData() {
    saveDataToLocalStorage();
    alert('일정이 브라우저에 안전하게 저장되었습니다!');
}
