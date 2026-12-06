function calculateRouteInfo(lat1, lon1, lat2, lon2, mode) {
    let nLat1 = parseFloat(lat1); let nLon1 = parseFloat(lon1); let nLat2 = parseFloat(lat2); let nLon2 = parseFloat(lon2);
    if (isNaN(nLat1) || isNaN(nLon1) || isNaN(nLat2) || isNaN(nLon2)) return { distance: '알 수 없음', duration: '-' };
    const R = 6371; const dLat = (nLat2 - nLat1) * (Math.PI / 180); const dLon = (nLon2 - nLon1) * (Math.PI / 180);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(nLat1 * (Math.PI / 180)) * Math.cos(nLat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)); let d = R * c; 
    let roadDistance = mode === '도보' || mode === '자전거' ? d * 1.2 : d * 1.35; 
    if (roadDistance < 0.1) roadDistance = 0.1;

    let speed = 35; let extraTime = 5;
    switch(mode) {
        case '운전': speed = 35; extraTime = 5; break;
        case '대중교통': speed = 22; extraTime = 15; break;
        case '도보': speed = 4; extraTime = 0; break;
        case '자전거': speed = 15; extraTime = 0; break;
    }
    let hours = roadDistance / speed; let mins = Math.max(1, Math.round(hours * 60) + extraTime);
    return { distance: `${roadDistance.toFixed(1)} km`, duration: mins >= 60 ? `${Math.floor(mins/60)}시간 ${mins%60}분` : `${mins}분` };
}

