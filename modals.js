// ==========================================
// modals.js - Popups, Forms & User Interaction
// (Benötigt Variablen/Helfer aus data.js und engine.js)
// ==========================================

// --- Basis Modal Logik ---
function closeModal(id) { 
    const m = document.getElementById(id);
    if (m) {
        m.classList.remove('active'); 
        // FIX V19.8: Scroll-Sperre aufheben
        document.body.classList.remove('modal-open');
    }
}

function customAlert(msg, callback) { 
    safeText('alert-message', msg); 
    const m = document.getElementById('modal-alert');
    if (m) m.classList.add('active'); 
    
    const b = document.getElementById('alert-ok-btn'); 
    if (b) {
        b.onclick = () => { 
            closeModal('modal-alert'); 
            if (callback) callback(); 
        }; 
    }
}

let pendingConfirmAction = null; 
function customConfirm(msg, action) { 
    safeText('confirm-message', msg); 
    pendingConfirmAction = action; 
    const m = document.getElementById('modal-confirm');
    if (m) m.classList.add('active'); 
}

function executeConfirm() { 
    closeModal('modal-confirm'); 
    if (pendingConfirmAction) { 
        pendingConfirmAction(); 
        pendingConfirmAction = null; 
    } 
}

// --- Target & Budget Modals ---
function openTargetModal() { 
    let active = getActiveCycle(); 
    if (!active) return; 
    safeSetVal('target-input-date', active.targetETA || ""); 
    safeSetVal('target-budget-type', active.budgetType || "standard"); 
    const m = document.getElementById('modal-target');
    if (m) m.classList.add('active'); 
}

function saveTargetETA() { 
    let active = getActiveCycle(); 
    if (!active) return; 
    
    let d = safeVal('target-input-date'); 
    let bType = safeVal('target-budget-type') || "standard";
    if (!d) return customAlert("Bitte wähle ein Datum aus."); 
    
    active.targetETA = d; 
    active.budgetType = bType;
    closeModal('modal-target'); 
    saveData(); 
}

function clearTargetETA() { 
    let active = getActiveCycle(); 
    if (active) {
        delete active.targetETA; 
    }
    closeModal('modal-target'); 
    saveData(); 
}

window.deleteArchivedCycle = function(id) {
    customConfirm("Möchtest du diesen historischen Zyklus wirklich unwiderruflich löschen?", () => {
        const app = getApp();
        if (app && Array.isArray(app.cycles)) {
            app.cycles = app.cycles.filter(c => c.id !== id);
            saveData();
            customAlert("Zyklus erfolgreich gelöscht!");
        }
    });
};

// --- Sandbox Modals & Interaction ---
function openSandbox() {
    if (isSandbox) return; 
    const app = getApp(); 
    if (!app || !app.cycles || app.cycles.length === 0) {
        return customAlert("Du musst erst einen echten Zyklus anlegen, bevor du simulieren kannst.");
    }
    
    isSandbox = true; 
    sandboxData = JSON.parse(JSON.stringify(appData)); 
    document.body.classList.add('sandbox-mode'); 
    safeDisplay('sandbox-banner', 'block');
    
    if(typeof runAllSimulations === 'function') runAllSimulations(); 
    if(typeof switchTab === 'function') switchTab('historie'); 
}

function resetSandbox() { 
    if (!isSandbox) return; 
    sandboxData = JSON.parse(JSON.stringify(appData)); 
    clearSandboxForm(); 
    if(typeof runAllSimulations === 'function') runAllSimulations(); 
    customAlert("Labor auf realen Stand zurückgesetzt."); 
}

function clearSandboxForm() { 
    safeSetVal('sim-a-date', ''); 
    safeSetVal('sim-a-t', '1'); 
    safeSetVal('sim-a-s', '0'); 
    safeSetVal('sim-a-a', '0'); 
    safeSetVal('sim-a-m', '0'); 
    safeProp('sim-a-small', 'checked', false);
    safeProp('sim-a-active', 'checked', false); // FIX V44
}

function closeSandbox() { 
    if (!isSandbox) return; 
    isSandbox = false; 
    sandboxData = null; 
    document.body.classList.remove('sandbox-mode'); 
    safeDisplay('sandbox-banner', 'none'); 
    clearSandboxForm(); 
    if(typeof populateBaseForm === 'function') populateBaseForm(); 
    if(typeof runAllSimulations === 'function') runAllSimulations(); 
    if(typeof switchTab === 'function') switchTab('dashboard'); 
}

// --- Historical Modal ---
let histRowCount = 0;

function openHistoricalModal() { 
    safeSetVal('hist-base-start',''); 
    safeSetVal('hist-base-end',''); 
    safeSetVal('hist-base-t',''); 
    safeProp('hist-base-small','checked', false);
    safeProp('hist-base-active', 'checked', false); // FIX V44
    safeSetVal('hist-base-s','0'); 
    safeSetVal('hist-base-a','0'); 
    safeSetVal('hist-base-m','0'); 
    
    safeHTML('hist-logs-container',''); 
    histRowCount = 0; 
    addHistLogRow(); 
    
    const m = document.getElementById('modal-historical'); 
    if(m) m.classList.add('active'); 
}

