// 좌표 및 구글맵 검색 유틸리티
function handleCustomCoordPaste(event) {
    const val = event.target.value;
    if (val.includes(',')) {
        let parts = val.split(',').map(s => s.trim());
        if (parts.length >= 2) {
            document.getElementById('customLat').value = parts[0];
            document.getElementById('customLng').value = parts[1];
        }
    }
}

async function fetchCoordsByName() {
    const nameInput = document.getElementById('customPlaceName').value.trim();
    if (!nameInput) { alert('먼저 장소명을 입력해주세요.'); document.getElementById('customPlaceName').focus(); return; }
    const queryName = nameInput.includes('오키나와') ? nameInput : `${nameInput} 오키나와`;
    const btn = event.currentTarget; const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> 검색중...'; btn.disabled = true;
    try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(queryName)}&viewbox=127.5,26.0,128.5,27.0&bounded=1&limit=1`);
        const data = await response.json();
        if (data && data.length > 0) {
            const lat = parseFloat(data[0].lat).toFixed(4); const lon = parseFloat(data[0].lon).toFixed(4);
            document.getElementById('customLat').value = lat; document.getElementById('customLng').value = lon;
            alert(`[${nameInput}]의 위치를 찾았습니다!\n위도: ${lat}, 경도: ${lon}`);
        } else {
            if (confirm(`자동 검색 결과가 없습니다.\n구글 맵에서 직접 [${nameInput}]의 좌표를 복사하시겠습니까?`)) {
                searchPlaceInGoogleMaps();
            }
        }
    } catch (err) { console.error(err); alert('위치 정보를 불러오는 중 오류가 발생했습니다.'); } 
    finally { btn.innerHTML = originalText; btn.disabled = false; }
}

function searchPlaceInGoogleMaps() {
    const nameInput = document.getElementById('customPlaceName').value.trim();
    if (!nameInput) {
        alert('장소명을 입력해주세요.');
        document.getElementById('customPlaceName').focus();
        return;
    }
    const queryName = nameInput.includes('오키나와') ? nameInput : `${nameInput} 오키나와`;
    window.open(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(queryName)}`, '_blank');
}

// 남부·중부·북부 전체 검색 및 드롭다운 제어
function getRegionLabel(region) {
    if (region === 'south') return '남부';
    if (region === 'central') return '중부';
    if (region === 'north') return '북부';
    return region || '';
}

function syncSearchClearButton() {
    const input = document.getElementById('placeSearchInput');
    const clearBtn = document.getElementById('clearPlaceSearchBtn');
    const val = input ? input.value.trim() : placeSearchQuery;
    if (clearBtn) {
        if (val) clearBtn.classList.remove('hidden');
        else clearBtn.classList.add('hidden');
    }
}

function hidePlaceSearchDropdown() {
    const dropdown = document.getElementById('placeSearchDropdown');
    if (dropdown) dropdown.classList.add('hidden');
}