function renderDayContent(dayIdx, isAllView) {
    const currentDayObj = tripData.days[dayIdx];
    if (!currentDayObj) return '';

    let eventsHtml = ''; let coordIndex = 1; let prevValidEvent = null;
    const firstEvt = currentDayObj.events[0];
    const hasHotel = firstEvt && (firstEvt.type === 'hotel' || firstEvt.group === '호텔');

    if (hasHotel) {
        let hotelMapQ = (firstEvt.lat && firstEvt.lng) ? `${firstEvt.lat},${firstEvt.lng}` : encodeURIComponent(firstEvt.name + ' 오키나와');
        const hotelMapUrl = `https://www.google.com/maps/search/?api=1&query=${hotelMapQ}`;

        let hotelDeleteBtn = isAllView ? '' : `<button onclick="removeEvent(${dayIdx}, 0)" class="text-rose-400 hover:bg-rose-50 w-7 h-7 rounded-full flex items-center justify-center transition" title="숙소 삭제"><i class="fa-solid fa-trash-can text-xs sm:text-sm"></i></button>`;
        let memoInputHtml = `<input type="text" value="${firstEvt.memo || ''}" oninput="updateEventMemo(${dayIdx}, 0, this.value)" placeholder="메모 (체크인 시간 등)" ${isAllView ? 'readonly' : ''} class="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] sm:text-[12px] text-slate-700 outline-none ${isAllView ? 'cursor-default' : 'focus:bg-white focus:border-cyan-400'}">`;

        eventsHtml += `
            <div class="px-3 sm:px-4 py-1">
                <div class="flex flex-col bg-indigo-50/60 border border-indigo-100 rounded-xl shadow-sm py-2 px-3 gap-1.5">
                    <div class="flex items-center justify-between w-full">
                        <div class="flex items-center gap-3 flex-1 min-w-0">
                            <span class="w-6 h-6 bg-indigo-600 text-white rounded-full flex items-center justify-center font-bold text-[10px] shadow-sm shrink-0"><i class="fa-solid fa-bed"></i></span>
                            <h4 class="font-bold text-[15px] sm:text-[16px] text-slate-900 break-keep leading-snug line-clamp-2">${firstEvt.name}</h4>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0 pl-2 border-l border-indigo-200/60">
                            <a href="${hotelMapUrl}" target="_blank" class="text-blue-500 hover:bg-blue-50 w-7 h-7 rounded-full flex items-center justify-center transition" title="지도보기"><i class="fa-solid fa-map-location-dot text-xs sm:text-sm"></i></a>
                            ${hotelDeleteBtn}
                        </div>
                    </div>
                    <div class="w-full">${memoInputHtml}</div>
                </div>
            </div>
        `;
    } else {
        if (!isAllView) {
            eventsHtml += `<div class="px-3 sm:px-4 py-1.5 bg-white">
                <button onclick="openSelectPlaceModal(${dayIdx})" class="w-full bg-slate-50 text-indigo-600 py-2 px-2 rounded-xl font-bold text-[13px] sm:text-[14px] transition border border-dashed border-indigo-300 flex items-center justify-center gap-1.5 shadow-sm hover:bg-indigo-50"><i class="fa-solid fa-bed"></i> Day ${currentDayObj.dayNum} 숙소 추가</button>
            </div>`;
        }
    }

    const startIndex = hasHotel ? 1 : 0;
    const actualEvents = currentDayObj.events.slice(startIndex);

    if (actualEvents.length === 0 && !hasHotel) {
        let emptyAddBtn = isAllView ? '' : `<button onclick="openSelectPlaceModal(${dayIdx})" class="bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-sm sm:text-base px-5 py-2.5 rounded-lg shadow-sm transition">등록된 장소에서 선택하여 추가</button>`;
        eventsHtml += `<div class="py-12 mx-4 sm:mx-6 mt-4 bg-white rounded-2xl border border-dashed border-slate-300 text-center flex flex-col items-center justify-center"><i class="fa-solid fa-map-location-dot text-4xl text-slate-200 mb-3"></i><p class="text-sm sm:text-base text-slate-500 mb-4">등록된 방문 순서가 없습니다.</p>${emptyAddBtn}</div>`;
    } else {
        actualEvents.forEach((evt, subIdx) => {
            const evtIdx = startIndex + subIdx;
            const hasCoords = (evt.lat && evt.lng);
            
            if (hasCoords && prevValidEvent) {
                let currentTransport = evt.transport || '운전';
                let route = calculateRouteInfo(prevValidEvent.lat, prevValidEvent.lng, evt.lat, evt.lng, currentTransport);
                let travelModeMap = { '운전': 'driving', '대중교통': 'transit', '도보': 'walking', '자전거': 'bicycling' };
                let routeUrl = `https://www.google.com/maps/dir/?api=1&origin=${prevValidEvent.lat},${prevValidEvent.lng}&destination=${evt.lat},${evt.lng}&travelmode=${travelModeMap[currentTransport]}`;

                let transportSelectorHtml = `<select onchange="updateEventTransport(${dayIdx}, ${evtIdx}, this.value)" ${isAllView ? 'disabled' : ''} class="bg-white border border-slate-200 rounded-md px-2 py-1 outline-none text-slate-700 font-normal shadow-sm ${isAllView ? 'cursor-default appearance-none' : 'cursor-pointer hover:border-cyan-400'} text-[11px] sm:text-[12px]">
                        <option value="운전" ${currentTransport==='운전'?'selected':''}>운전</option>
                        <option value="대중교통" ${currentTransport==='대중교통'?'selected':''}>대중교통</option>
                        <option value="도보" ${currentTransport==='도보'?'selected':''}>도보</option>
                        <option value="자전거" ${currentTransport==='자전거'?'selected':''}>자전거</option>
                    </select>`;

                eventsHtml += `
                    <div class="my-1 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 bg-slate-100/80 mx-3 sm:mx-4 px-3 py-1.5 rounded-lg border border-slate-200/80 text-[11px] sm:text-[12px] text-slate-600 shadow-sm w-[calc(100%-1.5rem)] sm:w-[calc(100%-2rem)]">
                        <div class="flex items-center gap-2">
                            ${transportSelectorHtml}
                        </div>
                        <div class="flex items-center gap-2 sm:gap-3 shrink-0 font-normal ml-auto sm:ml-0">
                            <span class="whitespace-nowrap">거리: <strong class="font-normal text-slate-800">${route.distance}</strong></span>
                            <span class="whitespace-nowrap">소요: <strong class="font-normal text-cyan-600">${route.duration}</strong></span>
                            <a href="${routeUrl}" target="_blank" class="ml-1 bg-white border border-blue-200 text-blue-600 px-2 py-1 rounded-md shadow-sm flex items-center gap-1.5 font-normal text-[11px] sm:text-[12px]" title="경로 보기"><i class="fa-solid fa-route"></i></a>
                        </div>
                    </div>
                `;
            }

            let displayNum = ''; let isMidHotel = (evt.type === 'hotel' || evt.group === '호텔');
            if (hasCoords) { displayNum = coordIndex++; prevValidEvent = evt; }
            let iconTheme = isMidHotel ? 'bg-indigo-600' : 'bg-cyan-600'; let displayIcon = isMidHotel ? '<i class="fa-solid fa-bed text-[10px]"></i>' : displayNum;
            const numCircle = displayNum ? `<span class="w-6 h-6 ${iconTheme} text-white rounded-full flex items-center justify-center font-extrabold text-[11px] sm:text-[12px] shadow-sm shrink-0">${displayIcon}</span>` : `<span class="w-6 h-6 ${iconTheme} text-white rounded-full flex items-center justify-center font-bold text-[10px] shadow-sm shrink-0"><i class="fa-solid fa-location-dot"></i></span>`;
            
            let singleMapUrl = `https://www.google.com/maps/search/?api=1&query=${(evt.lat && evt.lng) ? evt.lat+','+evt.lng : encodeURIComponent(evt.name + ' 오키나와')}`;
            
            let moveUpBtn = `<button onclick="moveEvent(${dayIdx}, ${evtIdx}, -1)" class="w-full h-1/2 bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition border-b border-slate-200" title="위로"><i class="fa-solid fa-chevron-up text-[10px]"></i></button>`;
            let moveDownBtn = `<button onclick="moveEvent(${dayIdx}, ${evtIdx}, 1)" class="w-full h-1/2 bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition" title="아래로"><i class="fa-solid fa-chevron-down text-[10px]"></i></button>`;
            let reorderBoxHtml = isAllView ? '' : `<div class="flex flex-col w-6 h-[32px] bg-slate-50 rounded border border-slate-200 overflow-hidden shrink-0 shadow-inner ml-2">${moveUpBtn}${moveDownBtn}</div>`;
            let deleteBtnHtml = isAllView ? '' : `<button onclick="removeEvent(${dayIdx}, ${evtIdx})" class="text-rose-400 hover:bg-rose-50 w-7 h-7 rounded-full flex items-center justify-center transition" title="삭제"><i class="fa-solid fa-trash-can text-xs sm:text-sm"></i></button>`;

            let memoInputHtml = `<input type="text" value="${evt.memo || ''}" oninput="updateEventMemo(${dayIdx}, ${evtIdx}, this.value)" placeholder="메모 (주차, 입장료 등)" ${isAllView ? 'readonly' : ''} class="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1 text-[11px] sm:text-[12px] text-slate-700 outline-none ${isAllView ? 'cursor-default' : 'focus:bg-white focus:border-cyan-400'}">`;

            eventsHtml += `
                <div class="px-3 sm:px-4 py-1">
                    <div class="flex flex-col bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden py-2 px-3 gap-1.5">
                        <div class="flex items-center justify-between w-full">
                            <div class="flex items-center gap-3 flex-1 min-w-0">
                                ${numCircle}
                                <h4 class="font-bold text-[15px] sm:text-[16px] text-slate-900 break-keep leading-snug line-clamp-2">${evt.name}</h4>
                            </div>
                            <div class="flex items-center gap-1.5 shrink-0 pl-2 border-l border-slate-100">
                                <a href="${singleMapUrl}" target="_blank" class="text-blue-500 hover:bg-blue-50 w-7 h-7 rounded-full flex items-center justify-center transition" title="지도보기"><i class="fa-solid fa-map-location-dot text-xs sm:text-sm"></i></a>
                                ${deleteBtnHtml}
                            </div>
                        </div>
                        <div class="flex items-center w-full">
                            <div class="flex-1 min-w-0">
                                ${memoInputHtml}
                            </div>
                            ${reorderBoxHtml}
                        </div>
                    </div>
                </div>
            `;
        });

        if (!isAllView) {
            eventsHtml += `<div class="px-3 sm:px-4 py-2 bg-white">
                <button onclick="openSelectPlaceModal(${dayIdx})" class="w-full bg-slate-50 text-slate-600 py-2.5 px-2 rounded-xl font-bold text-[13px] sm:text-[14px] transition border border-dashed border-slate-300 flex items-center justify-center gap-1.5 shadow-sm hover:bg-slate-100"><i class="fa-solid fa-arrow-pointer"></i> <span class="tracking-tight">등록된 장소에서 선택하여 추가</span></button>
            </div>`;
        }
    }

    let dayCompanionsHtml = currentDayObj.companions ? `<div class="text-[11px] sm:text-xs font-bold text-cyan-800 mt-0.5 truncate"><i class="fa-solid fa-users mr-1"></i>${currentDayObj.companions}</div>` : '';
    
    let dayTitleHtml = `
        <div class="flex-1 min-w-0 pr-2">
            <div class="flex items-baseline gap-2 flex-wrap">
                <span class="font-extrabold text-xl sm:text-2xl text-cyan-900 tracking-tight">Day ${currentDayObj.dayNum}</span>
                <span class="text-sm sm:text-base text-cyan-700 font-medium">${currentDayObj.date}</span>
            </div>
            ${dayCompanionsHtml}
        </div>
    `;

    let headerWrapperClass = isAllView ? 
        "bg-cyan-50/95 border-b border-cyan-200 px-4 sm:px-6 py-3 shadow-sm flex justify-between items-center transition-all" 
        : 
        "day-header-sticky rounded-t-2xl sticky bg-cyan-50/95 backdrop-blur-md border-b border-cyan-200 px-4 sm:px-6 py-3 z-[30] shadow-sm flex justify-between items-center transition-all";
    
    let isPlaceMode = rightPanelMode === 'place';
    let toggleBtnText = isPlaceMode ? '경비' : '장소';
    let toggleBtnIcon = isPlaceMode ? 'fa-won-sign' : 'fa-map-pin';
    let toggleBtnBg = isPlaceMode ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-indigo-600 hover:bg-indigo-700';

    let actionButtonsHtml = `
        <button onclick="openSelectPlaceModal(${dayIdx})" class="bg-indigo-500 text-white w-8 h-8 sm:w-auto sm:px-3 sm:py-1.5 rounded-lg text-[14px] font-bold shadow-sm flex items-center justify-center transition hover:bg-indigo-600" title="등록된 장소에서 선택"><i class="fa-solid fa-plus sm:mr-1.5"></i><span class="hidden sm:inline">추가</span></button>
        <button onclick="toggleRightPanel()" class="${toggleBtnBg} text-white w-8 h-8 sm:w-auto sm:px-3 sm:py-1.5 rounded-lg text-[14px] font-bold shadow-sm flex items-center justify-center transition" title="${toggleBtnText} 토글"><i class="fa-solid ${toggleBtnIcon} sm:mr-1.5"></i><span class="hidden sm:inline">${toggleBtnText}</span></button>
        ${isAllView ? '' : `<button onclick="manualSaveData()" class="bg-slate-800 text-white w-8 h-8 sm:w-auto sm:px-3 sm:py-1.5 rounded-lg text-[14px] font-bold shadow-sm flex items-center justify-center transition hover:bg-slate-900" title="저장"><i class="fa-solid fa-floppy-disk sm:mr-1.5"></i><span class="hidden sm:inline">저장</span></button>`}
        <button onclick="openDayMapModal(${dayIdx})" class="bg-sky-500 text-white w-8 h-8 sm:w-auto sm:px-3 sm:py-1.5 rounded-lg text-[14px] font-bold shadow-sm flex items-center justify-center transition hover:bg-sky-600" title="지도보기"><i class="fa-solid fa-map-location-dot sm:mr-1.5"></i><span class="hidden sm:inline">지도</span></button>
    `;

    let topActionHtml = `<div class="flex items-center gap-1.5 sm:gap-2 shrink-0">${actionButtonsHtml}</div>`;

    let topSectionHtml = `
        <div class="${headerWrapperClass}">
            ${dayTitleHtml}
            ${topActionHtml}
        </div>
    `;

    return `
        <div class="${isAllView ? 'bg-cyan-50/30 border-y border-cyan-100/60 shadow-sm overflow-hidden mb-6' : 'bg-transparent pb-6'}">
            ${topSectionHtml}
            <div class="space-y-0 px-0">${eventsHtml}</div>
        </div>
    `;
}