function calcHistBaseT() { 
    const s = parseLocal(safeVal('hist-base-start'));
    const e = parseLocal(safeVal('hist-base-end')); 
    
    if (s && e && !isNaN(s.getTime()) && !isNaN(e.getTime())) {
        safeSetVal('hist-base-t', Math.max(0, diffDays(s, e)+1)); 
    } else {
        safeSetVal('hist-base-t', ""); 
    }
}

function addHistLogRow() { 
    histRowCount++; 
    const rId = `hist-row-${histRowCount}`; 
    const h = `
        <div id="${rId}" style="background:#f9f9f9; padding:15px 10px 10px; border-radius:8px; position:relative; border:1px solid #e8daef; margin-bottom:8px;">
            <span style="position:absolute; top:5px; right:10px; color:var(--danger); font-weight:bold; cursor:pointer; font-size:1.2rem; line-height:1;" onclick="document.getElementById('${rId}').remove()">&times;</span>
            
            <div class="form-group-full" style="margin-bottom:10px;">
                <label>Datum (1 Tag)</label>
                <input type="date" class="hist-row-date" style="width:100%; margin-bottom: 10px;">
                <div style="display:flex; justify-content:space-around; background:#fff; padding:8px; border-radius:8px; border:1px solid #eee;">
                    <label class="checkbox-wrapper" style="margin:0;">
                        <input type="checkbox" class="hist-row-small">
                        <span style="font-size: 0.85rem;">Kleiner Tag</span>
                    </label>
                    <label class="checkbox-wrapper" style="margin:0;">
                        <input type="checkbox" class="hist-row-active">
                        <span style="font-size: 0.85rem;">Aktivtag 🏃‍♂️</span>
                    </label>
                </div>
            </div>
            
            <div class="form-grid" style="margin-top:10px; gap:8px;">
                <div><label>Stress</label><select class="hist-row-s"><option value="0">Kein</option><option value="1">Moderat</option><option value="2">Hoch</option></select></div>
                <div><label>Alkohol</label><select class="hist-row-a"><option value="0">Kein</option><option value="1">Moderat</option><option value="2">Hoch</option></select></div>
                <div><label>Masturbation</label><select class="hist-row-m"><option value="0">Kein</option><option value="3">Einmal</option><option value="1">Moderat</option><option value="2">Hoch</option></select></div>
            </div>
        </div>`; 
    const c = document.getElementById('hist-logs-container'); 
    if (c) c.insertAdjacentHTML('beforeend', h); 
}

function saveHistorical() {
    const s = safeVal('hist-base-start');
    const e = safeVal('hist-base-end');
    const t = parseInt(safeVal('hist-base-t'));
    const sL = parseInt(safeVal('hist-base-s')) || 0;
    const aL = parseInt(safeVal('hist-base-a')) || 0;
    const mL = parseInt(safeVal('hist-base-m')) || 0;
    const baseSmall = document.getElementById('hist-base-small')?.checked || false;
    const baseActive = document.getElementById('hist-base-active')?.checked || false; // FIX V44
    
    if (!s || !e || isNaN(t)) return customAlert("Basisphase unvollständig."); 
    if (t < 1 || s > e) return customAlert("Ungültige Basisphase."); 
    if (t > 21) return customAlert("Basisphase > 21 Tage blockiert."); 
    if (s >= toIsoString(new Date())) return customAlert("Historische Zyklen müssen in der Vergangenheit liegen.");
    
    const app = getApp(); 
    if (!app || !Array.isArray(app.cycles)) return;
    
    if (app.cycles.some(c => c.base && c.base.start && c.base.end && s <= c.base.end && e >= c.base.start)) {
        return customAlert("Zeitraum überschneidet sich mit existierendem Zyklus.");
    }
    
    let logsToSave = {};
    let rowsValid = true;
    let overlapError = false;
    
    document.querySelectorAll('#hist-logs-container > div').forEach(row => {
        let dateEl = row.querySelector('.hist-row-date'); 
        if (!dateEl) return; 
        
        let dStr = dateEl.value;
        if (dStr) { 
            if (dStr >= toIsoString(new Date())) rowsValid = false; 
            if (dStr >= s && dStr <= e) overlapError = true; 
            
            logsToSave[dStr] = { 
                type: 'ausrutscher', 
                t: 1, 
                isSmall: row.querySelector('.hist-row-small')?.checked || false,
                isActive: row.querySelector('.hist-row-active')?.checked || false, // FIX V44
                s: parseInt(row.querySelector('.hist-row-s').value) || 0, 
                a: parseInt(row.querySelector('.hist-row-a').value) || 0, 
                m: parseInt(row.querySelector('.hist-row-m').value) || 0, 
                mood: 0, 
                note: "Historischer Nachtrag" 
            }; 
        }
    });
    
    if (!rowsValid) return customAlert("Rauchen-Datum darf nicht in der Zukunft liegen."); 
    if (overlapError) return customAlert("Rauchen darf sich nicht mit Basisphase überschneiden.");
    
    app.cycles.push({ 
        id: Date.now(), 
        status: 'archived', 
        base: { start: s, end: e, tDays: t, isSmall: baseSmall, isActive: baseActive, sLevel: sL, aLevel: aL, mLevel: mL, isOpen: false }, 
        logs: logsToSave 
    });
    
    closeModal('modal-historical'); 
    saveData(); 
    customAlert("Historischer Zyklus ins Archiv integriert!"); 
    if(typeof switchTab === 'function') switchTab('archiv');
}

