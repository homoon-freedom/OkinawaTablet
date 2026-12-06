function updateStickyPositions() {
    const header = document.querySelector('header');
    const dayTabsContainer = document.getElementById('day-tabs-container');
    const rightSidebar = document.getElementById('right-sidebar');
    if(header) {
        const hHeight = header.offsetHeight;
        
        if (window.innerWidth >= 768) {
            if(dayTabsContainer) dayTabsContainer.style.top = (hHeight + 16) + 'px';
            if(rightSidebar) rightSidebar.style.top = (hHeight + 16) + 'px';
        } else {
            if(dayTabsContainer) dayTabsContainer.style.top = hHeight + 'px';
        }
        
        let tabsOffset = 0;
        let topMargin = window.innerWidth >= 768 ? 16 : 0;
        
        if (window.innerWidth < 768 && dayTabsContainer) {
            tabsOffset = dayTabsContainer.offsetHeight + 12;
        }
        
        const dayHeaders = document.querySelectorAll('.day-header-sticky');
        dayHeaders.forEach(el => {
            el.style.top = (hHeight + topMargin + tabsOffset) + 'px';
        });
    }
}
window.addEventListener('resize', updateStickyPositions);

function toggleRightPanel(forceMode = null) {
    if (forceMode) {
        if(rightPanelMode === forceMode) return;
        rightPanelMode = forceMode;
    } else {
        rightPanelMode = rightPanelMode === 'place' ? 'expense' : 'place';
    }
    
    const placePanel = document.getElementById('place-add-panel');
    const expensePanel = document.getElementById('expense-panel');

    if (rightPanelMode === 'expense') {
        placePanel.classList.add('hidden');
        placePanel.classList.remove('flex');
        expensePanel.classList.remove('hidden');
        expensePanel.classList.add('flex');
        initExpenseApp(); 
        
        if(window.innerWidth < 768) {
            document.getElementById('right-sidebar').scrollIntoView({ behavior: 'smooth' });
        }
    } else {
        expensePanel.classList.add('hidden');
        expensePanel.classList.remove('flex');
        placePanel.classList.remove('hidden');
        placePanel.classList.add('flex');
    }

    renderPlanner();
}

// 여행 장소 / 제목 설정창 접기/펼치기 토글 함수 (기본 숨김)
function toggleTripSettingsBox() {
    const content = document.getElementById('tripSettingsContent');
    const icon = document.getElementById('tripSettingsToggleIcon');
    if (content.classList.contains('hidden')) {
        content.classList.remove('hidden');
        if (icon) icon.innerHTML = '<i class="fa-solid fa-chevron-up"></i>';
    } else {
        content.classList.add('hidden');
        if (icon) icon.innerHTML = '<i class="fa-solid fa-chevron-down"></i>';
    }
}

function updateHeaderDateDisplay() {
    const startVal = tripData.startDate || '2026-12-27';
    const endVal = tripData.endDate || '2027-01-03';
    const format = (dateStr) => dateStr.replace(/-/g, '. ') + '.';
    document.getElementById('header-date-display').innerText = `${format(startVal)} - ${format(endVal)}`;
}

function toggleCompanions() {
    const container = document.getElementById('day-companions-container');
    const btn = document.getElementById('companionsToggleBtn');
    if (container.classList.contains('hidden')) {
        container.classList.remove('hidden'); btn.innerText = '숨기기';
    } else {
        container.classList.add('hidden'); btn.innerText = '보이기';
    }
}

function openSettingsModal() { 
    if (settingsFp) settingsFp.setDate([tripData.startDate, tripData.endDate]);
    let compHtml = '';
    tripData.days.forEach((d, i) => {
        compHtml += `<div class="flex items-center gap-2 w-full"><label class="w-12 text-sm font-bold text-slate-600 whitespace-nowrap">Day ${d.dayNum}</label><input type="text" id="comp-day-${i}" value="${d.companions || ''}" placeholder="예: 찬다, 냐나, 미르" class="flex-1 min-w-0 box-border bg-slate-50 border border-slate-300 text-slate-800 px-2 py-1.5 rounded text-xs outline-none focus:border-cyan-400"></div>`;
    });
    document.getElementById('day-companions-container').innerHTML = compHtml;
    document.getElementById('day-companions-container').classList.add('hidden');
    document.getElementById('companionsToggleBtn').innerText = '보이기';
    document.getElementById('settingsModal').classList.remove('hidden'); 
}