function formatTabDateWithWeekday(dayObj, idx) {
    const weekNames = ['일', '월', '화', '수', '목', '금', '토'];
    const rawDate = (dayObj && dayObj.date ? dayObj.date : '').trim();

    if (rawDate) {
        const match = rawDate.match(/^(\d{1,2}\/\d{1,2})\s*\(?([일월화수목금토])?\)?/);
        if (match) {
            const md = match[1];
            let wk = match[2];
            if (!wk) {
                const startVal = tripData.startDate || '2026-12-27';
                const start = new Date(startVal.replace(/-/g, '/'));
                if (!isNaN(start.getTime())) {
                    const target = new Date(start);
                    target.setDate(start.getDate() + ((dayObj.dayNum || (idx + 1)) - 1));
                    wk = weekNames[target.getDay()];
                }
            }
            return wk ? `${md} (${wk})` : md;
        }
    }

    const startVal = tripData.startDate || '2026-12-27';
    const start = new Date(startVal.replace(/-/g, '/'));
    if (isNaN(start.getTime())) return '';
    const target = new Date(start);
    target.setDate(start.getDate() + ((dayObj && dayObj.dayNum ? dayObj.dayNum : (idx + 1)) - 1));
    return `${target.getMonth() + 1}/${target.getDate()} (${weekNames[target.getDay()]})`;
}

