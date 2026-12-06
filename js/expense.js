
function saveExpenseAppData() {
    const tripTitle = document.getElementById('tripTitleInput') ? document.getElementById('tripTitleInput').value : '';
    const expensePayload = {
        tripTitle: tripTitle,
        participants: participants,
        settlementMode: settlementMode,
        couples: couples,
        expenses: expenses
    };
    localStorage.setItem('okinawa_expenseAppData', JSON.stringify(expensePayload));
    alert('경비 데이터가 로컬스토리지에 안전하게 저장되었습니다!');
}

function autoSaveExpenseAppData() {
    const tripTitle = document.getElementById('tripTitleInput') ? document.getElementById('tripTitleInput').value : '';
    const expensePayload = {
        tripTitle: tripTitle,
        participants: participants,
        settlementMode: settlementMode,
        couples: couples,
        expenses: expenses
    };
    localStorage.setItem('okinawa_expenseAppData', JSON.stringify(expensePayload));
}

function initExpenseApp() {
    cleanInvalidCouples();
    updateSettlementModeUI();
    renderParticipants();
    renderCoupleSetup();
    renderExpenseParticipantsCheckboxes();
    renderExpenses();
    updatePayerDropdown();
    calculateSettlement();
}

function cleanInvalidCouples() {
    const used = new Set();
    couples = couples.filter(c => {
        if (!participants.includes(c.member1) || !participants.includes(c.member2)) return false;
        if (c.member1 === c.member2) return false;
        if (used.has(c.member1) || used.has(c.member2)) return false;
        used.add(c.member1);
        used.add(c.member2);
        if (c.rep !== c.member1 && c.rep !== c.member2) c.rep = c.member1;
        return true;
    });
}

function setSettlementMode(mode) {
    settlementMode = mode;
    updateSettlementModeUI();
    renderCoupleSetup();
    renderExpenseParticipantsCheckboxes();
    renderExpenses();
    calculateSettlement();
    autoSaveExpenseAppData();
}

function updateSettlementModeUI() {
    const indBtn = document.getElementById('modeIndividualBtn');
    const cplBtn = document.getElementById('modeCoupleBtn');
    const setupSec = document.getElementById('coupleSetupSection');
    if (!indBtn || !cplBtn || !setupSec) return;

    if (settlementMode === 'couple') {
        indBtn.className = 'px-3 py-1.5 rounded-lg text-sm font-bold transition text-slate-500 hover:text-slate-700';
        cplBtn.className = 'px-3 py-1.5 rounded-lg text-sm font-bold transition bg-white text-emerald-700 shadow-sm border border-slate-200';
        setupSec.classList.remove('hidden');
    } else {
        indBtn.className = 'px-3 py-1.5 rounded-lg text-sm font-bold transition bg-white text-emerald-700 shadow-sm border border-slate-200';
        cplBtn.className = 'px-3 py-1.5 rounded-lg text-sm font-bold transition text-slate-500 hover:text-slate-700';
        setupSec.classList.add('hidden');
    }
}

function getAssignedCoupleMembers() {
    const set = new Set();
    couples.forEach(c => {
        set.add(c.member1);
        set.add(c.member2);
    });
    return set;
}