function renderPlaceSearchDropdown(query) {
    const dropdown = document.getElementById('placeSearchDropdown');
    if (!dropdown) return;

    const trimmed = (query || '').trim();
    if (!trimmed) {
        dropdown.innerHTML = '';
        dropdown.classList.add('hidden');
        return;
    }

    const matches = getAllRegionSearchMatches(trimmed);
    if (matches.length === 0) {
        dropdown.innerHTML = `<div class="px-3.5 py-2.5 text-xs text-slate-400">일치하는 장소가 없습니다.</div>`;
        dropdown.classList.remove('hidden');
        return;
    }

    dropdown.innerHTML = matches.slice(0, 10).map((item) => {
        const regionLabel = getRegionLabel(item._region);
        const groupLabel = item.group || '관광지';
        const safeName = (item.name || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
        return `
            <button type="button" onclick="selectSearchDropdownItem('${safeName}')"
                class="w-full text-left px-3.5 py-2.5 hover:bg-cyan-50 transition flex items-center justify-between gap-2">
                <div class="min-w-0 flex-1">
                    <div class="text-[13px] font-bold text-slate-800 truncate">${item.name}</div>
                    ${item.desc ? `<div class="text-[11px] text-slate-400 truncate mt-0.5">${item.desc}</div>` : ''}
                </div>
                <div class="flex items-center gap-1 shrink-0">
                    <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-700 border border-cyan-200">[${regionLabel}]</span>
                    <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">[${groupLabel}]</span>
                </div>
            </button>
        `;
    }).join('');

    dropdown.classList.remove('hidden');
}

function selectSearchDropdownItem(placeName) {
    const input = document.getElementById('placeSearchInput');
    if (input) input.value = placeName;
    placeSearchQuery = placeName;
    isPlaceSearchActive = true;
    syncSearchClearButton();
    hidePlaceSearchDropdown();
    renderPlaces();
}

document.addEventListener('click', function (e) {
    const input = document.getElementById('placeSearchInput');
    const dropdown = document.getElementById('placeSearchDropdown');
    const searchBtn = document.getElementById('placeSearchBtn');
    const clearBtn = document.getElementById('clearPlaceSearchBtn');
    const target = e.target;
    if (
        !input?.contains(target) &&
        !dropdown?.contains(target) &&
        !searchBtn?.contains(target) &&
        !clearBtn?.contains(target)
    ) {
        hidePlaceSearchDropdown();
    }
});

function handlePlaceSearchInput(val) {
    syncSearchClearButton();
    if (!val || !val.trim()) {
        placeSearchQuery = '';
        isPlaceSearchActive = false;
        hidePlaceSearchDropdown();
        renderPlaces();
        return;
    }
    renderPlaceSearchDropdown(val);
}

function executePlaceSearch() {
    const input = document.getElementById('placeSearchInput');
    const query = (input ? input.value : placeSearchQuery).trim();
    syncSearchClearButton();
    hidePlaceSearchDropdown();

    if (!query) {
        placeSearchQuery = '';
        isPlaceSearchActive = false;
        renderPlaces();
        return;
    }

    placeSearchQuery = query;
    isPlaceSearchActive = true;
    renderPlaces();
}

function clearPlaceSearch() {
    const input = document.getElementById('placeSearchInput');
    if (input) input.value = '';
    placeSearchQuery = '';
    isPlaceSearchActive = false;
    syncSearchClearButton();
    hidePlaceSearchDropdown();
    renderPlaces();
}

// 우측 사이드바 지역/카테고리 전환 및 렌더링
function switchRegion(region) {
    placeSearchQuery = '';
    isPlaceSearchActive = false;
    const searchInput = document.getElementById('placeSearchInput');
    if (searchInput) searchInput.value = '';
    syncSearchClearButton();
    hidePlaceSearchDropdown();

    currentRegion = region;
    const activeClass = 'flex-1 py-2 rounded-lg text-[13px] font-bold transition bg-white text-cyan-700 shadow-sm';
    const inactiveClass = 'flex-1 py-2 rounded-lg text-[13px] font-bold transition text-slate-500 hover:text-slate-800';
    document.getElementById('btn-south').className = region === 'south' ? activeClass : inactiveClass;
    document.getElementById('btn-central').className = region === 'central' ? activeClass : inactiveClass;
    document.getElementById('btn-north').className = region === 'north' ? activeClass : inactiveClass;
    renderPlaces();
}

function switchCategory(category) {
    placeSearchQuery = '';
    isPlaceSearchActive = false;
    const searchInput = document.getElementById('placeSearchInput');
    if (searchInput) searchInput.value = '';
    syncSearchClearButton();
    hidePlaceSearchDropdown();

    currentCategory = category;
    addMode = (category === '호텔') ? 'hotel' : 'place';

    ['관광지', '식당', '카페', '쇼핑', '액티비티', '호텔'].forEach(cat => {
        const btn = document.getElementById(`cat-${cat}`);
        if (btn) btn.className = (cat === category) ? 'px-3 py-1.5 rounded-lg text-[12px] font-bold transition bg-cyan-600 text-white shadow-sm' : 'px-3 py-1.5 rounded-lg text-[12px] font-bold transition bg-white border border-slate-200 text-slate-600 hover:bg-slate-100';
    });
    renderPlaces();
}

function togglePlaceRecommended(placeId, targetRegion = currentRegion) {
    let place = (placesData[targetRegion] || []).find(p => p.id === placeId);
    if (place) {
        place.recommended = !place.recommended;
        renderPlaces();
        saveDataToLocalStorage();
    }
}

function getAllRegionSearchMatches(query) {
    const q = query.toLowerCase();
    const matches = [];
    ['south', 'central', 'north'].forEach(reg => {
        const list = placesData[reg] || [];
        list.forEach(p => {
            const regionLabel = getRegionLabel(reg);
            const groupLabel = p.group || '관광지';
            const nameMatch = (p.name || '').toLowerCase().includes(q);
            const descMatch = (p.desc || '').toLowerCase().includes(q);
            const regionMatch = regionLabel.toLowerCase().includes(q);
            const groupMatch = groupLabel.toLowerCase().includes(q);
            if (nameMatch || descMatch || regionMatch || groupMatch) {
                matches.push({ ...p, _region: reg });
            }
        });
    });
    return matches;
}

function renderPlaces() {
    const container = document.getElementById('places-container');
    syncSearchClearButton();

    const isSearchMode = isPlaceSearchActive && placeSearchQuery.trim() !== '';
    let filteredPlaces = [];

    if (isSearchMode) {
        filteredPlaces = getAllRegionSearchMatches(placeSearchQuery.trim());
    } else {
        const places = placesData[currentRegion] || [];
        filteredPlaces = places.filter(p => p.group === currentCategory);
    }
    
    const catMapBtn = document.getElementById('categoryMapBtn');
    if(catMapBtn) catMapBtn.innerHTML = `<i class="fa-solid fa-map-location-dot"></i><span class="sm:hidden">지도</span><span class="hidden sm:inline">${currentCategory} 지도</span>`;

    let html = '';
    if (filteredPlaces.length === 0) {
        const emptyMsg = isSearchMode
            ? `'${placeSearchQuery}'에 대한 남부·중부·북부 검색 결과가 없습니다.`
            : `해당 카테고리에 등록된 장소가 없습니다. 상단의 '장소 직접 입력' 버튼을 눌러 추가해보세요!`;
        html = `<div class="col-span-2 text-center py-12 text-slate-400 text-sm">${emptyMsg}</div>`;
    } else {
        filteredPlaces.forEach((p, idx) => {
            const itemRegion = p._region || currentRegion;
            const regionLabel = getRegionLabel(itemRegion);
            const groupLabel = p.group || '관광지';

            let singleMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + ' 오키나와')}`;
            let badgeBg = p.recommended ? 'bg-rose-500 text-white' : 'bg-emerald-100 text-emerald-800';
            let numBadge = `<span class="${badgeBg} text-[10px] px-1.5 py-0.5 rounded font-extrabold mr-1.5 shrink-0 mt-[2px]">${idx + 1}</span>`;
            
            let recBtnClass = p.recommended ? 'text-rose-500 bg-rose-50' : 'text-slate-400 hover:bg-slate-100';
            let recCheckBtn = `<button onclick="togglePlaceRecommended('${p.id}', '${itemRegion}')" class="${recBtnClass} p-1.5 rounded transition" title="${p.recommended ? '추천 해제' : '추천하기'}"><i class="fa-solid fa-heart"></i></button>`;

            const regionGroupBadgeHtml = isSearchMode
                ? `<div class="flex items-center gap-1 flex-wrap mb-1.5">
                        <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-700 border border-cyan-200">[${regionLabel}]</span>
                        <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200">[${groupLabel}]</span>
                   </div>`
                : '';

            html += `
            <div class="min-w-0 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col p-3 hover:border-cyan-300 transition relative w-full h-full overflow-hidden">
                ${regionGroupBadgeHtml}
                <div class="flex items-start mb-1.5 w-full min-w-0">
                    ${numBadge}
                    <h4 class="font-bold text-[13px] sm:text-[14px] text-slate-900 leading-tight break-words flex-1 min-w-0">
                        <span class="line-clamp-2">${p.name}</span>
                    </h4>
                </div>
                <p class="text-[11px] text-slate-500 leading-relaxed break-words line-clamp-2 w-full min-w-0 flex-1 mb-2">${p.desc}</p>
                
                <div class="mt-auto flex items-center justify-between border-t border-slate-100 pt-2 gap-1 w-full">
                    <button onclick="addPlaceFromBrowser('${p.id}')" class="shrink-0 bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-bold w-7 h-7 rounded flex items-center justify-center transition shadow-sm" title="일정에 추가">
                        <i class="fa-solid fa-plus"></i>
                    </button>
                    <div class="flex items-center gap-0.5 shrink-0 justify-end">
                        ${recCheckBtn}
                        <button onclick="openEditPlaceModal('${itemRegion}', '${p.id}')" class="text-amber-500 hover:bg-amber-50 p-1.5 rounded transition" title="장소 정보 수정"><i class="fa-solid fa-pen-to-square"></i></button>
                        <a href="${singleMapUrl}" target="_blank" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded-full transition" title="구글 맵 보기"><i class="fa-solid fa-map-location-dot"></i></a>
                        <button onclick="removePlaceItem('${p.id}', '${itemRegion}')" class="text-rose-400 hover:text-rose-600 p-1.5 rounded transition" title="장소 삭제"><i class="fa-solid fa-trash-can"></i></button>
                    </div>
                </div>
            </div>
            `;
        });
    }
    container.innerHTML = html;
}

function removePlaceItem(placeId, targetRegion = currentRegion) {
    if (confirm('이 장소를 목록에서 삭제하시겠습니까?\n(일정표에 이미 추가된 장소는 유지됩니다)')) {
        if (placesData[targetRegion]) {
            placesData[targetRegion] = placesData[targetRegion].filter(p => p.id !== placeId);
            renderPlaces(); renderSelectModalPlaces(); saveDataToLocalStorage();
        }
    }
}

function addPlaceFromBrowser(placeId) {
    if (tripData.activeDay === -1) {
        alert('가운데 영역에서 세부 일정(Day 1 등)을 먼저 선택한 후 장소를 추가해주세요.');
        return;
    }

    let targetPlace = Object.values(placesData).flat().find(p => p.id === placeId);
    if(targetPlace) {
        let eventObj = JSON.parse(JSON.stringify(targetPlace));
        eventObj.type = (targetPlace.group === '호텔') ? 'hotel' : 'place';
        eventObj.transport = '운전';
        eventObj.memo = ''; 
        
        let targetDay = tripData.days[tripData.activeDay];

        if (targetPlace.group === '호텔') {
            if (targetDay.events.length > 0 && (targetDay.events[0].type === 'hotel' || targetDay.events[0].group === '호텔')) {
                targetDay.events[0] = eventObj;
            } else { targetDay.events.unshift(eventObj); }
            alert(`[${targetPlace.name}] 숙소가 Day ${targetDay.dayNum} 일정에 등록되었습니다!`);
        } else {
            targetDay.events.push(eventObj);
            alert(`[${targetPlace.name}] 장소가 Day ${targetDay.dayNum} 일정에 추가되었습니다!`);
        }
        
        renderPlanner(); saveDataToLocalStorage(); 
        
        const dayContent = document.getElementById('day-content');
        if(dayContent) {
            dayContent.classList.add('opacity-50');
            setTimeout(() => dayContent.classList.remove('opacity-50'), 150);
        }
    }
}

// --- 지도 모달 및 마커 로직 ---
function addCurrentLocationToMap(map, boundsArray) {
    if ("geolocation" in navigator) {
        navigator.geolocation.getCurrentPosition(
            function(position) {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                
                const locIcon = L.divIcon({
                    className: 'custom-marker-container',
                    html: `<div class="current-location-marker"></div>`,
                    iconSize: [18, 18],
                    iconAnchor: [9, 9]
                });
                
                userLocationMarker = L.marker([lat, lng], {icon: locIcon, zIndexOffset: 1000})
                    .addTo(map)
                    .bindPopup('<div style="font-size:12px; font-weight:bold; color:#1e40af; text-align:center;">나의 현재 위치</div>');
            },
            function(error) {
                console.warn("현재 위치를 가져올 수 없습니다.", error);
            },
            { timeout: 10000, enableHighAccuracy: true }
        );
    }
}

function isPlaceFavorite(evt) {
    if (!evt) return false;
    if (evt.id) {
        const found = Object.values(placesData).flat().find(p => p.id === evt.id);
        if (found) return !!found.recommended;
    }
    return !!evt.recommended;
}

function getPlaceMapColor(evt, applyCategoryColor = true) {
    if (isPlaceFavorite(evt)) {
        return '#ef4444'; // 즐겨찾기(적색)
    }
    if (!applyCategoryColor) {
        return '#000000'; // 장소 추가 지도 기본 검은색
    }
    const group = (evt && (evt.type === 'hotel' || evt.group === '호텔')) ? '호텔' : (evt && evt.group ? evt.group : '관광지');
    const categoryColors = {
        '관광지': '#0891b2',   // 청록색 (Cyan)
        '식당': '#ea580c',     // 주황색 (Orange)
        '카페': '#b45309',     // 갈색/호박색 (Amber)
        '쇼핑': '#db2777',     // 분홍색 (Pink)
        '액티비티': '#059669', // 초록색 (Emerald)
        '호텔': '#4f46e5'      // 남보라색 (Indigo)
    };
    return categoryColors[group] || '#0891b2';
}

function showMapPlaceDesc(num, name, desc, color, memo = '') {
    const box = document.getElementById('mapPlaceDescBox');
    const badgeEl = document.getElementById('mapPlaceDescBadge');
    const titleEl = document.getElementById('mapPlaceDescTitle');
    const textEl = document.getElementById('mapPlaceDescText');
    const closeBtn = document.getElementById('mapPlaceDescCloseBtn');
    if (!box || !badgeEl || !titleEl || !textEl) return;

    badgeEl.style.backgroundColor = color || '#0891b2';
    badgeEl.innerText = num;
    titleEl.innerText = name;

    let content = (desc && desc.trim()) ? desc.trim() : '등록된 설명이 없습니다.';
    if (memo && memo.trim()) {
        content += `\n📝 메모: ${memo.trim()}`;
    }
    textEl.innerText = content;
    textEl.classList.remove('text-slate-400');
    textEl.classList.add('text-slate-600');
    if (closeBtn) closeBtn.classList.remove('hidden');
}

function hideMapPlaceDesc() {
    const badgeEl = document.getElementById('mapPlaceDescBadge');
    const titleEl = document.getElementById('mapPlaceDescTitle');
    const textEl = document.getElementById('mapPlaceDescText');
    const closeBtn = document.getElementById('mapPlaceDescCloseBtn');
    if (!badgeEl || !titleEl || !textEl) return;

    badgeEl.style.backgroundColor = '#94a3b8';
    badgeEl.innerText = '-';
    titleEl.innerText = '장소 설명';
    textEl.innerText = '지도 또는 목록에서 장소를 선택하면 상세 설명이 표시됩니다.';
    textEl.classList.remove('text-slate-600');
    textEl.classList.add('text-slate-400');
    if (closeBtn) closeBtn.classList.add('hidden');
}

function openDayMapModal(dayIdx) {
    const dayObj = tripData.days[dayIdx];
    if (!dayObj || !dayObj.events || dayObj.events.length === 0) { alert('지도에 표시할 일정이 없습니다. 장소를 먼저 추가해주세요.'); return; }
    const firstEvt = dayObj.events[0];
    const hasHotel = firstEvt && (firstEvt.type === 'hotel' || firstEvt.group === '호텔');
    const routeEvents = hasHotel ? dayObj.events.slice(1) : dayObj.events;
    let validEvents = routeEvents.filter(e => e.lat && e.lng);
    if (validEvents.length === 0) { alert('지도에 표시할 위치(위도/경도)가 등록된 장소가 없습니다.'); return; }

    hideMapPlaceDesc();
    document.getElementById('map-modal-title').innerHTML = `<i class="fa-solid fa-map-location-dot mr-2"></i>Day ${dayObj.dayNum} 전체위치 (${validEvents.length}개소)`;
    document.getElementById('mapModal').classList.remove('hidden');

    setTimeout(() => {
        if (leafletMap) { leafletMap.remove(); leafletMap = null; }
        leafletMap = L.map('dayMapContainer', { zoomControl: false }).setView([26.3, 127.8], 10);
        leafletMap.on('click', hideMapPlaceDesc);

        L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=ko&x={x}&y={y}&z={z}', { subdomains: ['0', '1', '2', '3'], maxZoom: 20, attribution: '&copy; Google Maps' }).addTo(leafletMap);
        let bounds = [];
        let listHtml = '<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-2 gap-2">';

        validEvents.forEach((evt, idx) => {
            let lat = parseFloat(evt.lat); let lng = parseFloat(evt.lng); bounds.push([lat, lng]);
            let isFav = isPlaceFavorite(evt);
            let placeColor = getPlaceMapColor(evt, true);
            let markerClass = isFav ? 'custom-map-marker-red' : 'custom-map-marker';
            let numberIcon = L.divIcon({ className: 'custom-marker-container', html: `<div class="${markerClass}" style="background:${placeColor};">${idx + 1}</div>`, iconSize: [28, 28], iconAnchor: [14, 14] });
            
            let popupContent = `<div style="display: flex; align-items: center; gap: 6px; white-space: nowrap; font-size: 13px; font-weight: 700; color: ${placeColor};">
                <a href="https://www.google.com/maps/search/?api=1&query=${lat},${lng}" target="_blank" style="color: #2563eb; font-size: 15px; display: inline-flex; align-items: center; text-decoration: none;" title="구글 맵으로 이동">
                    <i class="fa-solid fa-map-location-dot"></i>
                </a>
                <span>${idx + 1}.${evt.name}</span>
            </div>`;

            L.marker([lat, lng], { icon: numberIcon })
                .addTo(leafletMap)
                .bindPopup(popupContent, { maxWidth: 350 })
                .on('popupopen', function() {
                    showMapPlaceDesc(idx + 1, evt.name, evt.desc, placeColor, evt.memo);
                });
            
            listHtml += `<div class="flex items-center gap-2 cursor-pointer hover:bg-slate-100 p-1.5 rounded-lg transition border border-transparent hover:border-slate-200" onclick="leafletMap.panTo([${lat}, ${lng}]); leafletMap.eachLayer(function(l){if(l.getLatLng && l.getLatLng().lat === ${lat} && l.getLatLng().lng === ${lng}){l.openPopup();}});">
                <span class="w-6 h-6 text-white rounded-full flex items-center justify-center text-[11px] font-bold shrink-0" style="background:${placeColor};">${idx + 1}</span>
                <span class="font-bold text-sm truncate" style="color:${placeColor};" title="${evt.name}">${evt.name}</span>
            </div>`;
        });
        
        if (bounds.length > 0) leafletMap.fitBounds(bounds, { padding: [50, 50] });
        addCurrentLocationToMap(leafletMap, bounds);
        
        listHtml += '</div>';
        const listContainer = document.getElementById('mapPlacesList');
        listContainer.innerHTML = listHtml;
        document.getElementById('mapLeftColumn').classList.remove('hidden');
        
    }, 100);
}

function openCategoryMapModal() {
    const places = placesData[currentRegion] || [];
    const filteredPlaces = places.filter(p => p.group === currentCategory);
    
    if (filteredPlaces.length === 0) { alert('지도에 표시할 장소가 없습니다.'); return; }

    hideMapPlaceDesc();
    const regionName = getRegionLabel(currentRegion);
    document.getElementById('map-modal-title').innerHTML = `<i class="fa-solid fa-map-location-dot mr-2"></i>[${regionName}] ${currentCategory} 장소 보기`;
    document.getElementById('mapModal').classList.remove('hidden');

    setTimeout(() => {
        if (leafletMap) { leafletMap.remove(); leafletMap = null; }

        leafletMap = L.map('dayMapContainer', { zoomControl: false });
        leafletMap.on('click', hideMapPlaceDesc);
        L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=ko&x={x}&y={y}&z={z}', { subdomains: ['0', '1', '2', '3'], maxZoom: 20, attribution: '&copy; Google Maps' }).addTo(leafletMap);
        let bounds = [];
        let listHtml = '<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-2 gap-2">';

        filteredPlaces.forEach((evt, idx) => {
            let lat = parseFloat(evt.lat); let lng = parseFloat(evt.lng);
            if(isNaN(lat) || isNaN(lng)) return;
            bounds.push([lat, lng]);
            
            let isFav = isPlaceFavorite(evt);
            let placeColor = getPlaceMapColor(evt, false);
            let markerClass = isFav ? 'custom-map-marker-red' : 'custom-map-marker';

            let numberIcon = L.divIcon({ className: 'custom-marker-container', html: `<div class="${markerClass}" style="background:${placeColor};">${idx + 1}</div>`, iconSize: [28, 28], iconAnchor: [14, 14] });
            
            let popupContent = `<div style="display: flex; align-items: center; gap: 6px; white-space: nowrap; font-size: 13px; font-weight: 700; color: ${placeColor};">
                <a href="https://www.google.com/maps/search/?api=1&query=${lat},${lng}" target="_blank" style="color: #2563eb; font-size: 15px; display: inline-flex; align-items: center; text-decoration: none;" title="구글 맵으로 이동">
                    <i class="fa-solid fa-map-location-dot"></i>
                </a>
                <span>${idx + 1}.${evt.name}</span>
            </div>`;

            L.marker([lat, lng], { icon: numberIcon })
                .addTo(leafletMap)
                .bindPopup(popupContent, { maxWidth: 350 })
                .on('popupopen', function() {
                    showMapPlaceDesc(idx + 1, evt.name, evt.desc, placeColor);
                });
            
            listHtml += `<div class="flex items-center gap-2 cursor-pointer hover:bg-slate-100 p-1.5 rounded-lg transition border border-transparent hover:border-slate-200" onclick="leafletMap.panTo([${lat}, ${lng}]); leafletMap.eachLayer(function(l){if(l.getLatLng && l.getLatLng().lat === ${lat} && l.getLatLng().lng === ${lng}){l.openPopup();}});">
                <span class="w-6 h-6 text-white rounded-full flex items-center justify-center text-[11px] font-bold shrink-0" style="background:${placeColor};">${idx + 1}</span>
                <span class="font-bold text-sm truncate" style="color:${placeColor};" title="${evt.name}">${evt.name}</span>
            </div>`;
        });
        
        if (bounds.length > 0) leafletMap.fitBounds(bounds, { padding: [50, 50] });
        else leafletMap.setView([26.3, 127.8], 10);
        
        addCurrentLocationToMap(leafletMap, bounds);
        
        listHtml += '</div>';
        const listContainer = document.getElementById('mapPlacesList');
        listContainer.innerHTML = listHtml;
        document.getElementById('mapLeftColumn').classList.remove('hidden');

    }, 100);
}

function openSelectCategoryMapModal() {
    const places = placesData[selectModalRegion] || [];
    const filteredPlaces = places.filter(p => p.group === selectModalCategory);
    
    if (filteredPlaces.length === 0) { alert('지도에 표시할 장소가 없습니다.'); return; }

    hideMapPlaceDesc();
    const regionName = getRegionLabel(selectModalRegion);
    document.getElementById('map-modal-title').innerHTML = `<i class="fa-solid fa-map-location-dot mr-2"></i>[${regionName}] ${selectModalCategory} 장소 보기`;
    document.getElementById('mapModal').classList.remove('hidden');

    setTimeout(() => {
        if (leafletMap) { leafletMap.remove(); leafletMap = null; }

        leafletMap = L.map('dayMapContainer', { zoomControl: false });
        leafletMap.on('click', hideMapPlaceDesc);
        L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&hl=ko&x={x}&y={y}&z={z}', { subdomains: ['0', '1', '2', '3'], maxZoom: 20, attribution: '&copy; Google Maps' }).addTo(leafletMap);
        let bounds = [];
        let listHtml = '<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-2 gap-2">';

        filteredPlaces.forEach((evt, idx) => {
            let lat = parseFloat(evt.lat); let lng = parseFloat(evt.lng);
            if(isNaN(lat) || isNaN(lng)) return;
            bounds.push([lat, lng]);
            
            let isFav = isPlaceFavorite(evt);
            let placeColor = getPlaceMapColor(evt, false);
            let markerClass = isFav ? 'custom-map-marker-red' : 'custom-map-marker';

            let numberIcon = L.divIcon({ className: 'custom-marker-container', html: `<div class="${markerClass}" style="background:${placeColor};">${idx + 1}</div>`, iconSize: [28, 28], iconAnchor: [14, 14] });
            
            let popupContent = `<div style="display: flex; align-items: center; gap: 6px; white-space: nowrap; font-size: 13px; font-weight: 700; color: ${placeColor};">
                <a href="https://www.google.com/maps/search/?api=1&query=${lat},${lng}" target="_blank" style="color: #2563eb; font-size: 15px; display: inline-flex; align-items: center; text-decoration: none;" title="구글 맵으로 이동">
                    <i class="fa-solid fa-map-location-dot"></i>
                </a>
                <span>${idx + 1}.${evt.name}</span>
            </div>`;

            L.marker([lat, lng], { icon: numberIcon })
                .addTo(leafletMap)
                .bindPopup(popupContent, { maxWidth: 350 })
                .on('popupopen', function() {
                    showMapPlaceDesc(idx + 1, evt.name, evt.desc, placeColor);
                });
            
            listHtml += `<div class="flex items-center gap-2 cursor-pointer hover:bg-slate-100 p-1.5 rounded-lg transition border border-transparent hover:border-slate-200" onclick="leafletMap.panTo([${lat}, ${lng}]); leafletMap.eachLayer(function(l){if(l.getLatLng && l.getLatLng().lat === ${lat} && l.getLatLng().lng === ${lng}){l.openPopup();}});">
                <span class="w-6 h-6 text-white rounded-full flex items-center justify-center text-[11px] font-bold shrink-0" style="background:${placeColor};">${idx + 1}</span>
                <span class="font-bold text-sm truncate" style="color:${placeColor};" title="${evt.name}">${evt.name}</span>
            </div>`;
        });
        
        if (bounds.length > 0) leafletMap.fitBounds(bounds, { padding: [50, 50] });
        else leafletMap.setView([26.3, 127.8], 10);
        
        addCurrentLocationToMap(leafletMap, bounds);
        
        listHtml += '</div>';
        const listContainer = document.getElementById('mapPlacesList');
        listContainer.innerHTML = listHtml;
        document.getElementById('mapLeftColumn').classList.remove('hidden');

    }, 100);
}

function closeMapModal() { 
    document.getElementById('mapModal').classList.add('hidden'); 
    hideMapPlaceDesc();
    if (leafletMap) { leafletMap.remove(); leafletMap = null; userLocationMarker = null; } 
    document.getElementById('mapLeftColumn').classList.add('hidden');
}

// --- 등록된 장소 선택 모달 ---
function openSelectPlaceModal(dayIdx) {
    activeSelectModalDayIdx = dayIdx;
    const dayObj = tripData.days[dayIdx];
    document.getElementById('select-modal-day-info').innerText = `Day ${dayObj.dayNum} (${dayObj.date}) 일정에 추가 중`;
    document.getElementById('select-modal-subtitle').innerText = `Day ${dayObj.dayNum} 일정에 장소가 추가됩니다.`;
    selectModalRegion = 'south';
    selectModalCategory = '관광지';
    updateSelectModalTabs();
    renderSelectModalPlaces();
    document.getElementById('selectPlaceModal').classList.remove('hidden');
}

function closeSelectPlaceModal() {
    document.getElementById('selectPlaceModal').classList.add('hidden');
}

function switchSelectModalRegion(reg) {
    selectModalRegion = reg;
    updateSelectModalTabs();
    renderSelectModalPlaces();
}

function switchSelectModalCategory(cat) {
    selectModalCategory = cat;
    updateSelectModalTabs();
    renderSelectModalPlaces();
}

function updateSelectModalTabs() {
    ['south', 'central', 'north'].forEach(reg => {
        const btn = document.getElementById(`sel-btn-${reg}`);
        if (btn) {
            btn.className = reg === selectModalRegion 
                ? 'flex-1 py-2 rounded-lg text-[13px] font-bold transition bg-white text-cyan-700 shadow-sm' 
                : 'flex-1 py-2 rounded-lg text-[13px] font-bold transition text-slate-500 hover:text-slate-800';
        }
    });

    ['관광지', '식당', '카페', '쇼핑', '액티비티', '호텔'].forEach(cat => {
        const btn = document.getElementById(`sel-cat-${cat}`);
        if (btn) {
            btn.className = cat === selectModalCategory 
                ? 'px-3 py-1.5 rounded-lg text-[12px] font-bold transition bg-cyan-600 text-white shadow-sm' 
                : 'px-3 py-1.5 rounded-lg text-[12px] font-bold transition bg-white border border-slate-200 text-slate-600 hover:bg-slate-100';
        }
    });

    const catMapBtn = document.getElementById('selectCategoryMapBtn');
    if(catMapBtn) catMapBtn.innerHTML = `<i class="fa-solid fa-map-location-dot"></i><span class="sm:hidden">지도</span><span class="hidden sm:inline">${selectModalCategory} 지도</span>`;
}

function togglePlaceRecommendedFromModal(placeId) {
    let place = (placesData[selectModalRegion] || []).find(p => p.id === placeId);
    if (place) {
        place.recommended = !place.recommended;
        renderSelectModalPlaces();
        renderPlaces();
        saveDataToLocalStorage();
    }
}

function renderSelectModalPlaces() {
    const container = document.getElementById('select-places-container');
    const places = placesData[selectModalRegion] || [];
    const filteredPlaces = places.filter(p => p.group === selectModalCategory);

    let html = '';
    if (filteredPlaces.length === 0) {
        html = `<div class="col-span-2 text-center py-12 text-slate-400 text-sm">해당 카테고리에 등록된 장소가 없습니다. 상단의 '장소 직접 입력' 버튼을 눌러 추가해보세요!</div>`;
    } else {
        filteredPlaces.forEach((p, idx) => {
            let singleMapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name + ' 오키나와')}`;
            let badgeBg = p.recommended ? 'bg-rose-500 text-white' : 'bg-emerald-100 text-emerald-800';
            let numBadge = `<span class="${badgeBg} text-[10px] px-1.5 py-0.5 rounded font-extrabold mr-1.5 shrink-0 mt-[2px]">${idx + 1}</span>`;
            
            let recBtnClass = p.recommended ? 'text-rose-500 bg-rose-50' : 'text-slate-400 hover:bg-slate-100';
            let recCheckBtn = `<button onclick="togglePlaceRecommendedFromModal('${p.id}')" class="${recBtnClass} p-1.5 rounded transition" title="${p.recommended ? '추천 해제' : '추천하기'}"><i class="fa-solid fa-heart"></i></button>`;

            html += `
            <div class="min-w-0 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col p-3 hover:border-cyan-300 transition relative w-full h-full overflow-hidden">
                <div class="flex items-start mb-1.5 w-full min-w-0">
                    ${numBadge}
                    <h4 class="font-bold text-[13px] sm:text-[14px] text-slate-900 leading-tight break-words flex-1 min-w-0">
                        <span class="line-clamp-2">${p.name}</span>
                    </h4>
                </div>
                <p class="text-[11px] text-slate-500 leading-relaxed break-words line-clamp-2 w-full min-w-0 flex-1 mb-2">${p.desc}</p>
                
                <div class="mt-auto flex items-center justify-between border-t border-slate-100 pt-2 gap-1 w-full">
                    <button onclick="addPlaceToDayFromModal('${p.id}')" class="shrink-0 bg-cyan-600 hover:bg-cyan-700 text-white text-[11px] font-bold w-7 h-7 rounded flex items-center justify-center transition shadow-sm" title="일정에 추가">
                        <i class="fa-solid fa-plus"></i>
                    </button>
                    <div class="flex items-center gap-0.5 shrink-0 justify-end">
                        ${recCheckBtn}
                        <button onclick="openEditPlaceModal('${selectModalRegion}', '${p.id}')" class="text-amber-500 hover:bg-amber-50 p-1.5 rounded transition" title="장소 정보 수정"><i class="fa-solid fa-pen-to-square"></i></button>
                        <a href="${singleMapUrl}" target="_blank" class="text-blue-500 hover:bg-blue-50 p-1.5 rounded-full transition" title="구글 맵 보기"><i class="fa-solid fa-map-location-dot"></i></a>
                        <button onclick="removePlaceItem('${p.id}', '${selectModalRegion}')" class="text-rose-400 hover:text-rose-600 p-1.5 rounded transition" title="장소 삭제"><i class="fa-solid fa-trash-can"></i></button>
                    </div>
                </div>
            </div>
            `;
        });
    }
    container.innerHTML = html;
}