function renderPlanner() {
    const days = tripData.days || [];
    
    // 스마트폰: 전체일정 왼쪽에 체크 아이콘만 / 태블릿 이상: 전체일정 위에 체크 아이콘 + '체크' 텍스트
    let isChkActive = (window.innerWidth >= 768 && centerViewMode === 'checklist');
    let tabsHtml = `<button onclick="handleChecklistNavClick()" class="w-auto md:w-full shrink-0 px-3 py-2 md:px-2 md:py-3 rounded-lg text-[13px] md:text-sm font-bold transition text-center whitespace-nowrap border ${isChkActive ? 'bg-cyan-600 border-cyan-600 text-white shadow-md' : 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 shadow-sm'} flex items-center justify-center gap-1" title="체크리스트">
        <i class="fa-solid fa-list-check"></i><span class="hidden md:inline">체크</span>
    </button>`;

    tabsHtml += `<button onclick="centerViewMode = 'itinerary'; setActiveDay(-1);" class="w-auto md:w-full shrink-0 px-3.5 py-2 md:px-2 md:py-3 rounded-lg text-[13px] md:text-sm font-bold transition text-center whitespace-nowrap border ${(centerViewMode === 'itinerary' && tripData.activeDay === -1) ? 'bg-cyan-600 border-cyan-600 text-white shadow-md' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50'}">전체일정</button>`;
    
    tabsHtml += days.map((d, idx) => {
        const isSelected = (centerViewMode === 'itinerary' && idx === tripData.activeDay);
        const dateWithWeekday = formatTabDateWithWeekday(d, idx);
        return `
            <button onclick="centerViewMode = 'itinerary'; setActiveDay(${idx});" class="w-auto md:w-full shrink-0 px-2.5 py-1.5 md:px-1.5 md:py-2 rounded-lg transition text-center whitespace-nowrap border flex flex-col items-center justify-center gap-0.5 leading-tight ${isSelected ? 'bg-cyan-50 border-cyan-400 text-cyan-800 shadow-sm' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-700 hover:bg-slate-50'}">
                <span class="block text-[13px] md:text-[15px] font-bold">Day ${d.dayNum}</span>
                <span class="block text-[10px] lg:text-[10.5px] font-medium ${isSelected ? 'text-cyan-700' : 'text-slate-400'}">${dateWithWeekday}</span>
            </button>
        `;
    }).join('');

    document.getElementById('day-tabs').innerHTML = tabsHtml;

    const contentContainer = document.getElementById('day-content');
    if (window.innerWidth >= 768 && centerViewMode === 'checklist') {
        contentContainer.innerHTML = renderChecklistPanel();
        setTimeout(() => {
            contentContainer.querySelectorAll('.check-textarea').forEach(ta => autoResizeChecklistTextarea(ta));
        }, 10);
    } else {
        if (tripData.activeDay === -1) {
            let allHtml = days.map((d, i) => renderDayContent(i, true)).join('');
            contentContainer.innerHTML = allHtml;
        } else {
            if (days[tripData.activeDay]) {
                contentContainer.innerHTML = renderDayContent(tripData.activeDay, false);
            }
        }
    }
    setTimeout(updateStickyPositions, 50);
}