function renderCoupleSetup() {
    const m1Select = document.getElementById('coupleMember1');
    const m2Select = document.getElementById('coupleMember2');
    const creatorBox = document.getElementById('couplePairCreator');
    const listContainer = document.getElementById('coupleListContainer');
    if (!m1Select || !m2Select || !listContainer) return;

    cleanInvalidCouples();
    const assigned = getAssignedCoupleMembers();
    const unassigned = participants.filter(p => !assigned.has(p));

    if (unassigned.length >= 2) {
        creatorBox.classList.remove('hidden');
        m1Select.innerHTML = unassigned.map((p, idx) => `<option value="${p}" ${idx === 0 ? 'selected' : ''}>${p}</option>`).join('');
        m2Select.innerHTML = unassigned.map((p, idx) => `<option value="${p}" ${idx === 1 ? 'selected' : ''}>${p}</option>`).join('');
    } else {
        creatorBox.classList.add('hidden');
    }

    let html = '';
    if (couples.length === 0) {
        html += `<p class="text-sm text-slate-400 text-center py-1 font-medium">아직 묶인 부부가 없습니다. 위에서 두 명을 선택해 부부로 묶어주세요.</p>`;
    } else {
        html += couples.map((c, idx) => {
            const isM1Rep = c.rep === c.member1;
            const isM2Rep = c.rep === c.member2;
            return `
                <div class="bg-white border border-slate-200 rounded-lg px-2.5 py-2 flex items-center justify-between gap-2 shadow-sm">
                    <div class="flex items-center gap-1.5 flex-wrap flex-1 min-w-0">
                        <span class="text-xs font-bold text-emerald-600 mr-0.5">부부${idx + 1}</span>
                        <button type="button" onclick="setCoupleRep(${c.id}, '${c.member1}')"
                            class="px-2 py-0.5 rounded-md text-sm font-bold border transition flex items-center gap-1 ${isM1Rep ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-700'}"
                            title="클릭하여 대표자로 지정">
                            ${isM1Rep ? '<span>👑</span>' : ''}${c.member1}
                        </button>
                        <span class="text-slate-400 text-sm font-bold">&amp;</span>
                        <button type="button" onclick="setCoupleRep(${c.id}, '${c.member2}')"
                            class="px-2 py-0.5 rounded-md text-sm font-bold border transition flex items-center gap-1 ${isM2Rep ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-500 hover:text-slate-700'}"
                            title="클릭하여 대표자로 지정">
                            ${isM2Rep ? '<span>👑</span>' : ''}${c.member2}
                        </button>
                    </div>
                    <button type="button" onclick="removeCouplePair(${c.id})" class="text-slate-400 hover:text-rose-500 text-sm px-1.5 py-0.5 shrink-0 font-bold" title="부부 묶기 해제">
                        해제
                    </button>
                </div>
            `;
        }).join('');
    }

    if (unassigned.length > 0) {
        html += `<div class="text-sm text-slate-500 pt-1 px-1 font-medium">미지정(개인 단위 정산): <span class="text-slate-700 font-bold">${unassigned.join(', ')}</span></div>`;
    }

    listContainer.innerHTML = html;
}

function addCouplePair() {
    const m1 = document.getElementById('coupleMember1').value;
    const m2 = document.getElementById('coupleMember2').value;
    if (!m1 || !m2 || m1 === m2) {
        alert('서로 다른 두 명의 참여자를 선택해주세요.');
        return;
    }
    couples.push({ id: Date.now(), member1: m1, member2: m2, rep: m1 });
    renderCoupleSetup();
    renderExpenseParticipantsCheckboxes();
    renderExpenses();
    calculateSettlement();
    autoSaveExpenseAppData();
}

function setCoupleRep(coupleId, memberName) {
    const target = couples.find(c => c.id === coupleId);
    if (target && (target.member1 === memberName || target.member2 === memberName)) {
        target.rep = memberName;
        renderCoupleSetup();
        renderExpenses();
        calculateSettlement();
        autoSaveExpenseAppData();
    }
}

function removeCouplePair(coupleId) {
    couples = couples.filter(c => c.id !== coupleId);
    renderCoupleSetup();
    renderExpenseParticipantsCheckboxes();
    renderExpenses();
    calculateSettlement();
    autoSaveExpenseAppData();
}

function getSettlementEntities() {
    if (settlementMode !== 'couple') {
        return participants.map(p => ({
            id: p, label: p, subLabel: '', fullTitle: p, rep: p, members: [p], isCouple: false
        }));
    }

    cleanInvalidCouples();
    const entities = [];
    const assigned = new Set();

    couples.forEach(c => {
        assigned.add(c.member1);
        assigned.add(c.member2);
        const rep = c.rep || c.member1;
        entities.push({
            id: 'couple_' + c.id, label: rep, subLabel: `${c.member1} · ${c.member2} 부부 대표`, fullTitle: `${rep} (${c.member1}·${c.member2} 부부)`, rep: rep, members: [c.member1, c.member2], isCouple: true
        });
    });

    participants.forEach(p => {
        if (!assigned.has(p)) {
            entities.push({
                id: 'solo_' + p, label: p, subLabel: '개인 정산', fullTitle: p, rep: p, members: [p], isCouple: false
            });
        }
    });

    return entities;
}

function findEntityByPerson(personName, entities) {
    return entities.find(ent => ent.members.includes(personName));
}

function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
}

function toggleExpenseList() {
    document.getElementById('expenseListContainer').classList.toggle('hidden');
}

function toggleSummaryExpenseList() {
    document.getElementById('summaryExpenseListContainer').classList.toggle('hidden');
}