function addPlaceToDayFromModal(placeId) {
    let targetPlace = Object.values(placesData).flat().find(p => p.id === placeId);
    if (!targetPlace) return;

    let eventObj = JSON.parse(JSON.stringify(targetPlace));
    eventObj.type = (targetPlace.group === '호텔') ? 'hotel' : 'place';
    eventObj.transport = '운전';
    eventObj.memo = '';

    let targetDay = tripData.days[activeSelectModalDayIdx];
    if (!targetDay) return;

    if (targetPlace.group === '호텔') {
        if (targetDay.events.length > 0 && (targetDay.events[0].type === 'hotel' || targetDay.events[0].group === '호텔')) {
            targetDay.events[0] = eventObj;
        } else {
            targetDay.events.unshift(eventObj);
        }
        alert(`[${targetPlace.name}] 숙소가 Day ${targetDay.dayNum} 일정에 등록되었습니다!`);
    } else {
        targetDay.events.push(eventObj);
        alert(`[${targetPlace.name}] 장소가 Day ${targetDay.dayNum} 일정에 추가되었습니다!`);
    }

    renderPlanner();
    saveDataToLocalStorage();
}

// --- 커스텀 장소 등록/수정 모달 ---
function openAddModal() {
    document.getElementById('editingPlaceId').value = '';
    document.getElementById('custom-modal-title').innerHTML = '<i class="fa-solid fa-plus-circle mr-2"></i>새로운 장소 / 호텔 직접 등록';
    document.getElementById('customAddBtn').innerText = '등록하기';
    document.getElementById('modal-header-bg').className = 'bg-gradient-to-r from-indigo-500 to-purple-600 px-5 py-4 flex justify-between items-center text-white shrink-0';
    document.getElementById('customPlaceName').value = ''; 
    document.getElementById('customLat').value = ''; 
    document.getElementById('customLng').value = ''; 
    document.getElementById('customPlaceDesc').value = '';
    if (addMode === 'hotel') document.getElementById('customPlaceGroup').value = '호텔';
    document.getElementById('addPlaceModal').classList.remove('hidden');
    document.getElementById('customPlaceName').focus();
}