// --- Today Modals (Pause & Ausrutscher) ---
function openPauseModal() { 
    safeSetVal('modal-p-date', toIsoString(new Date())); 
    safeSetVal('modal-p-s', 0); 
    safeSetVal('modal-p-a', 0); 
    safeSetVal('modal-p-m', 0); 
    safeSetVal('modal-p-mood', 0); 
    safeSetVal('modal-p-note', ""); 
    const m = document.getElementById('modal-pause'); 
    if (m) m.classList.add('active'); 
}

function submitPause() {
    const dStr = safeVal('modal-p-date');
    const s = parseInt(safeVal('modal-p-s')) || 0;
    const a = parseInt(safeVal('modal-p-a')) || 0;
    const m = parseInt(safeVal('modal-p-m')) || 0;
    const mood = parseInt(safeVal('modal-p-mood')) || 0;
    const note = (safeVal('modal-p-note') || "").trim();
    const todayStr = toIsoString(new Date());
    
    if (!isSandbox && dStr > todayStr) return customAlert("Keine Logs in Zukunft möglich!");
    
    const active = getActiveCycle(); 
    if (!active) return customAlert("Kein aktiver Zyklus gefunden!");
    
    if (active.base && active.base.isOpen && dStr > active.base.end) {
        active.base.isOpen = false;
    }
    
    if (!active.logs) active.logs = {}; 
    active.logs[dStr] = { type: 'pause', s: s, a: a, m: m, mood: mood, note: note }; 
    
    closeModal('modal-pause'); 
    saveData();
}

function editToday() { 
    try {
        openDiaryEdit(toIsoString(new Date())); 
    } catch (e) {
        console.error("editToday Error:", e);
    }
}

function openAusrutscherModal(isPast = false) { 
    safeSetVal('modal-a-t', 1); 
    safeProp('modal-a-small', 'checked', false);
    safeProp('modal-a-active', 'checked', false); // FIX V44
    safeSetVal('modal-a-s', 0); 
    safeSetVal('modal-a-a', 0); 
    safeSetVal('modal-a-m', 0); 
    safeSetVal('modal-a-mood', 0); 
    safeSetVal('modal-a-note', ""); 
    safeSetVal('modal-a-date', isPast ? "" : toIsoString(new Date())); 
    const modal = document.getElementById('modal-ausrutscher'); 
    if (modal) modal.classList.add('active'); 
}

function submitAusrutscher() {
    const dStr = safeVal('modal-a-date');
    const t = parseInt(safeVal('modal-a-t')) || 1;
    const isSmall = document.getElementById('modal-a-small')?.checked || false;
    const isActive = document.getElementById('modal-a-active')?.checked || false; // FIX V44
    const s = parseInt(safeVal('modal-a-s')) || 0;
    const a = parseInt(safeVal('modal-a-a')) || 0;
    const m = parseInt(safeVal('modal-a-m')) || 0;
    const mood = parseInt(safeVal('modal-a-mood')) || 0;
    const note = (safeVal('modal-a-note') || "").trim();
    const todayStr = toIsoString(new Date());
    
    if (!dStr) return customAlert("Datum fehlt!"); 
    if (t > 21) return customAlert("Konsumphase > 3 Wochen blockiert."); 
    if (!isSandbox && dStr > todayStr) return customAlert("Keine Logs in der Zukunft möglich!");
    
    let active = getActiveCycle(); 
    if (!active) return customAlert("Kein aktiver Zyklus gefunden!");
    
    if (activeSimResult && activeSimResult.dashState && activeSimResult.dashState.debt <= 0) {
        if (dStr > toIsoString(activeSimResult.finalEnd)) {
            active.status = 'archived';
            const newEndStr = toIsoString(addDays(parseLocal(dStr), t-1));
            const newCycle = { 
                id: Date.now(), 
                status: 'active', 
                base: { start: dStr, end: newEndStr, tDays: t, isSmall: isSmall, isActive: isActive, sLevel: s, aLevel: a, mLevel: m, isOpen: true }, 
                logs: {} 
            };
            if (mood > 0 || note !== "") {
                newCycle.logs[dStr] = { type: 'ausrutscher', t: t, isSmall: isSmall, isActive: isActive, s: s, a: a, m: m, mood: mood, note: note };
            }
            const app = getApp(); 
            if (app && Array.isArray(app.cycles)) app.cycles.push(newCycle); 
            closeModal('modal-ausrutscher'); 
            saveData(); 
            return;
        }
    }
    
    if (active.base && active.base.start && dStr >= active.base.start && dStr <= active.base.end) { 
        if (!active.base.isOpen) return customAlert("Datum liegt in bereits geschlossener Basis-Phase."); 
    }
    
    if (active.base && active.base.isOpen) {
        const expectedNext = toIsoString(addDays(parseLocal(active.base.end), 1));
        if (dStr === expectedNext) { 
            active.base.end = toIsoString(addDays(parseLocal(dStr), t-1)); 
            active.base.tDays += t; 
            
            if (!isSmall) active.base.isSmall = false; 
            if (!isActive) active.base.isActive = false; // FIX V44
            
            active.base.sLevel = Math.max(active.base.sLevel || 0, s); 
            active.base.aLevel = Math.max(active.base.aLevel || 0, a); 
            active.base.mLevel = Math.max(active.base.mLevel || 0, m); 

            // FIX V19.3: Log explizit anlegen, damit es im Tagebuch erscheint!
            if (!active.logs) active.logs = {};
            active.logs[dStr] = { type: 'ausrutscher', t: t, isSmall: isSmall, isActive: isActive, s: s, a: a, m: m, mood: mood, note: note };
            
            closeModal('modal-ausrutscher'); 
            saveData(); 
            if(typeof updateUI === 'function') updateUI(); // FIX V19.3: UI sofort aktualisieren
            return; 
        } else if (dStr > expectedNext) {
            active.base.isOpen = false; 
        }
    }
    
    if (!active.logs) active.logs = {}; 
    active.logs[dStr] = { type: 'ausrutscher', t: t, isSmall: isSmall, isActive: isActive, s: s, a: a, m: m, mood: mood, note: note }; 
    
    closeModal('modal-ausrutscher'); 
    saveData();
    if(typeof updateUI === 'function') updateUI(); // FIX V19.3: UI sofort aktualisieren
}