function updateTripTitle() {
    const tripName = document.getElementById('tripTitleInput').value.trim();
    const headerTitle = document.getElementById('expenseHeaderTitle');
    const summaryMainTitle = document.getElementById('summaryMainTitle');

    if (tripName) {
        headerTitle.innerHTML = `<i class="fa-solid fa-won-sign mr-2"></i>${tripName} 정산 & 송금 계산기`;
        summaryMainTitle.innerText = `${tripName} 정산 및 송금 요약`;
    } else {
        headerTitle.innerHTML = `<i class="fa-solid fa-won-sign mr-2"></i>여행 정산 & 송금 계산기`;
        summaryMainTitle.innerText = `여행 정산 및 송금 요약`;
    }
    autoSaveExpenseAppData();
}

function renderParticipants() {
    const container = document.getElementById('participantTags');
    const countBadge = document.getElementById('participantCount');
    if(!container) return;
    countBadge.innerText = `${participants.length}명`;
    
    container.innerHTML = participants.map(p => `
        <span class="inline-flex items-center gap-1.5 bg-slate-100 border border-slate-200 text-slate-700 px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm">
            ${p}
            ${participants.length > 1 ? `<button onclick="removeParticipant('${p}')" class="text-slate-400 hover:text-rose-500 font-extrabold">&times;</button>` : ''}
        </span>
    `).join('');
    
    updatePayerDropdown();
    renderCoupleSetup();
    renderExpenseParticipantsCheckboxes();
}

function addParticipant() {
    const input = document.getElementById('newParticipantName');
    const name = input.value.trim();
    if (!name) return;
    if (participants.includes(name)) { alert('이미 존재하는 참여자입니다.'); return; }
    participants.push(name);
    input.value = '';
    renderParticipants();
    autoSaveExpenseAppData();
}

function removeParticipant(name) {
    participants = participants.filter(p => p !== name);
    couples = couples.filter(c => c.member1 !== name && c.member2 !== name);
    expenses.forEach(exp => {
        exp.targets = exp.targets.filter(t => t !== name);
    });
    renderParticipants();
    renderExpenses();
    calculateSettlement();
    autoSaveExpenseAppData();
}

function updatePayerDropdown() {
    const select = document.getElementById('expensePayer');
    if(!select) return;
    const prevVal = select.value;
    select.innerHTML = participants.map(p => `<option value="${p}" ${p === prevVal ? 'selected' : ''}>${p}</option>`).join('');
}

function renderExpenseParticipantsCheckboxes() {
    const container = document.getElementById('expenseParticipants');
    if(!container) return;

    if (settlementMode === 'couple' && couples.length > 0) {
        const assigned = getAssignedCoupleMembers();
        let html = '';

        couples.forEach(c => {
            html += `
                <div class="inline-flex items-center gap-1.5 bg-emerald-50 px-2 py-1.5 rounded-lg border border-emerald-200 shadow-sm">
                    <span class="text-xs text-emerald-700 font-extrabold mr-0.5">부부</span>
                    <label class="inline-flex items-center gap-1.5 text-sm text-slate-700 cursor-pointer bg-white px-2.5 py-1 rounded border border-slate-200 font-bold shadow-sm">
                        <input type="checkbox" value="${c.member1}" checked class="accent-emerald-600 expense-target-checkbox w-4 h-4 mt-0.5">
                        ${c.member1}
                    </label>
                    <label class="inline-flex items-center gap-1.5 text-sm text-slate-700 cursor-pointer bg-white px-2.5 py-1 rounded border border-slate-200 font-bold shadow-sm">
                        <input type="checkbox" value="${c.member2}" checked class="accent-emerald-600 expense-target-checkbox w-4 h-4 mt-0.5">
                        ${c.member2}
                    </label>
                </div>
            `;
        });

        participants.forEach(p => {
            if (!assigned.has(p)) {
                html += `
                    <label class="inline-flex items-center gap-1.5 text-sm text-slate-700 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm font-bold">
                        <input type="checkbox" value="${p}" checked class="accent-emerald-600 expense-target-checkbox w-4 h-4 mt-0.5">
                        ${p}
                    </label>
                `;
            }
        });

        container.innerHTML = html;
    } else {
        container.innerHTML = participants.map(p => `
            <label class="inline-flex items-center gap-1.5 text-sm text-slate-700 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-slate-200 shadow-sm font-bold">
                <input type="checkbox" value="${p}" checked class="accent-emerald-600 expense-target-checkbox w-4 h-4 mt-0.5">
                ${p}
            </label>
        `).join('');
    }
}

