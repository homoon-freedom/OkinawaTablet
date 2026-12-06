function autoResizeChecklistTextarea(textarea) {
    if (!textarea) return;
    textarea.style.height = 'auto';
    textarea.style.height = textarea.scrollHeight + 'px';
}

// 체크 버튼 클릭 시 분기 (모바일은 모달, 태블릿은 가운데 영역 전환)
function handleChecklistNavClick() {
    if (window.innerWidth < 768) {
        openMobileChecklistModal();
    } else {
        centerViewMode = 'checklist';
        isChecklistPanelEditing = false;
        renderPlanner();
    }
}

function openMobileChecklistModal() {
    isMobileChecklistEditing = false;
    renderMobileChecklistModal();
    document.getElementById('checklistModal').classList.remove('hidden');
}

function closeChecklistModal() {
    saveChecklistToLocalStorage();
    document.getElementById('checklistModal').classList.add('hidden');
}

function toggleMobileChecklistEditMode() {
    isMobileChecklistEditing = !isMobileChecklistEditing;
    renderMobileChecklistModal();
}

function renderMobileChecklistModal() {
    const container = document.getElementById('checklist-items-container-mobile');
    const badge = document.getElementById('checklist-progress-badge-mobile');
    const editBtn = document.getElementById('mobileChecklistEditBtn');
    const mobileAddBtn = document.getElementById('mobileChecklistAddBtn');
    if (!container) return;

    const total = checklistItems.length;
    const checkedCount = checklistItems.filter(item => item.checked).length;
    if (badge) badge.innerText = `${checkedCount} / ${total}`;
    if (editBtn) editBtn.innerText = isMobileChecklistEditing ? '완료' : '수정';
    if (mobileAddBtn) mobileAddBtn.style.display = isMobileChecklistEditing ? 'inline-flex' : 'none';

    container.className = `p-4 overflow-y-auto custom-scrollbar flex-1 space-y-2.5 bg-slate-50 checklist-panel-wrap ${isMobileChecklistEditing ? 'editing' : ''}`;

    container.innerHTML = checklistItems.map((item, idx) => {
        let linkButtonHtml = '';
        if (item.link && item.link.trim() !== '') {
            linkButtonHtml = `<a href="${item.link}" target="_blank" class="checklist-view-only text-cyan-600 hover:text-cyan-800 p-1.5 rounded-lg hover:bg-cyan-50 transition shrink-0 flex items-center justify-center" title="관련 링크 열기"><i class="fa-solid fa-link"></i></a>`;
        }

        return `
            <div class="flex flex-col bg-white border border-slate-200 rounded-xl px-3 py-2 gap-1.5 shadow-sm">
                <div class="flex items-center gap-2">
                    <input type="checkbox" ${item.checked ? 'checked' : ''} onchange="toggleMobileChecklistItemCheck(${idx}, this.checked)"
                        class="w-5 h-5 accent-cyan-600 cursor-pointer shrink-0 rounded">
                    <textarea class="check-textarea flex-1 min-w-0 ${item.checked ? 'line-through text-slate-400' : 'text-slate-800'}" rows="1" placeholder="내용을 입력하세요"
                        oninput="updateMobileChecklistItemText(${idx}, this)">${item.text}</textarea>
                    
                    ${linkButtonHtml}

                    <div class="checklist-edit-only items-center gap-1 shrink-0">
                        <button type="button" onclick="moveMobileChecklistItem(${idx}, -1)" class="w-6 h-6 rounded border border-slate-200 bg-slate-50 hover:bg-slate-200 text-slate-600 text-xs flex items-center justify-center transition" title="위로">↑</button>
                        <button type="button" onclick="moveMobileChecklistItem(${idx}, 1)" class="w-6 h-6 rounded border border-slate-200 bg-slate-50 hover:bg-slate-200 text-slate-600 text-xs flex items-center justify-center transition" title="아래로">↓</button>
                        <button type="button" onclick="removeMobileChecklistItem(${idx})" class="w-6 h-6 rounded text-rose-500 hover:bg-rose-50 text-sm font-bold flex items-center justify-center transition" title="삭제">✕</button>
                    </div>
                </div>
                <div class="checklist-edit-only w-full pl-7">
                    <input type="text" class="check-link-input" placeholder="관련 블로그 또는 유튜브 링크 URL 입력 (https://...)" 
                        value="${item.link || ''}" oninput="updateMobileChecklistItemLink(${idx}, this.value)">
                </div>
            </div>
        `;
    }).join('');

    setTimeout(() => {
        container.querySelectorAll('.check-textarea').forEach(ta => autoResizeChecklistTextarea(ta));
    }, 10);
}