// --- Simulator Modals ---
function submitFutureSim() {
    const dStr = safeVal('sim-a-date');
    const t = parseInt(safeVal('sim-a-t')) || 1;
    const isSmall = document.getElementById('sim-a-small')?.checked || false;
    const isActive = document.getElementById('sim-a-active')?.checked || false; // FIX V44
    const s = parseInt(safeVal('sim-a-s')) || 0;
    const a = parseInt(safeVal('sim-a-a')) || 0;
    const m = parseInt(safeVal('sim-a-m')) || 0;
    const todayStr = toIsoString(new Date());
    
    if (!dStr) return customAlert("Bitte ein Datum wählen."); 
    if (t > 21) return customAlert("Maximal 21 Tage am Stück."); 
    if (dStr <= todayStr) return customAlert("Für vergangene Einträge bitte den Heute-Tab nutzen.");
    
    let active = getActiveCycle(); 
    if (!active) return customAlert("Kein aktiver Zyklus gefunden!");
    
    if (activeSimResult && activeSimResult.dashState && activeSimResult.dashState.debt <= 0) {
        if (dStr > toIsoString(activeSimResult.finalEnd)) {
            active.status = 'archived';
            const newEndStr = toIsoString(addDays(parseLocal(dStr), t-1));
            const newCycle = { 
                id: Date.now(), 
                status: 'active', 
                base: { start: dStr, end: newEndStr, tDays: t, isSmall: isSmall, isActive: isActive, sLevel: s, aLevel: a, mLevel: m, isOpen: true }, 
                logs: {} 
            };
            newCycle.logs[dStr] = { type: 'ausrutscher', t: t, isSmall: isSmall, isActive: isActive, s: s, a: a, m: m, mood: 0, note: "🔮 Zukunft", isSimulated: true };
            getApp().cycles.push(newCycle); 
            saveData(); 
            customAlert("Zukunft berechnet! Ein neuer Zyklus wurde gestartet."); 
            return;
        }
    }
    
    if (!active.logs) active.logs = {}; 
    active.logs[dStr] = { type: 'ausrutscher', t: t, isSmall: isSmall, isActive: isActive, s: s, a: a, m: m, mood: 0, note: "🔮 Zukunft", isSimulated: true }; 
    saveData(); 
    customAlert("Zukunft berechnet! Siehe Kalender.");
}

function deleteSimulation(dStr) { 
    const active = getActiveCycle(); 
    if (active && active.logs && active.logs[dStr]) { 
        delete active.logs[dStr]; 
        saveData(); 
    } 
}

// --- Diary Edit Modals ---
function openDiaryEdit(dateStr) {
    try {
        const active = getActiveCycle(); 
        if(!active || !active.base) return;

        const isBase = (dateStr >= active.base.start && dateStr <= active.base.end);
        
        const pl = parseLocal(dateStr);
        if(pl) safeHTML('edit-day-title', `✏️ Tag bearbeiten: <span style="color:var(--accent)">${pl.toLocaleDateString('de-DE')}</span>`);
        
        safeSetVal('edit-day-date', dateStr); 
        safeSetVal('edit-is-base', isBase ? "1" : "0");
        
        const log = (active.logs || {})[dateStr] || {}; 
        
        if (isBase) {
            safeSetVal('edit-day-type', 'ausrutscher');
            safeSetVal('edit-day-t', active.base.tDays || 1); 
            safeProp('edit-day-small', 'checked', active.base.isSmall || false);
            safeProp('edit-day-active', 'checked', active.base.isActive || false); // FIX V44
            safeSetVal('edit-day-s', active.base.sLevel || 0); 
            safeSetVal('edit-day-a', active.base.aLevel || 0); 
            safeSetVal('edit-day-m', active.base.mLevel || 0);
        } else {
            safeSetVal('edit-day-type', log.type || 'pause');
            safeSetVal('edit-day-t', log.t || 1); 
            safeProp('edit-day-small', 'checked', log.isSmall || false);
            safeProp('edit-day-active', 'checked', log.isActive || false); // FIX V44
            safeSetVal('edit-day-s', log.s || 0); 
            safeSetVal('edit-day-a', log.a || 0); 
            safeSetVal('edit-day-m', log.m || 0);
        }
        
        safeSetVal('edit-day-mood', log.mood || 0); 
        safeSetVal('edit-day-note', log.note || "");
        
        safeProp('edit-day-type', 'disabled', isBase); 
        safeProp('edit-day-t', 'disabled', isBase); 
        safeProp('edit-day-small', 'disabled', isBase);
        safeProp('edit-day-active', 'disabled', isBase); // FIX V44
        safeProp('edit-day-s', 'disabled', isBase); 
        safeProp('edit-day-a', 'disabled', isBase);
        safeProp('edit-day-m', 'disabled', isBase);
        
        toggleEditFields(); 
        const m = document.getElementById('modal-edit-day'); 
        if(m) m.classList.add('active');
    } catch(e) {
        console.error("openDiaryEdit error:", e);
    }
}