function addExpense() {
    const titleInput = document.getElementById('expenseTitle');
    const amountInput = document.getElementById('expenseAmount');
    const payerSelect = document.getElementById('expensePayer');
    const checkboxes = document.querySelectorAll('.expense-target-checkbox:checked');

    const title = titleInput.value.trim() || '일반 지출';
    const amount = parseFloat(amountInput.value);
    const payer = payerSelect.value;
    const targets = Array.from(checkboxes).map(cb => cb.value);

    if (isNaN(amount) || amount <= 0) { alert('올바른 금액을 입력해주세요.'); return; }
    if (targets.length === 0) { alert('참여 인원을 최소 1명 이상 선택해주세요.'); return; }

    expenses.push({ id: Date.now(), title, amount, payer, targets });
    
    titleInput.value = '';
    amountInput.value = '';
    renderExpenses();
    calculateSettlement();
    autoSaveExpenseAppData();
}

function deleteExpense(id) {
    expenses = expenses.filter(e => e.id !== id);
    renderExpenses();
    calculateSettlement();
    autoSaveExpenseAppData();
}

function renderExpenses() {
    const container = document.getElementById('expenseListContainer');
    const summary = document.getElementById('totalExpenseSummary');
    const summaryContainer = document.getElementById('summaryExpenseListContainer');
    const summaryTotal = document.getElementById('summaryTotalExpense');

    if(!container) return;

    let total = expenses.reduce((sum, e) => sum + e.amount, 0);
    summary.innerText = `총 지출: ${total.toLocaleString()}원`;
    if (summaryTotal) summaryTotal.innerText = `총 지출: ${total.toLocaleString()}원`;

    if (expenses.length === 0) {
        const emptyHtml = `<p class="text-sm text-slate-400 font-medium text-center py-4">등록된 지출 내역이 없습니다.</p>`;
        container.innerHTML = emptyHtml;
        if (summaryContainer) summaryContainer.innerHTML = emptyHtml;
        return;
    }

    const entities = getSettlementEntities();

    const listHtml = expenses.map(e => {
        const validTargets = e.targets.filter(t => participants.includes(t));
        let ratioHtml = '';

        if (settlementMode === 'couple' && validTargets.length > 0) {
            const countMap = {};
            validTargets.forEach(t => {
                const ent = findEntityByPerson(t, entities);
                if (ent) countMap[ent.id] = (countMap[ent.id] || 0) + 1;
            });
            const denom = validTargets.length;
            const parts = entities
                .filter(ent => countMap[ent.id] > 0)
                .map(ent => {
                    const num = countMap[ent.id];
                    const g = gcd(num, denom);
                    return `${ent.label}${ent.isCouple ? ' 부부' : ''} ${num / g}/${denom / g}`;
                });
            if (parts.length > 0) {
                ratioHtml = `<div class="text-xs text-emerald-600 font-bold mt-1">부담 비율: ${parts.join(' · ')}</div>`;
            }
        }

        return `
            <div class="bg-white border border-slate-200 rounded-xl p-3.5 flex justify-between items-center text-sm shadow-sm">
                <div class="space-y-1.5">
                    <div class="flex items-center gap-2">
                        <span class="font-bold text-slate-800 text-base">${e.title}</span>
                        <span class="text-emerald-700 font-extrabold text-base">${e.amount.toLocaleString()}원</span>
                    </div>
                    <div class="text-slate-500 font-medium">
                        결제자: <span class="text-slate-800 font-bold">${e.payer}</span> | 참여 인원 (${validTargets.length}명): <span class="font-bold">${validTargets.join(', ')}</span>
                    </div>
                    ${ratioHtml}
                </div>
                <button onclick="deleteExpense(${e.id})" class="text-slate-400 hover:text-rose-500 p-2 transition shrink-0 font-bold" title="삭제">
                    <i class="fa-solid fa-trash-can text-base"></i>
                </button>
            </div>
        `;
    }).join('');

    container.innerHTML = listHtml;
    if (summaryContainer) summaryContainer.innerHTML = listHtml;
}

