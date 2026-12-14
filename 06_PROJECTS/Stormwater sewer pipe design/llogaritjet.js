// ===============================
// Të dhënat globale (përdoren nga grafiket.js dhe RuajPDF.js)
// Renditja ndjek gjithmonë renditjen e kartelave në faqe.
// ===============================
let segmentLabels = [];   // emrat e segmenteve
let prurjetData = [];     // prurja totale (m³/s) për çdo segment
let shpejtesiData = [];   // shpejtësia (m/s) për çdo segment

// Rezultatet ruhen sipas ID-së së segmentit, jo sipas emrit
const rezultatet = {};

const V_MIN = 0.5, V_MAX = 3.0;
let numeruesSegmenteve = 0;

function merrKartelat() {
    return Array.from(document.querySelectorAll("#container-segmente .segment-card"));
}

function emriSegmentit(kartela, index) {
    let emri = kartela.querySelector(".segmenti").value.trim();
    return emri || ("S" + (index + 1));
}

const fmt = (x, d) => (x == null || isNaN(x)) ? "–" : x.toFixed(d);

// Rreshtat e përmbledhjes – përdoren nga tabela dhe nga PDF-ja
function merrRreshtatPermbledhes() {
    return merrKartelat().map((k, i) => {
        let r = rezultatet[k.dataset.id];
        return { nr: i + 1, emri: emriSegmentit(k, i), r: r || null };
    });
}

// Rindërton vargjet globale, numrat, tabelën dhe grafikët
function sinkronizoTeDhenat() {
    let kartelat = merrKartelat();

    kartelat.forEach((k, i) => {
        k.querySelector(".segment-nr").textContent = i + 1;
        k.querySelector(".segmenti").placeholder = "S" + (i + 1);
    });

    segmentLabels = kartelat.map((k, i) => emriSegmentit(k, i));
    prurjetData   = kartelat.map(k => rezultatet[k.dataset.id]?.Q ?? null);
    shpejtesiData = kartelat.map(k => rezultatet[k.dataset.id]?.V ?? null);

    perditesoTabelen();
    perditesoGrafiket();
}

function perditesoTabelen() {
    let tbody = document.getElementById("tabela-permbledhese");
    let rreshtat = merrRreshtatPermbledhes();

    if (!rreshtat.some(x => x.r)) {
        tbody.innerHTML = `<tr><td colspan="10" class="text-center text-muted py-4">
            Ende nuk ka segmente të llogaritura.</td></tr>`;
        return;
    }

    tbody.innerHTML = rreshtat.map(({ nr, emri, r }) => {
        if (!r) {
            return `<tr class="text-muted"><td>${nr}</td><td>${emri}</td>
                <td colspan="7" class="text-center">pa llogaritur</td>
                <td><span class="badge text-bg-light">—</span></td></tr>`;
        }
        let badge = r.ok
            ? `<span class="badge text-bg-success">Në rregull</span>`
            : `<span class="badge text-bg-danger">V jashtë kufijve</span>`;
        return `<tr>
            <td>${nr}</td>
            <td class="fw-semibold">${emri}</td>
            <td class="text-end">${fmt(r.A, 2)}</td>
            <td class="text-end">${fmt(r.C, 2)}</td>
            <td class="text-end">${fmt(r.S * 100, 2)}</td>
            <td class="text-end fw-semibold">${fmt(r.Q, 3)}</td>
            <td class="text-end">${fmt(r.Dmin_mm, 0)}</td>
            <td class="text-end fw-semibold">${r.DN_mm ?? "–"}</td>
            <td class="text-end">${fmt(r.V, 2)}</td>
            <td>${badge}</td>
        </tr>`;
    }).join("");
}