function toggleEditFields() { 
    const type = safeVal('edit-day-type'); 
    const isBase = safeVal('edit-is-base') === "1"; 
    const currentT = parseInt(safeVal('edit-day-t')) || 1;
    
    // Gesamten Block (inkl. Checkboxen) anzeigen, wenn Ausrutscher
    safeDisplay('edit-t-wrapper', (type === 'ausrutscher' && !isBase) ? 'block' : 'none'); 
    
    // Dauer-Feld nur anzeigen, wenn der alte Log schon aus > 1 Tag bestand!
    safeDisplay('edit-duration-container', (currentT > 1) ? 'block' : 'none');
}

function submitEditDay() {
    const active = getActiveCycle(); 
    if(!active) return;

    const dStr = safeVal('edit-day-date'); 
    const isBase = safeVal('edit-is-base') === "1"; 
    const mood = parseInt(safeVal('edit-day-mood')) || 0; 
    const note = (safeVal('edit-day-note') || "").trim();
    const type = safeVal('edit-day-type'); 
    const t = parseInt(safeVal('edit-day-t')) || 1; 
    const isSmall = document.getElementById('edit-day-small')?.checked || false;
    const isActive = document.getElementById('edit-day-active')?.checked || false; // FIX V44

    if (type === 'ausrutscher' && !isBase && t > 21) {
        customAlert("Eine initiale Konsumphase von mehr als drei Wochen überlastet die Simulation.");
        return;
    }
    
    if (!active.logs) active.logs = {};

    if (isBase) { 
        const existing = active.logs[dStr] || { type: 'ausrutscher', t: 1, isSmall: active.base.isSmall, isActive: active.base.isActive, s: active.base.sLevel, a: active.base.aLevel, m: active.base.mLevel }; 
        active.logs[dStr] = { ...existing, mood, note };
    } else {
        const s = parseInt(safeVal('edit-day-s')) || 0; 
        const a = parseInt(safeVal('edit-day-a')) || 0;
        const m = parseInt(safeVal('edit-day-m')) || 0;
        
        if (type === 'ausrutscher') { 
            active.logs[dStr] = { type: 'ausrutscher', t, isSmall, isActive, s, a, m, mood, note }; 
        } else { 
            active.logs[dStr] = { type: 'pause', s, a, m, mood, note }; 
        }
    }
    
    if (dStr === toIsoString(new Date())) sessionStorage.removeItem('bonusShown_' + dStr);

    closeModal('modal-edit-day'); 
    saveData(); 
    if(document.getElementById('diary-container')?.style.display === 'block' && typeof renderDiaryList === 'function') {
        renderDiaryList();
    }
}

function deleteEditDay() {
    const active = getActiveCycle(); 
    if(!active) return;

    const dStr = safeVal('edit-day-date');
    closeModal('modal-edit-day'); 

    if (active.base && active.base.start === dStr && getApp().cycles.length > 1) {
        // FIX V18.10: Den aktuell zu löschenden Tag (dStr) aus der Prüfung ausschließen!
        let hasRealLogs = Object.keys(active.logs || {}).some(k => k !== dStr && (active.logs[k].type === 'pause' || active.logs[k].type === 'ausrutscher'));
        if (!hasRealLogs) {
            customConfirm("Möchtest du diesen neu gestarteten Zyklus komplett löschen und deinen alten Zyklus aus dem Archiv zurückholen?", () => { 
                const app = getApp();
                if(app && Array.isArray(app.cycles)) app.cycles.pop(); 
                const prev = app.cycles[app.cycles.length - 1];
                if(prev) prev.status = 'active'; 
                
                if (dStr === toIsoString(new Date())) sessionStorage.removeItem('bonusShown_' + dStr);
                
                saveData(); 
                if(typeof updateUI === 'function') updateUI(); // Komplettes UI Refresh!
            }); 
            return;
        } else { 
            customAlert("Dieser Zyklus hat bereits weitere Einträge. Du kannst das Startdatum nicht löschen. Ändere stattdessen die Start-Parameter im 'Aktuell'-Tab."); 
            return; 
        }
    }
    
    // FIX V19.3: Wenn man den letzten Tag einer noch offenen Basisphase löscht, muss diese wieder verkürzt werden!
    if (active.base && active.base.isOpen && dStr === active.base.end && dStr !== active.base.start) {
        customConfirm("Möchtest du diesen Tag aus der laufenden Basisphase entfernen?", () => {
            let t = 1;
            if (active.logs && active.logs[dStr] && active.logs[dStr].t) t = active.logs[dStr].t;
            
            // Basisphase mathematisch schrumpfen
            active.base.end = toIsoString(addDays(parseLocal(dStr), -1)); 
            active.base.tDays = Math.max(1, active.base.tDays - t);
            
            if (active.logs && active.logs[dStr]) delete active.logs[dStr];
            if (dStr === toIsoString(new Date())) sessionStorage.removeItem('bonusShown_' + dStr);
            
            saveData();
            if(typeof updateUI === 'function') updateUI(); // Komplettes UI Refresh!
        });
        return;
    }

    // Sicherheit: Verhindern, dass man Tage "mitten" in der Basisphase zerlöchert
    if (active.base && dStr > active.base.start && dStr < active.base.end) {
        return customAlert("Dieser Tag liegt mitten in der Basisphase. Du kannst nur das Startdatum (ganzer Zyklus) oder den zuletzt geloggten Tag löschen.");
    }
    
    if (active.logs && active.logs[dStr]) { 
        customConfirm("Eintrag unwiderruflich löschen?", () => { 
            delete active.logs[dStr]; 
            
            // FIX V19.4: Basisphase wieder öffnen, wenn das Löschen dieses Tags bedeutet, 
            // dass nach dem Ende der Basisphase keine weiteren Einträge mehr existieren.
            if (active.base && active.base.start && !active.base.isOpen && dStr > active.base.end) {
                let hasLogsAfterBase = Object.keys(active.logs).some(k => k > active.base.end);
                if (!hasLogsAfterBase) {
                    active.base.isOpen = true; // Riegel wieder auffahren!
                }
            }
            
            if (dStr === toIsoString(new Date())) sessionStorage.removeItem('bonusShown_' + dStr);
            
            saveData(); 
            if(typeof updateUI === 'function') updateUI(); // Komplettes UI Refresh!
        });
    } else { 
        customAlert("An diesem Tag gibt es keinen spezifischen Eintrag zum Löschen."); 
    }
}