function toggleMobileChecklistItemCheck(idx, isChecked) {
    if (!checklistItems[idx]) return;
    checklistItems[idx].checked = isChecked;
    saveChecklistToLocalStorage();
    renderMobileChecklistModal();
}

function updateMobileChecklistItemText(idx, textareaEl) {
    if (!checklistItems[idx]) return;
    checklistItems[idx].text = textareaEl.value;
    autoResizeChecklistTextarea(textareaEl);
    saveChecklistToLocalStorage();
}

function updateMobileChecklistItemLink(idx, urlVal) {
    if (!checklistItems[idx]) return;
    checklistItems[idx].link = urlVal.trim();
    saveChecklistToLocalStorage();
}

function removeMobileChecklistItem(idx) {
    checklistItems.splice(idx, 1);
    saveChecklistToLocalStorage();
    renderMobileChecklistModal();
}

function moveMobileChecklistItem(idx, dir) {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= checklistItems.length) return;
    const temp = checklistItems[idx];
    checklistItems[idx] = checklistItems[targetIdx];
    checklistItems[targetIdx] = temp;
    saveChecklistToLocalStorage();
    renderMobileChecklistModal();
}

// 태블릿 센터 패널 체크리스트 전용 함수들
function toggleChecklistPanelEditMode() {
    isChecklistPanelEditing = !isChecklistPanelEditing;
    renderPlanner();
}

function togglePanelChecklistItemCheck(idx, isChecked) {
    if (!checklistItems[idx]) return;
    checklistItems[idx].checked = isChecked;
    saveChecklistToLocalStorage();
    renderPlanner();
}

function updatePanelChecklistItemText(idx, textareaEl) {
    if (!checklistItems[idx]) return;
    checklistItems[idx].text = textareaEl.value;
    autoResizeChecklistTextarea(textareaEl);
    saveChecklistToLocalStorage();
}

function updatePanelChecklistItemLink(idx, urlVal) {
    if (!checklistItems[idx]) return;
    checklistItems[idx].link = urlVal.trim();
    saveChecklistToLocalStorage();
}

function addChecklistItem() {
    checklistItems.push({
        id: 'chk-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        text: '',
        checked: false,
        link: ''
    });
    saveChecklistToLocalStorage();
    if (window.innerWidth < 768) {
        renderMobileChecklistModal();
    } else {
        renderPlanner();
    }
}

function removePanelChecklistItem(idx) {
    checklistItems.splice(idx, 1);
    saveChecklistToLocalStorage();
    renderPlanner();
}

function movePanelChecklistItem(idx, dir) {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= checklistItems.length) return;
    const temp = checklistItems[idx];
    checklistItems[idx] = checklistItems[targetIdx];
    checklistItems[targetIdx] = temp;
    saveChecklistToLocalStorage();
    renderPlanner();
}