function openEditPlaceModal(region, placeId) {
    const place = (placesData[region] || []).find(p => p.id === placeId);
    if (!place) return;
    document.getElementById('editingPlaceId').value = place.id;
    document.getElementById('custom-modal-title').innerHTML = '<i class="fa-solid fa-pen-to-square mr-2"></i>장소 정보 수정';
    document.getElementById('customAddBtn').innerText = '수정 완료';
    document.getElementById('modal-header-bg').className = 'bg-gradient-to-r from-amber-500 to-orange-600 px-5 py-4 flex justify-between items-center text-white shrink-0';
    document.getElementById('customPlaceName').value = place.name;
    document.getElementById('customPlaceRegion').value = region;
    document.getElementById('customPlaceGroup').value = place.group || '관광지';
    document.getElementById('customPlaceDesc').value = place.desc || '';
    document.getElementById('customLat').value = place.lat || '';
    document.getElementById('customLng').value = place.lng || '';
    document.getElementById('addPlaceModal').classList.remove('hidden');
    document.getElementById('customPlaceName').focus();
}

function closeAddModal() { document.getElementById('addPlaceModal').classList.add('hidden'); }

function registerCustomPlace() {
    const editingId = document.getElementById('editingPlaceId').value;
    const name = document.getElementById('customPlaceName').value.trim(); 
    const region = document.getElementById('customPlaceRegion').value;
    const group = document.getElementById('customPlaceGroup').value; 
    const descVal = document.getElementById('customPlaceDesc').value.trim();
    let latVal = document.getElementById('customLat').value.trim(); 
    let lngVal = document.getElementById('customLng').value.trim();
    
    if (!name) { alert('장소명을 입력해주세요.'); return; }
    let desc = descVal || '직접 등록한 맞춤형 장소입니다.';
    const regionCoords = { south: { lat: 26.21, lng: 127.68 }, central: { lat: 26.35, lng: 127.78 }, north: { lat: 26.65, lng: 127.90 } };
    
    let latNum = parseFloat(latVal); let lngNum = parseFloat(lngVal);
    latNum = isNaN(latNum) ? regionCoords[region].lat : latNum;
    lngNum = isNaN(lngNum) ? regionCoords[region].lng : lngNum;

    if (editingId) {
        for (let reg in placesData) {
            let idx = placesData[reg].findIndex(p => p.id === editingId);
            if (idx !== -1) {
                placesData[reg][idx].name = name;
                placesData[reg][idx].group = group;
                placesData[reg][idx].desc = desc;
                placesData[reg][idx].lat = latNum;
                placesData[reg][idx].lng = lngNum;
                placesData[reg][idx].category = group === '호텔' ? '호텔/숙소' : '구글 맵 명소';

                if (reg !== region) {
                    let movedItem = placesData[reg].splice(idx, 1)[0];
                    if(!placesData[region]) placesData[region] = [];
                    placesData[region].push(movedItem);
                }
                break; 
            }
        }
        selectModalRegion = region;
        selectModalCategory = group;
        updateSelectModalTabs();
        switchRegion(region); switchCategory(group); renderPlaces(); renderSelectModalPlaces(); renderPlanner(); saveDataToLocalStorage(); closeAddModal();
        alert(`[${name}] 장소 정보가 수정되었습니다.`);
    } else {
        const newPlace = { id: 'custom-' + Date.now(), group: group, name: name, category: group === '호텔' ? '호텔/숙소' : '구글 맵 명소', desc: desc, lat: latNum, lng: lngNum, recommended: false };
        if(!placesData[region]) placesData[region] = []; 
        placesData[region].push(newPlace);
        selectModalRegion = region;
        selectModalCategory = group;
        updateSelectModalTabs();
        switchRegion(region); switchCategory(group); renderPlaces(); renderSelectModalPlaces(); saveDataToLocalStorage(); closeAddModal();
        alert(`[${name}] 장소가 목록에 등록되었습니다.`);
    }
}