function openArchiveDiary() {
    const app = getApp();
    if (!app || !app.cycles) return;

    document.body.classList.add('modal-open'); // FIX V19.8: Hintergrund sperren

    let allNotes = [];
    app.cycles.forEach(c => {
        if (c.logs) {
            Object.entries(c.logs).forEach(([date, log]) => {
                if (log.note && log.note.trim().length > 0) {
                    allNotes.push({ date, note: log.note, type: log.type, isSimulated: log.isSimulated });
                }
            });
        }
    });

    allNotes.sort((a, b) => b.date.localeCompare(a.date));

    let grouped = {};
    allNotes.forEach(note => {
        const dObj = parseLocal(note.date);
        if(!dObj) return;
        const mKey = note.date.substring(0, 7); 
        if(!grouped[mKey]) {
            grouped[mKey] = {
                title: dObj.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' }),
                items: []
            };
        }
        grouped[mKey].items.push(note);
    });

    const keys = Object.keys(grouped).sort().reverse();
    let html = "";

    if (keys.length === 0) {
        html = "<div style='text-align:center; padding:20px; color:#7f8c8d;'>Noch keine Tagebucheinträge vorhanden.</div>";
    } else {
        keys.forEach(mKey => {
            const group = grouped[mKey];
            
            // NEU: Wir verzichten auf <details>, da Sticky-Header in Listen für mobile Geräte besser scrollen
            html += `
            <div class="sticky-month-header" style="padding: 10px 15px; font-weight: 800; color: #2c3e50; font-size: 0.9rem; display: flex; justify-content: space-between; align-items: center; margin-top: 10px;">
                <span>📅 ${group.title}</span>
                <span style="font-size: 0.7rem; background: var(--header-bg); padding: 2px 8px; border-radius: 8px;">${group.items.length}</span>
            </div>
            <div style="display: flex; flex-direction: column; gap: 10px; padding: 10px 0;">`;
            
            group.items.forEach(item => {
                const dObj = parseLocal(item.date);
                const dStr = dObj ? dObj.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: 'long', year: 'numeric' }) : item.date;
                let bg = item.type === 'ausrutscher' ? '#fff5f5' : '#f0fdf4';
                let border = item.type === 'ausrutscher' ? 'var(--danger)' : 'var(--btn-calc)';
                let icon = item.type === 'ausrutscher' ? '🔴' : '🟢';
                if (item.isSimulated) { bg = '#f5eef8'; border = '#9b59b6'; icon = '🔮'; }

                html += `
                <div style="background: ${bg}; border-left: 4px solid ${border}; padding: 12px; border-radius: 8px; border: 1px solid rgba(0,0,0,0.05);">
                    <div style="font-size: 0.75rem; font-weight: 800; color: #7f8c8d; margin-bottom: 5px;">${icon} ${dStr}</div>
                    <div style="color: var(--text-main); font-size: 0.9rem; line-height: 1.5; white-space: pre-wrap;">${escapeHTML(item.note)}</div>
                </div>`;
            });
            html += `</div>`;
        });
    }

    safeHTML('archive-diary-list', html);
    const m = document.getElementById('modal-archive-diary');
    if (m) m.classList.add('active');
}