function closeSettingsModal() { document.getElementById('settingsModal').classList.add('hidden'); }

function shareFromSettings() { closeSettingsModal(); shareAllDaysAsImages(); }

function generateDaysFromDates() {
    const startVal = tripData.startDate || '2026-12-27'; const endVal = tripData.endDate || '2027-01-03';
    const start = new Date(startVal.replace(/-/g, '/')); const end = new Date(endVal.replace(/-/g, '/'));
    let timeDiff = end.getTime() - start.getTime(); let dayCount = Math.floor(timeDiff / (1000 * 3600 * 24)) + 1;
    if (isNaN(dayCount) || dayCount <= 0) dayCount = 1;
    
    const weekNames = ['일', '월', '화', '수', '목', '금', '토'];
    let oldDays = tripData.days || []; let newDays = [];
    for (let i = 0; i < dayCount; i++) {
        let currDate = new Date(start); currDate.setDate(start.getDate() + i);
        let dateStr = `${currDate.getMonth() + 1}/${currDate.getDate()} (${weekNames[currDate.getDay()]})`;
        let existing = oldDays[i] || { events: [], companions: '' };
        newDays.push({ dayNum: i + 1, date: dateStr, events: existing.events, companions: existing.companions });
    }
    tripData.days = newDays;
    if (tripData.activeDay !== -1 && tripData.activeDay >= dayCount) tripData.activeDay = -1;
    saveDataToLocalStorage();
}

function updateTripSettings() {
    if (settingsFp && settingsFp.selectedDates.length === 2) {
        const format = flatpickr.formatDate;
        tripData.startDate = format(settingsFp.selectedDates[0], "Y-m-d"); tripData.endDate = format(settingsFp.selectedDates[1], "Y-m-d");
        if (headerFp) headerFp.setDate(settingsFp.selectedDates);
    } else { alert("여행 기간(출발일과 귀국일)을 달력에서 모두 선택해주세요."); return; }
    
    tripData.days.forEach((d, i) => {
        let input = document.getElementById(`comp-day-${i}`); if(input) d.companions = input.value.trim();
    });
    generateDaysFromDates(); updateHeaderDateDisplay(); renderPlanner(); 
    alert('설정 내역이 저장되었습니다.'); closeSettingsModal();
}

// --- 백업 / 복구 관련 로직 ---
let backupDataPayload = null;
let restoreImportedData = null;

function openBackupModal() {
    closeSettingsModal();
    const daysContainer = document.getElementById('backup-days-container');
    let daysHtml = '';
    tripData.days.forEach((d, i) => {
        daysHtml += `
            <label class="flex items-center gap-2 cursor-pointer w-full text-slate-700 text-sm hover:bg-slate-50 p-1 rounded transition">
                <input type="checkbox" value="${i}" checked class="backup-day-chk w-4 h-4 accent-[#0088cc] rounded">
                <span class="font-bold w-[45px]">Day ${d.dayNum}</span>
                <span class="text-xs text-slate-500 font-medium">(${d.date})</span>
            </label>
        `;
    });
    daysContainer.innerHTML = daysHtml;

    const placesContainer = document.getElementById('backup-places-container');
    const regions = [{k:'south', v:'남부'}, {k:'central', v:'중부'}, {k:'north', v:'북부'}];
    const groups = ['관광지', '식당', '카페', '쇼핑', '액티비티', '호텔'];
    let placesHtml = '';
    regions.forEach(r => {
        groups.forEach(g => {
            placesHtml += `
                <label class="flex items-center gap-2 cursor-pointer w-full text-slate-700 text-sm hover:bg-slate-50 p-1 rounded transition">
                    <input type="checkbox" value="${r.k}|${g}" checked class="backup-place-chk w-4 h-4 accent-[#0088cc] rounded">
                    <span class="font-bold text-slate-600">[${r.v}]</span> ${g}
                </label>
            `;
        });
    });
    placesContainer.innerHTML = placesHtml;

    document.getElementById('backupModal').classList.remove('hidden');
}