function updateEventMemo(dayIdx, evtIdx, val) { tripData.days[dayIdx].events[evtIdx].memo = val; saveDataToLocalStorage(); }

function setActiveDay(idx) { tripData.activeDay = idx; renderPlanner(); }

function moveEvent(dayIdx, evtIdx, dir) {
    const evts = tripData.days[dayIdx].events; const tgt = evtIdx + dir;
    if (tgt < 0 || tgt >= evts.length) return;
    let temp = evts[evtIdx]; evts[evtIdx] = evts[tgt]; evts[tgt] = temp;
    renderPlanner(); saveDataToLocalStorage();
}

function removeEvent(dayIdx, evtIdx) { tripData.days[dayIdx].events.splice(evtIdx, 1); renderPlanner(); saveDataToLocalStorage(); }

function updateEventTransport(dayIdx, evtIdx, val) { tripData.days[dayIdx].events[evtIdx].transport = val; renderPlanner(); saveDataToLocalStorage(); }

function openTimelineAddModal(mode, dayIdx) {
    if(tripData.activeDay !== dayIdx && tripData.activeDay !== -1) {
        setActiveDay(dayIdx);
    }
    switchCategory(mode === 'hotel' ? '호텔' : '관광지');
    
    if(rightPanelMode === 'expense') toggleRightPanel('place');

    const rightPanel = document.getElementById('right-sidebar');
    if(window.innerWidth < 768) {
        rightPanel.scrollIntoView({ behavior: 'smooth' });
    } else {
        rightPanel.classList.add('ring-4', 'ring-cyan-500', 'ring-opacity-50');
        setTimeout(() => rightPanel.classList.remove('ring-4', 'ring-cyan-500', 'ring-opacity-50'), 800);
    }
}