// --- SVG Chart Generator (Dynamischer Zeithorizont & Prognose) ---
function openDebtChart() {
    const res = activeSimResult;
    if (!res || res.failed || !res.history || !res.history.dailyDebt) {
        return customAlert("Diagramm-Daten noch nicht bereit. Speichere einmal neu (z.B. im Aktuell-Tab).");
    }

    let todayStr = toIsoString(new Date());
    let activeCycle = getActiveCycle();
    let isTodayLogged = activeCycle && activeCycle.logs && activeCycle.logs[todayStr] && activeCycle.logs[todayStr].type !== undefined;
    
    // NEU: Zeithorizont & Prognose-Toggle auslesen
    let selectEl = document.getElementById('chart-days-select');
    let daysToShow = selectEl ? parseInt(selectEl.value) : 28;
    
    let futureToggle = document.getElementById('chart-show-future');
    let showFuture = futureToggle ? futureToggle.checked : true;
    
    let chartData = [];

    // Der Stichtag für "Heute" (oder gestern, falls noch nicht geloggt)
    let maxDateStr = isTodayLogged ? todayStr : toIsoString(addDays(new Date(), -1));
    // Lokale Kopie: Zusätzliche Prognosetage verändern keine Engine-Daten.
    const chartDebt = { ...res.history.dailyDebt };
    let allDatesStr = Object.keys(chartDebt).sort();

    if (allDatesStr.length === 0) return customAlert("Noch keine Daten für diesen Zyklus vorhanden.");

    // Nächste Langpause: 16 Tage nach dem letzten Konsumtag.
    let longPauseDateStr = null;
    if (showFuture) {
        const smokeDates = globalSimResults.flatMap(r => [
            ...(r.history?.t || []),
            ...(r.history?.a || [])
        ]).map(toIsoString);

        // Offene Konsumphase: Ohne heutigen Pausenlog beginnt die Pause frühestens morgen.
        if (res.isOpen && !isTodayLogged && activeCycle.base.start <= todayStr) {
            smokeDates.push(todayStr);
        }

        smokeDates.sort();
        const lastSmokeStr = smokeDates.filter(d => d <= todayStr).pop();

        if (lastSmokeStr) {
            const target = toIsoString(addDays(parseLocal(lastSmokeStr), 16));
            if (target > maxDateStr) longPauseDateStr = target;
        }

        // Bereits simuliertes Rauchen kann die nächste Langpause verschieben.
        for (const d of smokeDates) {
            if (d <= todayStr) continue;
            if (longPauseDateStr && d > longPauseDateStr) break;
            longPauseDateStr = toIsoString(addDays(parseLocal(d), 16));
        }

        // Falls die Schuld vorher getilgt ist, die Zeitachse bis zur Langpause verlängern.
        let lastDateStr = allDatesStr[allDatesStr.length - 1];
        if (longPauseDateStr && chartDebt[lastDateStr] === 0) {
            while (lastDateStr < longPauseDateStr) {
                lastDateStr = toIsoString(addDays(parseLocal(lastDateStr), 1));
                chartDebt[lastDateStr] = 0;
                allDatesStr.push(lastDateStr);
            }
        }
    }

    // Historie + Zukunftsplanning kombinieren
    let pastDates = allDatesStr.filter(d => d <= maxDateStr).slice(-daysToShow);
    let futureDates = showFuture ? allDatesStr.filter(d => d > maxDateStr) : [];
    let combinedDates = [...pastDates, ...futureDates];

    combinedDates.forEach(dStr => {
        let dObj = parseLocal(dStr);
        let formattedDate = dObj ? dObj.toLocaleDateString('de-DE', {day: '2-digit', month: '2-digit'}) : dStr;
        let weekdayStr = dObj ? dObj.toLocaleDateString('de-DE', {weekday: 'short'}) : "";

        let prevDateObj = new Date(dObj);
        prevDateObj.setDate(prevDateObj.getDate() - 1);
        let prevDateStr = toIsoString(prevDateObj);

        let prevDebt = chartDebt[prevDateStr];
        if (prevDebt === undefined) {
            prevDebt = res.initialDebtTotal + (res.manualSurcharge || 0);
        }

        chartData.push({ rawDate: dStr, date: formattedDate, weekday: weekdayStr, debt: chartDebt[dStr], prevDebt: prevDebt });
    });

    if (chartData.length === 0) return;

    // --- Dynamische SVG Geometrie ---
    const svgW = Math.max(500, chartData.length * 40); // Skaliert mit, wird nie gequetscht
    const svgH = 220; // Kompakte Höhe
    const padX = 25;
    const padTop = 35;
    const padBot = 35; // NEU: Von 25 auf 35 erhöht, um Platz für die 2. Textzeile zu schaffen

    // Y-Achse skalieren
    let maxDebt = Math.max(...chartData.map(d => d.debt), 5); // Mindestens Skala bis 5
    
    let getX = (idx) => padX + (idx * ((svgW - 2 * padX) / Math.max(1, chartData.length - 1)));
    let getY = (val) => svgH - padBot - ((val / maxDebt) * (svgH - padTop - padBot));

    // Vektoren für die Linie und die Schattierung darunter
    let pathD = `M ${getX(0)},${getY(chartData[0].debt)} `;
    let areaD = `M ${getX(0)},${svgH - padBot} L ${getX(0)},${getY(chartData[0].debt)} `;

    chartData.forEach((pt, idx) => {
        if (idx > 0) pathD += `L ${getX(idx)},${getY(pt.debt)} `;
        areaD += `L ${getX(idx)},${getY(pt.debt)} `;
    });
    areaD += `L ${getX(chartData.length - 1)},${svgH - padBot} Z`;

    // Punkte & Texte
    let pointsHtml = '';
    let xLabelsHtml = '';
    
    chartData.forEach((pt, idx) => {
        let x = getX(idx);
        let y = getY(pt.debt);
        let fmtVal = Number.isInteger(pt.debt) ? pt.debt : pt.debt.toFixed(1).replace('.', ',');

        // Smarte Farbgebung: Vergleicht jetzt mit pt.prevDebt anstatt mit dem Vorgänger-Index!
        let circleColor = '#e74c3c'; // Standard: Rot
        if (pt.debt < pt.prevDebt) circleColor = '#27ae60'; // Grün (Schulden gesunken)
        else if (pt.debt === pt.prevDebt && pt.debt > 0) circleColor = '#f39c12'; // Orange (Stagnation)
        if (pt.debt === 0) circleColor = '#3498db'; // Blau (Nirwana)

        // Styling für die Zukunfts-Projektion
        let isFuturePt = pt.rawDate > maxDateStr;
        let isTodayPt = pt.rawDate === maxDateStr;
        
        let fillCol = isFuturePt ? '#fff' : circleColor;
        let strokeCol = isFuturePt ? circleColor : '#fff';
        let r = isTodayPt ? "6" : "5";
        let strokeW = isTodayPt ? "3" : "2";

        pointsHtml += `
            <circle cx="${x}" cy="${y}" r="${r}" fill="${fillCol}" stroke="${strokeCol}" stroke-width="${strokeW}" />
            <text x="${x}" y="${y - 12}" fill="${circleColor}" font-size="11" font-weight="900" font-family="sans-serif" text-anchor="middle" ${isFuturePt ? 'opacity="0.5"' : ''}>${fmtVal}</text>
        `;

        let labelWeight = isTodayPt ? "900" : "bold";
        let labelColor = isTodayPt ? "#2c3e50" : (isFuturePt ? "#bdc3c7" : "#7f8c8d");
        
        // NEU: Zwei Zeilen für Datum und Wochentag (y-Achse leicht versetzt)
        xLabelsHtml += `<text x="${x}" y="${svgH - 18}" fill="${labelColor}" font-size="10" font-weight="${labelWeight}" font-family="sans-serif" text-anchor="middle">${pt.date}</text>`;
        xLabelsHtml += `<text x="${x}" y="${svgH - 6}" fill="${labelColor}" font-size="8" font-weight="normal" font-family="sans-serif" text-anchor="middle" ${isFuturePt ? 'opacity="0.5"' : 'opacity="0.8"'}>${pt.weekday}</text>`;
    });

    // Hilfslinien im Hintergrund (0, 50%, 100%)
    let gridHtml = '';
    [0, 0.5, 1].forEach(frac => {
        let yGuide = getY(maxDebt * frac);
        gridHtml += `<line x1="${padX}" y1="${yGuide}" x2="${svgW - padX}" y2="${yGuide}" stroke="#ecf0f1" stroke-width="1.5" stroke-dasharray="4,4" />`;
    });
    
    // Vertikale Markierung für "Heute"
    let todayIdx = chartData.findIndex(pt => pt.rawDate === maxDateStr);
    if (todayIdx !== -1) {
        let tx = getX(todayIdx);
        gridHtml += `<line x1="${tx}" y1="${padTop - 15}" x2="${tx}" y2="${svgH - padBot}" stroke="#3498db" stroke-width="2" stroke-dasharray="4,4" opacity="0.5" />`;
        gridHtml += `<text x="${tx}" y="${padTop - 20}" fill="#3498db" font-size="10" font-weight="900" text-anchor="middle">HEUTE</text>`;
    }

    // Vertikale Markierung für das Ende der nächsten Langpause
    let longPauseIdx = chartData.findIndex(pt => pt.rawDate === longPauseDateStr);
    if (longPauseIdx !== -1) {
        let lx = getX(longPauseIdx);
        let labelAnchor = lx > svgW - 70 ? 'end' : (lx < 70 ? 'start' : 'middle');
        gridHtml += `<line x1="${lx}" y1="${padTop - 3}" x2="${lx}" y2="${svgH - padBot}" stroke="#16a085" stroke-width="2" stroke-dasharray="4,4" />`;
        gridHtml += `<text x="${lx}" y="${padTop - 7}" fill="#16a085" font-size="10" font-weight="900" text-anchor="${labelAnchor}">LANGPAUSE</text>`;
    }

    let svgHtml = `
        <svg width="${svgW}" height="${svgH}" viewBox="0 0 ${svgW} ${svgH}" style="display:block;">
            <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="rgba(231, 76, 60, 0.15)" />
                    <stop offset="100%" stop-color="rgba(231, 76, 60, 0.0)" />
                </linearGradient>
            </defs>
            ${gridHtml}
            <path d="${areaD}" fill="url(#areaGrad)" />
            <path d="${pathD}" fill="none" stroke="#e74c3c" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
            ${pointsHtml}
            ${xLabelsHtml}
        </svg>
    `;

    safeHTML('svg-chart-container', svgHtml);
    const modal = document.getElementById('modal-debt-chart');
    if(modal) {
        modal.classList.add('active');
        
        // Zentriere das Chart exakt auf "Heute"
        setTimeout(() => {
            let container = document.getElementById('svg-chart-container');
            if (container && container.parentElement) {
                if (todayIdx !== -1) {
                    let targetX = getX(todayIdx);
                    // Den aktuellen Punkt in die Bildschirmmitte rücken
                    let scrollPos = targetX - (container.parentElement.clientWidth / 2);
                    container.parentElement.scrollLeft = Math.max(0, scrollPos);
                } else {
                    container.parentElement.scrollLeft = container.parentElement.scrollWidth;
                }
            }
        }, 10);
    }
}