function closeBackupModal() {
    document.getElementById('backupModal').classList.add('hidden');
}

function checkAllClass(className, isChecked) {
    document.querySelectorAll('.' + className).forEach(chk => {
        chk.checked = isChecked;
    });
}

function executeBackup() {
    const backupMeta = document.getElementById('backup_meta').checked;
    const dayChks = document.querySelectorAll('.backup-day-chk:checked');
    const placeChks = document.querySelectorAll('.backup-place-chk:checked');

    let exportTripData = {
        startDate: backupMeta ? tripData.startDate : null,
        endDate: backupMeta ? tripData.endDate : null,
        activeDay: -1,
        days: []
    };

    let selectedDaysIndex = Array.from(dayChks).map(chk => parseInt(chk.value));
    tripData.days.forEach((d, i) => {
        if (selectedDaysIndex.includes(i)) {
            exportTripData.days.push(JSON.parse(JSON.stringify(d)));
        } else {
            exportTripData.days.push({ dayNum: d.dayNum, date: d.date, events: [], companions: '' });
        }
    });

    let exportPlacesData = { south: [], central: [], north: [] };
    let selectedPlaceKeys = Array.from(placeChks).map(chk => chk.value);
    
    ['south', 'central', 'north'].forEach(reg => {
        if(placesData[reg]) {
            placesData[reg].forEach(p => {
                let key = `${reg}|${p.group}`;
                if (p.recommended || (p.id && p.id.startsWith('custom-')) || selectedPlaceKeys.includes(key)) {
                    exportPlacesData[reg].push(JSON.parse(JSON.stringify(p)));
                }
            });
        }
    });

    const expensePayload = {
        tripTitle: document.getElementById('tripTitleInput') ? document.getElementById('tripTitleInput').value : '',
        participants: participants,
        settlementMode: settlementMode,
        couples: couples,
        expenses: expenses
    };

    const finalPayload = {
        version: "2.1",
        exportedAt: new Date().toLocaleString(),
        tripData: exportTripData,
        placesData: exportPlacesData,
        expenseData: expensePayload,
        checklistItems: checklistItems
    };

    const jsonStr = JSON.stringify(finalPayload, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = url;
    downloadAnchor.download = `okinawa_custom_backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(downloadAnchor); downloadAnchor.click(); document.body.removeChild(downloadAnchor);
    setTimeout(() => URL.revokeObjectURL(url), 100);
    
    closeBackupModal();
}

function openRestoreModal() {
    closeSettingsModal();
    document.getElementById('restoreFileInput').value = '';
    document.getElementById('restoreFileName').innerText = '';
    document.getElementById('restoreOptionsContainer').classList.add('hidden');
    document.getElementById('executeRestoreBtn').disabled = true;
    document.getElementById('executeRestoreBtn').classList.remove('bg-amber-500', 'hover:bg-amber-600', 'text-white');
    document.getElementById('executeRestoreBtn').classList.add('bg-slate-300', 'text-slate-500', 'cursor-not-allowed');
    document.getElementById('executeRestoreBtn').innerText = '파일을 먼저 선택해주세요';
    restoreImportedData = null;

    document.getElementById('restoreModal').classList.remove('hidden');
}

function closeRestoreModal() {
    document.getElementById('restoreModal').classList.add('hidden');
}

function handleRestoreFileSelect(event) {
    const file = event.target.files[0];
    if (!file) return;
    document.getElementById('restoreFileName').innerText = `선택된 파일: ${file.name}`;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const imported = JSON.parse(e.target.result);
            restoreImportedData = imported;
            
            renderRestoreOptions(imported);

            document.getElementById('restoreOptionsContainer').classList.remove('hidden');
            const btn = document.getElementById('executeRestoreBtn');
            btn.disabled = false;
            btn.classList.remove('bg-slate-300', 'text-slate-500', 'cursor-not-allowed');
            btn.classList.add('bg-amber-500', 'hover:bg-amber-600', 'text-white');
            btn.innerText = '선택 항목 복구 (현재 데이터 덮어쓰기)';

        } catch (err) {
            alert('올바른 백업 파일(.json)이 아닙니다.');
            document.getElementById('restoreFileInput').value = '';
            document.getElementById('restoreFileName').innerText = '';
        }
    };
    reader.readAsText(file);
}

function renderRestoreOptions(data) {
    let tData = data.tripData || data;
    
    const daysContainer = document.getElementById('restore-days-container');
    let daysHtml = '';
    if (tData.days && tData.days.length > 0) {
        tData.days.forEach((d, i) => {
            let hasEvents = d.events && d.events.length > 0;
            daysHtml += `
                <label class="flex items-center gap-2 cursor-pointer w-full text-slate-700 text-sm hover:bg-slate-50 p-1 rounded transition">
                    <input type="checkbox" value="${i}" ${hasEvents ? 'checked' : ''} class="restore-day-chk w-4 h-4 accent-amber-500 rounded">
                    <span class="font-bold w-[45px]">Day ${d.dayNum}</span>
                    <span class="text-xs text-slate-500 font-medium">(${d.date}) ${hasEvents ? `<span class="text-amber-600 ml-1">일정 ${d.events.length}개</span>` : '일정 없음'}</span>
                </label>
            `;
        });
    } else {
        daysHtml = '<div class="text-sm text-slate-400">파일에 일정 데이터가 없습니다.</div>';
    }
    daysContainer.innerHTML = daysHtml;

    const placesContainer = document.getElementById('restore-places-container');
    let pData = data.placesData || {south:[], central:[], north:[]};
    const regions = [{k:'south', v:'남부'}, {k:'central', v:'중부'}, {k:'north', v:'북부'}];
    
    let existingPlaceKeys = {};
    regions.forEach(r => {
        if(pData[r.k]) {
            pData[r.k].forEach(p => {
                let key = `${r.k}|${p.group}`;
                existingPlaceKeys[key] = (existingPlaceKeys[key] || 0) + 1;
            });
        }
    });

    let placesHtml = '';
    let placeCount = 0;
    for (const [key, count] of Object.entries(existingPlaceKeys)) {
        let [reg, grp] = key.split('|');
        let regName = reg === 'south' ? '남부' : (reg === 'central' ? '중부' : '북부');
        placesHtml += `
            <label class="flex items-center gap-2 cursor-pointer w-full text-slate-700 text-sm hover:bg-slate-50 p-1 rounded transition">
                <input type="checkbox" value="${key}" checked class="restore-place-chk w-4 h-4 accent-amber-500 rounded">
                <span class="font-bold text-slate-600">[${regName}]</span> ${grp} <span class="text-xs text-amber-600 ml-1">(${count}개)</span>
            </label>
        `;
        placeCount++;
    }
    if (placeCount === 0) {
        placesHtml = '<div class="text-sm text-slate-400">파일에 장소 데이터가 없습니다.</div>';
    }
    placesContainer.innerHTML = placesHtml;
}

function toggleCheckbox(id) {
    const cb = document.getElementById(id);
    cb.checked = !cb.checked;
}

function executeRestore() {
    if (!restoreImportedData) return;
    
    const restoreMeta = document.getElementById('restore_meta').checked;
    const restoreExp = document.getElementById('restore_expense').checked;
    const restoreChk = document.getElementById('restore_checklist').checked;
    const dayChks = document.querySelectorAll('.restore-day-chk:checked');
    const placeChks = document.querySelectorAll('.restore-place-chk:checked');

    let impTrip = restoreImportedData.tripData || restoreImportedData;
    let impPlaces = restoreImportedData.placesData || {south:[], central:[], north:[]};
    let impExp = restoreImportedData.expenseData || null;
    let impChk = restoreImportedData.checklistItems || null;

    if (restoreMeta && impTrip.startDate && impTrip.endDate) {
        tripData.startDate = impTrip.startDate;
        tripData.endDate = impTrip.endDate;
        if (headerFp) headerFp.setDate([tripData.startDate, tripData.endDate]);
        if (settingsFp) settingsFp.setDate([tripData.startDate, tripData.endDate]);
        updateHeaderDateDisplay();
    }

    generateDaysFromDates(); 

    let selectedDaysIndex = Array.from(dayChks).map(chk => parseInt(chk.value));
    selectedDaysIndex.forEach(idx => {
        if (impTrip.days[idx] && tripData.days[idx]) {
            tripData.days[idx].events = JSON.parse(JSON.stringify(impTrip.days[idx].events));
            tripData.days[idx].companions = impTrip.days[idx].companions;
        }
    });

    let selectedPlaceKeys = Array.from(placeChks).map(chk => chk.value);
    selectedPlaceKeys.forEach(key => {
        let [reg, grp] = key.split('|');
        if(impPlaces[reg]) {
            let matched = impPlaces[reg].filter(p => p.group === grp);
            matched.forEach(impP => {
                let existing = placesData[reg].find(p => p.id === impP.id);
                if (existing) {
                    existing.recommended = impP.recommended;
                    existing.desc = impP.desc;
                    existing.lat = impP.lat;
                    existing.lng = impP.lng;
                } else {
                    placesData[reg].push(JSON.parse(JSON.stringify(impP)));
                }
            });
        }
    });

    if (restoreExp && impExp) {
        if (impExp.participants) participants = impExp.participants;
        if (impExp.expenses) expenses = impExp.expenses;
        if (impExp.settlementMode) settlementMode = impExp.settlementMode;
        if (Array.isArray(impExp.couples)) couples = impExp.couples;
        if (impExp.tripTitle !== undefined) {
            const titleInput = document.getElementById('tripTitleInput');
            if(titleInput) {
                titleInput.value = impExp.tripTitle;
                updateTripTitle();
            }
        }
        autoSaveExpenseAppData();
        initExpenseApp(); 
    }

    if (restoreChk && Array.isArray(impChk)) {
        checklistItems = JSON.parse(JSON.stringify(impChk));
        saveChecklistToLocalStorage();
        renderPlanner();
    }

    saveDataToLocalStorage();
    renderPlaces(); 
    renderPlanner();
    
    alert('선택한 항목의 복구가 완료되었습니다!');
    closeRestoreModal();
}

// 앱 초기화 진입점
window.onload = function() {
    const fpOptions = {
        mode: "range", locale: "ko", dateFormat: "Y-m-d",
        defaultDate: [tripData.startDate, tripData.endDate],
        showMonths: window.innerWidth > 640 ? 2 : 1, 
        disableMobile: true
    };

    headerFp = flatpickr("#header-date-trigger", {
        ...fpOptions,
        onClose: function(selectedDates) {
            if (selectedDates.length === 2) {
                const format = flatpickr.formatDate;
                tripData.startDate = format(selectedDates[0], "Y-m-d");
                tripData.endDate = format(selectedDates[1], "Y-m-d");
                if (settingsFp) settingsFp.setDate(selectedDates); 
                generateDaysFromDates(); updateHeaderDateDisplay(); renderPlanner(); saveDataToLocalStorage();
            } else {
                headerFp.setDate([tripData.startDate, tripData.endDate]);
            }
        }
    });

    settingsFp = flatpickr("#settingsDateRange", fpOptions);

    generateDaysFromDates();
    updateHeaderDateDisplay();
    renderPlaces();
    renderPlanner();
    initExpenseApp();
};