// --- 일정 이미지 캡처 및 공유 ---
function generateDayHtmlForCapture(day) {
    let eventsHtml = '';
    if (!day.events || day.events.length === 0) { eventsHtml = `<div style="text-align: center; color: #94a3b8; padding: 40px 0;">등록된 일정이 없습니다.</div>`; }
    else {
        day.events.forEach((evt, i) => {
            let isHotel = (evt.type === 'hotel' || evt.group === '호텔');
            let icon = isHotel ? '🏨 숙소' : '📍 ' + (evt.category || '명소');
            let trans = evt.transport ? `<span style="color: #0891b2; font-weight: bold; font-size: 13px; margin-left: 8px;">🚗 ${evt.transport}</span>` : '';
            let memoHtml = evt.memo ? `<div style="font-size: 13px; color: #475569; margin-top: 6px; background: #f1f5f9; padding: 6px 10px; border-radius: 6px;">📝 ${evt.memo}</div>` : '';

            eventsHtml += `
            <div style="display: flex; flex-direction: column; background: white; border: 1px solid #e2e8f0; border-radius: 12px; margin-bottom: 12px; padding: 12px 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                <div style="display: flex; align-items: center;">
                    <div style="background: ${isHotel ? '#4f46e5' : '#0891b2'}; color: white; width: 28px; height: 28px; border-radius: 50%; display: flex; justify-content: center; align-items: center; font-weight: bold; font-size: 14px; margin-right: 14px; flex-shrink: 0;">${isHotel ? 'H' : i+1}</div>
                    <div style="flex: 1;">
                        <div style="font-size: 12px; color: ${isHotel ? '#4f46e5' : '#64748b'}; font-weight: bold; margin-bottom: 4px;">${icon}${trans}</div>
                        <div style="font-size: 19px; color: #0f172a; font-weight: bold; line-height: 1.4;">${evt.name}</div>
                    </div>
                </div>
                ${memoHtml}
            </div>`;
        });
    }
    
    let dayCompsHtml = day.companions ? `<div style="font-size: 14px; font-weight: bold; color: #0891b2; margin-top: 6px; background: white; display: inline-block; padding: 4px 10px; border-radius: 20px;">👥 동행자: ${day.companions}</div>` : '';

    return `<div style="background: #f8fafc; padding: 24px; font-family: 'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, sans-serif;">
        <div style="background: linear-gradient(to right, #0891b2, #1d4ed8); border-radius: 16px; padding: 20px; color: white; margin-bottom: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
            <div style="font-size: 28px; font-weight: 800; margin-bottom: 4px;">Day ${day.dayNum}</div>
            <div style="font-size: 16px; font-weight: 500; opacity: 0.9;">${day.date}</div>
            ${dayCompsHtml}
        </div>
        <div style="background: white; border-radius: 16px; padding: 16px; box-shadow: 0 4px 6px rgba(0,0,0,0.05); border: 1px solid #f1f5f9;">${eventsHtml}</div>
        <div style="text-align: center; margin-top: 16px; color: #94a3b8; font-size: 12px; font-weight: bold;">오키나와 완벽 맞춤형 여행 플래너</div>
    </div>`;
}