function renderChecklistPanel() {
    const total = checklistItems.length;
    const checkedCount = checklistItems.filter(item => item.checked).length;
    const editModeClass = isChecklistPanelEditing ? 'editing' : '';
    const addBtnStyle = isChecklistPanelEditing ? 'display: inline-flex;' : 'display: none;';

    let itemsHtml = '';
    if (total === 0) {
        itemsHtml = `<div class="text-center py-12 text-slate-400 text-sm">등록된 체크리스트 항목이 없습니다. 우측 상단의 '수정' 버튼을 눌러 항목을 추가해보세요.</div>`;
    } else {
        itemsHtml = checklistItems.map((item, idx) => {
            let linkButtonHtml = '';
            if (item.link && item.link.trim() !== '') {
                linkButtonHtml = `<a href="${item.link}" target="_blank" class="checklist-view-only text-cyan-600 hover:text-cyan-800 p-1.5 rounded-lg hover:bg-cyan-50 transition shrink-0 flex items-center justify-center" title="관련 링크 열기"><i class="fa-solid fa-link"></i></a>`;
            }

            return `
                <div class="flex flex-col bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 gap-2 shadow-sm transition hover:border-cyan-200">
                    <div class="flex items-center gap-2.5">
                        <input type="checkbox" ${item.checked ? 'checked' : ''} onchange="togglePanelChecklistItemCheck(${idx}, this.checked)"
                            class="w-5 h-5 accent-cyan-600 cursor-pointer shrink-0 rounded">
                        <textarea class="check-textarea flex-1 min-w-0 ${item.checked ? 'line-through text-slate-400' : 'text-slate-800'}" rows="1" placeholder="내용을 입력하세요"
                            oninput="updatePanelChecklistItemText(${idx}, this)">${item.text}</textarea>
                        
                        ${linkButtonHtml}

                        <div class="checklist-edit-only items-center gap-1 shrink-0">
                            <button type="button" onclick="movePanelChecklistItem(${idx}, -1)" class="w-7 h-7 rounded border border-slate-200 bg-slate-50 hover:bg-slate-200 text-slate-600 text-xs flex items-center justify-center transition" title="위로">↑</button>
                            <button type="button" onclick="movePanelChecklistItem(${idx}, 1)" class="w-7 h-7 rounded border border-slate-200 bg-slate-50 hover:bg-slate-200 text-slate-600 text-xs flex items-center justify-center transition" title="아래로">↓</button>
                            <button type="button" onclick="removePanelChecklistItem(${idx})" class="w-7 h-7 rounded text-rose-500 hover:bg-rose-50 text-sm font-bold flex items-center justify-center transition" title="삭제">✕</button>
                        </div>
                    </div>
                    <div class="checklist-edit-only w-full pl-7">
                        <input type="text" class="check-link-input" placeholder="관련 블로그 또는 유튜브 링크 URL 입력 (https://...)" 
                            value="${item.link || ''}" oninput="updatePanelChecklistItemLink(${idx}, this.value)">
                    </div>
                </div>
            `;
        }).join('');
    }

    let editBtnText = isChecklistPanelEditing ? '완료' : '수정';
    let editBtnClass = isChecklistPanelEditing ? 'bg-emerald-500 hover:bg-emerald-600 text-white' : 'bg-white/20 hover:bg-white/30 text-white border border-white/30';

    return `
        <div class="checklist-panel-wrap ${editModeClass} bg-white flex flex-col h-full rounded-2xl overflow-hidden">
            <div class="bg-gradient-to-r from-cyan-600 to-blue-700 px-5 py-3.5 flex justify-between items-center text-white shrink-0 sticky top-0 z-20">
                <div class="flex items-center gap-2">
                    <i class="fa-solid fa-list-check text-lg"></i>
                    <h3 class="font-bold text-base">여행 준비 체크리스트</h3>
                    <span class="text-xs bg-white/20 text-white px-2 py-0.5 rounded-full font-bold">${checkedCount} / ${total}</span>
                </div>
                <div class="flex items-center gap-2">
                    <button type="button" onclick="addChecklistItem()" style="${addBtnStyle}" class="checklist-add-btn bg-white text-cyan-700 hover:bg-cyan-50 px-3 py-1 rounded-lg text-xs font-bold transition shadow-sm items-center gap-1">
                        <i class="fa-solid fa-plus"></i> 추가
                    </button>
                    <button type="button" onclick="toggleChecklistPanelEditMode()" class="${editBtnClass} px-3 py-1 rounded-lg text-xs font-bold transition">
                        ${editBtnText}
                    </button>
                </div>
            </div>
            <div class="p-4 space-y-2.5 overflow-y-auto custom-scrollbar flex-1 bg-slate-50">
                ${itemsHtml}
            </div>
        </div>
    `;
}