function calculateSettlement() {
    renderExpenses(); 

    const entities = getSettlementEntities();
    let paidMap = {}; let shareMap = {}; let personShareMap = {};

    entities.forEach(ent => { paidMap[ent.id] = 0; shareMap[ent.id] = 0; });
    participants.forEach(p => { personShareMap[p] = 0; });

    let debtMatrix = {}; 
    entities.forEach(e1 => { debtMatrix[e1.id] = {}; entities.forEach(e2 => { debtMatrix[e1.id][e2.id] = 0; }); });

    expenses.forEach(e => {
        const validTargets = e.targets.filter(t => participants.includes(t));
        if (validTargets.length === 0) return;

        const payerEntity = findEntityByPerson(e.payer, entities);
        if (payerEntity) { paidMap[payerEntity.id] = (paidMap[payerEntity.id] || 0) + e.amount; }

        let sharePerPerson = e.amount / validTargets.length;
        
        validTargets.forEach(t => {
            personShareMap[t] = (personShareMap[t] || 0) + sharePerPerson;
            const targetEntity = findEntityByPerson(t, entities);
            if (targetEntity) {
                shareMap[targetEntity.id] = (shareMap[targetEntity.id] || 0) + sharePerPerson;
                if (payerEntity && targetEntity.id !== payerEntity.id) {
                    debtMatrix[targetEntity.id][payerEntity.id] = (debtMatrix[targetEntity.id][payerEntity.id] || 0) + sharePerPerson;
                }
            }
        });
    });

    entities.forEach(e1 => {
        entities.forEach(e2 => {
            if (e1.id !== e2.id && debtMatrix[e1.id][e2.id] > 0 && debtMatrix[e2.id][e1.id] > 0) {
                let minVal = Math.min(debtMatrix[e1.id][e2.id], debtMatrix[e2.id][e1.id]);
                debtMatrix[e1.id][e2.id] -= minVal; debtMatrix[e2.id][e1.id] -= minVal;
            }
        });
    });

    let detailedTransfers = [];
    entities.forEach(fromEnt => {
        entities.forEach(toEnt => {
            let amt = debtMatrix[fromEnt.id][toEnt.id];
            if (amt > 0.1) { detailedTransfers.push({ from: fromEnt, to: toEnt, amount: Math.round(amt) }); }
        });
    });

    let outgoingMap = {}; let incomingMap = {};
    entities.forEach(ent => { outgoingMap[ent.id] = []; incomingMap[ent.id] = []; });

    detailedTransfers.forEach(t => {
        outgoingMap[t.from.id].push({ to: t.to, amount: t.amount });
        incomingMap[t.to.id].push({ from: t.from, amount: t.amount });
    });

    const summarySub = document.getElementById('summarySubTitle');
    const summaryBadge = document.getElementById('summaryModeBadge');
    const summaryHeading = document.getElementById('summaryCardsHeading');
    if (settlementMode === 'couple') {
        if (summarySub) summarySub.innerText = '지출 내역 및 부부(대표자)별 정산 결과';
        if (summaryBadge) summaryBadge.innerText = '💑 부부별 정산';
        if (summaryHeading) summaryHeading.innerText = '부부(대표자)별 정산 카드';
    } else {
        if (summarySub) summarySub.innerText = '지출 내역 및 개인별 정산 결과';
        if (summaryBadge) summaryBadge.innerText = '👤 개인별 정산';
        if (summaryHeading) summaryHeading.innerText = '개인별 정산 카드';
    }

    document.getElementById('settlementResultSection').classList.remove('hidden');
    
    const personalContainer = document.getElementById('personalSummaries');
    personalContainer.innerHTML = entities.map(ent => {
        let paid = paidMap[ent.id] || 0; let share = shareMap[ent.id] || 0; let net = paid - share;
        
        let outList = outgoingMap[ent.id] || []; let inList = incomingMap[ent.id] || [];
        let totalOut = outList.reduce((sum, o) => sum + o.amount, 0);

        let badgeHtml = '';
        if (net > 0.5) {
            badgeHtml = `<span class="bg-emerald-100 text-emerald-700 border border-emerald-200 text-sm px-3 py-1 rounded-full font-bold shadow-sm">+${Math.round(net).toLocaleString()}원 받을 예정</span>`;
        } else if (net < -0.5) {
            badgeHtml = `<span class="bg-rose-100 text-rose-600 border border-rose-200 text-sm px-3 py-1 rounded-full font-bold shadow-sm">${Math.round(-net).toLocaleString()}원 보낼 예정</span>`;
        } else {
            badgeHtml = `<span class="bg-slate-100 text-slate-600 border border-slate-200 text-sm px-3 py-1 rounded-full font-bold shadow-sm">정산 완료 (0원)</span>`;
        }

        const titleHtml = ent.isCouple
            ? `<div>
                 <div class="flex items-center gap-1.5">
                   <span class="text-amber-500 text-base">👑</span>
                   <span class="font-extrabold text-slate-800 text-lg">${ent.label}</span>
                 </div>
                 <div class="text-sm font-bold text-emerald-600 mt-0.5">${ent.subLabel}</div>
               </div>`
            : `<div>
                 <span class="font-extrabold text-slate-800 text-lg">${ent.label}</span>
                 ${ent.subLabel ? `<div class="text-sm font-bold text-slate-500 mt-0.5">${ent.subLabel}</div>` : ''}
               </div>`;

        const memberBreakdownHtml = ent.isCouple
            ? `<div class="text-xs font-bold text-slate-500 text-right mt-1">
                 (${ent.members.map(m => `${m} ${Math.round(personShareMap[m] || 0).toLocaleString()}원`).join(' + ')})
               </div>`
            : '';

        return `
            <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm space-y-3">
                <div class="flex justify-between items-start gap-2">
                    ${titleHtml}
                    <div class="shrink-0">${badgeHtml}</div>
                </div>
                <div class="text-sm space-y-2 text-slate-600 border-t border-slate-100 pt-3">
                    <div class="flex justify-between items-center">
                        <span class="font-bold text-slate-500">${ent.isCouple ? '부부 결제 금액:' : '내가 결제한 금액:'}</span>
                        <span class="font-extrabold text-slate-800 text-base">${paid.toLocaleString()}원</span>
                    </div>
                    <div class="flex justify-between items-center">
                        <span class="font-bold text-slate-500">${ent.isCouple ? '부부 부담할 몫 (사용 금액):' : '내가 부담할 몫 (사용 금액):'}</span>
                        <span class="font-extrabold text-slate-800 text-base">${Math.round(share).toLocaleString()}원</span>
                    </div>
                    ${memberBreakdownHtml}
                </div>

                ${outList.length > 0 ? `
                    <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2 text-sm shadow-inner mt-2">
                        <div class="text-rose-600 font-extrabold">총 송금할 금액: ${totalOut.toLocaleString()}원</div>
                        ${outList.map(o => `<div class="text-slate-600 pl-2 font-medium">👉 <span class="text-slate-800 font-extrabold">${o.to.fullTitle}</span> 님에게: <span class="font-extrabold text-slate-800">${o.amount.toLocaleString()}원</span></div>`).join('')}
                    </div>
                ` : `
                    <div class="bg-slate-50 p-3.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-400 text-center shadow-inner mt-2">
                        ${ent.isCouple ? '부부 대표가 송금할 금액: 0원 (보낼 금액 없음)' : '내가 송금할 금액: 0원 (보낼 금액 없음)'}
                    </div>
                `}

                ${inList.length > 0 ? `
                    <div class="bg-emerald-50 p-3.5 rounded-xl border border-emerald-100 space-y-2 text-sm shadow-inner mt-2">
                        <div class="text-emerald-700 font-extrabold">받을 상세 내역:</div>
                        ${inList.map(i => `<div class="text-emerald-800 pl-2 font-medium">👉 <span class="text-emerald-900 font-extrabold">${i.from.fullTitle}</span> 님으로부터: <span class="font-extrabold text-emerald-900">${i.amount.toLocaleString()}원</span></div>`).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    }).join('');

    autoSaveExpenseAppData();
}

function shareAsImage() {
    const targetElement = document.getElementById('captureArea');
    
    if (document.getElementById('settlementResultSection').classList.contains('hidden')) {
        alert('먼저 "정산하기" 버튼을 눌러 정산 결과를 생성해주세요!');
        return;
    }

    alert('정산 요약 내역을 이미지로 변환 중입니다. 잠시만 기다려주세요!');

    html2canvas(targetElement, {
        scale: 2,
        backgroundColor: '#f8fafc',
        useCORS: true
    }).then(canvas => {
        canvas.toBlob(blob => {
            const file = new File([blob], 'travel-settlement-summary.png', { type: 'image/png' });
            
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
                navigator.share({
                    title: '여행 정산 요약 내역',
                    text: '여행 정산 및 송금 요약 결과입니다.',
                    files: [file]
                }).catch(() => {});
            } else {
                const link = document.createElement('a');
                link.download = '여행정산요약내역.png';
                link.href = canvas.toDataURL('image/png');
                link.click();
                alert('이미지가 저장되었습니다! 카카오톡 채팅창에 이 이미지를 첨부하여 공유해 주세요.');
            }
        });
    });
}