async function shareAllDaysAsImages() {
    if (tripData.days.length === 0) { alert('공유할 일정이 없습니다.'); return; }
    let loader = document.createElement('div');
    loader.id = 'share-loader';
    loader.innerHTML = '<div class="flex flex-col items-center"><i class="fa-solid fa-spinner fa-spin text-4xl text-white mb-3"></i><p class="text-white font-bold text-sm mt-2">일정 이미지를 생성 중입니다...</p><p class="text-white/70 text-[11px] mt-1">잠시만 기다려주세요 (약 3~5초 소요)</p></div>';
    loader.className = 'fixed inset-0 z-[100] bg-slate-900/80 flex items-center justify-center';
    document.body.appendChild(loader);

    try {
        let captureArea = document.createElement('div');
        captureArea.style.position = 'absolute'; captureArea.style.top = '-9999px'; captureArea.style.left = '0'; captureArea.style.width = '400px'; 
        document.body.appendChild(captureArea);
        let imageFiles = [];
        for (let i = 0; i < tripData.days.length; i++) {
            let day = tripData.days[i];
            let dayContainer = document.createElement('div');
            dayContainer.innerHTML = generateDayHtmlForCapture(day);
            captureArea.appendChild(dayContainer);
            await new Promise(r => setTimeout(r, 200)); 
            let canvas = await html2canvas(dayContainer, { scale: 2, useCORS: true, backgroundColor: '#f8fafc' });
            let blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
            let file = new File([blob], `Okinawa_Day${day.dayNum}.png`, { type: 'image/png' });
            imageFiles.push(file);
            captureArea.innerHTML = '';
        }
        document.body.removeChild(captureArea);

        if (navigator.canShare && navigator.canShare({ files: imageFiles })) {
            await navigator.share({ title: '오키나와 여행 일정', files: imageFiles });
        } else {
            alert('현재 브라우저에서는 여러 장 동시 공유를 지원하지 않아, 각 일정 이미지를 기기에 다운로드합니다.');
            for (let file of imageFiles) {
                let url = URL.createObjectURL(file);
                let a = document.createElement('a'); a.href = url; a.download = file.name;
                document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
                await new Promise(r => setTimeout(r, 400));
            }
        }
    } catch (error) { console.error(error); alert('이미지 생성 또는 공유 중 오류가 발생했습니다.'); } 
    finally { let loaderEl = document.getElementById('share-loader'); if (loaderEl) document.body.removeChild(loaderEl); }
}