function shtoSegment() {
    let id = Date.now() + "-" + (numeruesSegmenteve++);
    let numri = merrKartelat().length + 1;

    let html = `
    <div class="segment-card" id="segment-${id}" data-id="${id}">

        <div class="segment-head">
            <span class="segment-nr">${numri}</span>
            <input type="text" class="form-control form-control-sm segmenti" placeholder="S${numri}" aria-label="Emri i segmentit">
            <span class="badge rounded-pill text-bg-light border statusi">Pa llogaritur</span>
            <button class="btn btn-sm btn-outline-danger ms-auto" onclick="fshiSegment('${id}')" title="Fshi segmentin">
                <i class="bi bi-trash"></i>
            </button>
        </div>

        <div class="segment-body">
            <div class="row g-4">
                <div class="col-lg-6">
                    <div class="grup-titull"><i class="bi bi-cloud-rain"></i> Hidrologjia</div>
                    <div class="row g-2">
                        <div class="col-md-12">
                            <label class="form-label">Lloji i sipërfaqes (koef. i rrjedhjes C)</label>
                            <select class="form-select c">
                                <option value="0.95">Asfalt (C = 0.95)</option>
                                <option value="0.85">Beton (C = 0.85)</option>
                                <option value="0.55">Tokë e ngjeshur (C = 0.55)</option>
                                <option value="0.35">Tokë natyrore (C = 0.35)</option>
                                <option value="0.15">Bar & pyje (C = 0.15)</option>
                            </select>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label">Intensiteti i shiut i</label>
                            <div class="input-group">
                                <input type="number" class="form-control intensiteti" placeholder="120–180" min="0" step="any">
                                <span class="input-group-text">l/s/ha</span>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label">Sipërfaqja e pellgut A</label>
                            <div class="input-group">
                                <input type="number" class="form-control siperfaqja" placeholder="p.sh. 1.20" min="0" step="any">
                                <span class="input-group-text">ha</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="col-lg-6">
                    <div class="grup-titull"><i class="bi bi-moisture"></i> Hidraulika e gypit</div>
                    <div class="row g-2">
                        <div class="col-md-6">
                            <label class="form-label">Pjerrtësia e gypit S</label>
                            <div class="input-group">
                                <input type="number" class="form-control pjerrtesia" placeholder="p.sh. 1.0" min="0" step="any">
                                <span class="input-group-text">%</span>
                            </div>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label">Materiali (Manning n)</label>
                            <select class="form-select n">
                                <option value="0.013">HDPE/PE (n = 0.013)</option>
                                <option value="0.015">Beton (n = 0.015)</option>
                            </select>
                        </div>
                        <div class="col-md-12">
                            <label class="form-label">Prurja nga sipër</label>
                            <select class="form-select prurjeOpsion">
                                <option value="zero">Zero – segment fillestar</option>
                                <option value="fromPrev">Merr nga segmenti paraprak</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>

            <div class="d-flex justify-content-end mt-3">
                <button class="btn btn-primary px-4" onclick="llogarit('${id}')">
                    <i class="bi bi-calculator"></i> Llogarit
                </button>
            </div>

            <div class="mesazh"></div>
            <div class="rezultat-box d-none" id="rez-${id}"></div>
        </div>
    </div>
    `;

    document.getElementById("container-segmente")
        .insertAdjacentHTML("beforeend", html);

    let kartela = document.getElementById(`segment-${id}`);
    kartela.querySelector(".segmenti").addEventListener("input", sinkronizoTeDhenat);

    sinkronizoTeDhenat();
}

// Mesazh brenda kartelës (në vend të alert-it)
function shfaqMesazh(kartela, tekst, lloji = "warning") {
    let el = kartela.querySelector(".mesazh");
    el.innerHTML = tekst
        ? `<div class="alert alert-${lloji} py-2 mb-0 small"><i class="bi bi-exclamation-triangle"></i> ${tekst}</div>`
        : "";
}

// Diametri i përvetësuar sipas materialit
function diametriPervetesuar(D, materialText) {
    const HDPE = [200, 250, 315, 355, 400, 450, 500, 630, 800, 1000];
    const BETON = [250, 300, 400, 500, 600, 800, 1000];

    let seria = materialText.includes("HDPE") ? HDPE
              : materialText.includes("Beton") ? BETON : null;
    if (!seria) return { mm: null, tekst: "Lloji i gypit nuk është i njohur" };

    let d = seria.find(x => D * 1000 <= x);
    if (!d) return { mm: null, tekst: `Nuk ka diametër standard ≤ ${seria[seria.length - 1]} mm` };
    return { mm: d, tekst: `DN ${d}` };
}

function metric(label, vlera, njesia, klasa = "") {
    return `<div class="col-6 col-md-4 col-xl-2">
        <div class="metric ${klasa}">
            <div class="metric-label">${label}</div>
            <div class="metric-value">${vlera}<small>${njesia}</small></div>
        </div>
    </div>`;
}

// heshtur = true kur rillogaritet automatikisht (pa mesazhe)
function llogarit(id, heshtur = false) {
    let segment = document.getElementById("segment-" + id);
    if (!segment) return false;

    let kartelat = merrKartelat();
    let index = kartelat.indexOf(segment);

    let opsion = segment.querySelector(".prurjeOpsion").value;
    let materialText = segment.querySelector(".n").selectedOptions[0].text;
    let n = parseFloat(segment.querySelector(".n").value);
    let S = parseFloat(segment.querySelector(".pjerrtesia").value) / 100;
    let C = parseFloat(segment.querySelector(".c").value);
    let i = parseFloat(segment.querySelector(".intensiteti").value);
    let A = parseFloat(segment.querySelector(".siperfaqja").value);

    if (!heshtur) shfaqMesazh(segment, "");

    if (isNaN(i) || isNaN(A) || isNaN(S)) {
        if (!heshtur) shfaqMesazh(segment, "Plotëso intensitetin, sipërfaqen dhe pjerrtësinë.");
        return false;
    }
    if (S <= 0 || i <= 0 || A <= 0) {
        if (!heshtur) shfaqMesazh(segment, "Vlerat duhet të jenë më të mëdha se 0.");
        return false;
    }

    // Prurja e segmentit aktual: Q = C · i · A  [l/s] → m³/s
    let Q_segment = (C * i * A) / 1000;

    // Prurja nga segmenti paraprak
    let prevQ = 0, emriParaprak = "";
    if (opsion === "fromPrev") {
        if (index <= 0) {
            if (!heshtur) shfaqMesazh(segment, "Ky është segmenti i parë – prurja nga sipër merret 0.", "info");
        } else {
            let kp = kartelat[index - 1];
            emriParaprak = emriSegmentit(kp, index - 1);
            if (!rezultatet[kp.dataset.id]) {
                if (!heshtur) shfaqMesazh(segment, `Llogarit fillimisht segmentin paraprak (${emriParaprak}).`);
                return false;
            }
            prevQ = rezultatet[kp.dataset.id].Q;
        }
    }

    let Q = prevQ + Q_segment;

    // Manning (gyp plot) – diametri minimal
    let D = Math.pow((Q * n) / (0.312 * Math.sqrt(S)), 3 / 8);
    let dp = diametriPervetesuar(D, materialText);
    let Dp = dp.mm ? dp.mm / 1000 : D;

    // Shpejtësia reale në gypin e përvetësuar
    let V = Q / (Math.PI * Dp * Dp / 4);
    let ok = V >= V_MIN && V <= V_MAX;

    rezultatet[id] = {
        Q, V, Q_segment, prevQ, A, C, S, n, ok,
        Dmin_mm: D * 1000, DN_mm: dp.mm, DN_tekst: dp.tekst,
        materiali: materialText.split(" ")[0]
    };

    // Statusi në kokën e kartelës
    segment.classList.remove("is-ok", "is-error");
    segment.classList.add(ok ? "is-ok" : "is-error");
    let statusi = segment.querySelector(".statusi");
    statusi.className = "badge rounded-pill statusi " + (ok ? "text-bg-success" : "text-bg-danger");
    statusi.textContent = ok ? "Në rregull" : "V jashtë kufijve";

    // Rezultatet
    let rezultat = document.getElementById("rez-" + id);
    rezultat.classList.remove("d-none");

    let tiles = "";
    if (opsion === "fromPrev" && index > 0) {
        tiles += metric(`Q nga ${emriParaprak}`, prevQ.toFixed(3), "m³/s");
    }
    tiles += metric("Q i segmentit", Q_segment.toFixed(3), "m³/s");
    tiles += metric("Q totale", Q.toFixed(3), "m³/s", "kryesor");
    tiles += metric("D minimal", (D * 1000).toFixed(0), "mm");
    tiles += metric("D i përvetësuar", dp.mm ? "DN " + dp.mm : "–", dp.mm ? "mm" : "", dp.mm ? "kryesor" : "err");
    tiles += metric("Shpejtësia V", V.toFixed(2), "m/s", ok ? "ok" : "err");

    let verdikt = ok
        ? `<div class="verdikt ok"><i class="bi bi-check-circle"></i> Shpejtësia është brenda kufijve të pranueshëm (${V_MIN} – ${V_MAX} m/s).</div>`
        : `<div class="verdikt err"><i class="bi bi-exclamation-octagon"></i> Shpejtësia ${V < V_MIN
              ? "është nën " + V_MIN + " m/s – rrezik depozitimi; rrit pjerrtësinë."
              : "është mbi " + V_MAX + " m/s – rrezik erozioni; zvogëlo pjerrtësinë."}</div>`;
    if (!dp.mm) {
        verdikt += `<div class="verdikt err"><i class="bi bi-exclamation-octagon"></i> ${dp.tekst}.</div>`;
    }

    rezultat.innerHTML = `<div class="row g-2">${tiles}</div>${verdikt}`;

    // Segmentet pasuese që marrin prurjen nga ky segment rillogariten automatikisht
    if (index + 1 < kartelat.length) {
        let tjetri = kartelat[index + 1];
        if (rezultatet[tjetri.dataset.id] && tjetri.querySelector(".prurjeOpsion").value === "fromPrev") {
            llogarit(tjetri.dataset.id, true);
        }
    }

    sinkronizoTeDhenat();
    return true;
}

function fshiSegment(id) {
    let kartela = document.getElementById("segment-" + id);
    if (!kartela) return;

    let kartelat = merrKartelat();
    let tjetri = kartelat[kartelat.indexOf(kartela) + 1];

    kartela.remove();
    delete rezultatet[id];

    // Segmenti pasues tani ka segment tjetër paraprak – rillogarite
    if (tjetri && rezultatet[tjetri.dataset.id]) {
        if (!llogarit(tjetri.dataset.id, true)) {
            delete rezultatet[tjetri.dataset.id];
            document.getElementById("rez-" + tjetri.dataset.id).classList.add("d-none");
            tjetri.classList.remove("is-ok", "is-error");
            let st = tjetri.querySelector(".statusi");
            st.className = "badge rounded-pill text-bg-light border statusi";
            st.textContent = "Pa llogaritur";
        }
    }

    sinkronizoTeDhenat();
}

document.addEventListener("DOMContentLoaded", function () {
    inicializoGrafiket();
    shtoSegment();
});
