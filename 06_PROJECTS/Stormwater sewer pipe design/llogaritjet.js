// ===============================
// Të dhënat globale (përdoren nga grafiket.js dhe RuajPDF.js)
// Renditja ndjek gjithmonë renditjen e kartelave në faqe.
// ===============================
let segmentLabels = [];   // emrat e segmenteve
let prurjetData = [];     // prurja totale (m³/s) për çdo segment
let shpejtesiData = [];   // shpejtësia (m/s) për çdo segment

// Rezultatet ruhen sipas ID-së së segmentit, jo sipas emrit
const rezultatet = {};    // { id: { Q, V, Q_segment, prevQ } }

let numeruesSegmenteve = 0;

function merrKartelat() {
    return Array.from(document.querySelectorAll("#container-segmente .segment-card"));
}

function emriSegmentit(kartela, index) {
    let emri = kartela.querySelector(".segmenti").value.trim();
    return emri || ("S" + (index + 1));
}

// Rindërton vargjet globale nga renditja aktuale e kartelave dhe rifreskon grafikët
function sinkronizoTeDhenat() {
    let kartelat = merrKartelat();
    segmentLabels = kartelat.map((k, i) => emriSegmentit(k, i));
    prurjetData = kartelat.map(k => {
        let r = rezultatet[k.dataset.id];
        return r ? r.Q : null;
    });
    shpejtesiData = kartelat.map(k => {
        let r = rezultatet[k.dataset.id];
        return r ? r.V : null;
    });
    perditesoGrafiket();
}

function shtoSegment() {
    let id = Date.now() + "-" + (numeruesSegmenteve++);
    let numri = merrKartelat().length + 1;

    let html = `
    <div class="segment-card" id="segment-${id}" data-id="${id}">

        <div class="row g-3">
            <div class="col-md-2">
                <label class="form-label">Segmenti</label>
                <input type="text" class="form-control segmenti" placeholder="S${numri}">
            </div>

            <div class="col-md-2">
                <label class="form-label">Sipërfaqja</label>
                <select class="form-select c">
                    <option value="0.95">Asfalt (C = 0.95)</option>
                    <option value="0.85">Beton (C = 0.85)</option>
                    <option value="0.35">Tokë natyrore (C = 0.35)</option>
                    <option value="0.55">Tokë e ngjeshur (C = 0.55)</option>
                    <option value="0.15">Bar & Pyje (C = 0.15)</option>
                </select>
            </div>

            <div class="col-md-2">
                <label class="form-label">Intensiteti (l/s/ha)</label>
                <input type="number" class="form-control intensiteti" placeholder="120-180">
            </div>

            <div class="col-md-2">
                <label class="form-label">Sipërfaqja (ha)</label>
                <input type="number" class="form-control siperfaqja">
            </div>

            <div class="col-md-2">
                <label class="form-label">Pjerrtësia (%)</label>
                <input type="number" class="form-control pjerrtesia">
            </div>

            <div class="col-md-2">
                <label class="form-label">Materiali (n)</label>
                <select class="form-select n">
                    <option value="0.013">HDPE/PE</option>
                    <option value="0.015">Beton</option>
                </select>
            </div>

            <div class="col-md-2">
                <label class="form-label">Opsion Prurje</label>
                <select class="form-select prurjeOpsion">
                    <option value="zero">Zero</option>
                    <option value="fromPrev">Merr nga segmenti paraprak</option>
                </select>
            </div>
        </div>

        <div class="text-center mt-3">
            <button class="btn btn-secondary" onclick="llogarit('${id}')">Llogarit</button>
            <button class="btn btn-danger" onclick="fshiSegment('${id}')">Fshi</button>
        </div>

        <div class="rezultat-box d-none" id="rez-${id}"></div>

    </div>
    `;

    document.getElementById("container-segmente")
        .insertAdjacentHTML("beforeend", html);

    // Ndryshimi i emrit rifreskon menjëherë etiketat e grafikëve
    let kartela = document.getElementById(`segment-${id}`);
    kartela.querySelector(".segmenti").addEventListener("input", sinkronizoTeDhenat);

    sinkronizoTeDhenat();
}

// Diametri i përvetësuar sipas materialit
function diametriPervetesuar(D, materialText) {
    const HDPE = [200, 250, 315, 355, 400, 450, 500, 630, 800, 1000];
    const BETON = [250, 300, 400, 500, 600, 800, 1000];

    if (materialText.includes("HDPE")) {
        let d = HDPE.find(x => D * 1000 <= x);
        return d
            ? { tekst: `Diametri i përvetësuar është ${d} mm`, mm: d }
            : { tekst: "Nuk ka diametër optimal për PE.", mm: null };
    }
    if (materialText.includes("Beton")) {
        let d = BETON.find(x => D * 1000 <= x);
        return d
            ? { tekst: `Diametri i përvetësuar është DN${d} (${d} mm)`, mm: d }
            : { tekst: "Nuk ka diametër optimal për gypa betoni.", mm: null };
    }
    return { tekst: "Lloji i gypit nuk është i njohur", mm: null };
}

// heshtur = true kur rillogaritet automatikisht (pa alert)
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

    if (isNaN(i) || isNaN(A) || isNaN(S)) {
        if (!heshtur) alert("Plotëso të gjitha fushat!");
        return false;
    }
    if (S <= 0) {
        if (!heshtur) alert("Pjerrtësia duhet të jetë më e madhe se 0!");
        return false;
    }

    // Prurja e segmentit aktual (racionale): Q = C · i · A  [l/s] → m³/s
    let Q_segment_m3 = (C * i * A) / 1000;

    // Prurja nga segmenti paraprak
    let prevQ = 0;
    let emriParaprak = "";
    if (opsion === "fromPrev") {
        if (index <= 0) {
            if (!heshtur) alert("Ky është segmenti i parë – nuk ka segment paraprak. Prurja paraprake merret 0.");
        } else {
            let kartelaParaprake = kartelat[index - 1];
            let rPrev = rezultatet[kartelaParaprake.dataset.id];
            emriParaprak = emriSegmentit(kartelaParaprake, index - 1);
            if (!rPrev) {
                if (!heshtur) alert(`Llogarit fillimisht segmentin paraprak (${emriParaprak})!`);
                return false;
            }
            prevQ = rPrev.Q;
        }
    }

    let Q_m3 = prevQ + Q_segment_m3;

    // Manning (gyp plot) – diametri minimal
    let D = Math.pow((Q_m3 * n) / (0.312 * Math.sqrt(S)), 3 / 8);
    let D_mm = D * 1000;

    let dp = diametriPervetesuar(D, materialText);
    let Dp_value = dp.mm ? dp.mm / 1000 : D;

    // Shpejtësia reale
    let area = Math.PI * Math.pow(Dp_value, 2) / 4;
    let V = Q_m3 / area;

    rezultatet[id] = { Q: Q_m3, V: V, Q_segment: Q_segment_m3, prevQ: prevQ };

    // Shfaq rezultatet
    let rezultat = document.getElementById("rez-" + id);
    rezultat.classList.remove("d-none", "rezultat-ok", "rezultat-error");
    rezultat.classList.add(V >= 0.5 && V <= 3 ? "rezultat-ok" : "rezultat-error");

    let rezultatHTML = "";
    if (opsion === "fromPrev" && index > 0) {
        rezultatHTML += `
            <p><strong>Prurja nga segmenti paraprak (${emriParaprak}) është:</strong> ${prevQ.toFixed(3)} m³/s</p>
            <p><strong>Prurja empirike e segmentit aktual është:</strong> ${Q_segment_m3.toFixed(3)} m³/s</p>
        `;
    }

    rezultatHTML += `
        <p><strong>Prurja totale e llogaritur është:</strong> ${Q_m3.toFixed(3)} m³/s</p>
        <p><strong>Diametri minimal është:</strong> ${D_mm.toFixed(0)} mm</p>
        <p><strong>${dp.tekst}</strong></p>
        <p><strong>Shpejtësia reale është:</strong> ${V.toFixed(2)} m/s</p>
        <p>${V >= 0.5 && V <= 3
            ? "✅ Shpejtësia është brenda kufijve të pranueshëm."
            : "⚠️ Shpejtësia është jashtë kufijve të pranueshëm (0.5 – 3 m/s)."}
        </p>
    `;
    rezultat.innerHTML = rezultatHTML;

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
    let index = kartelat.indexOf(kartela);
    let tjetri = kartelat[index + 1];

    kartela.remove();
    delete rezultatet[id];

    // Segmenti pasues tani ka segment tjetër paraprak – rillogarite
    if (tjetri && rezultatet[tjetri.dataset.id]) {
        if (!llogarit(tjetri.dataset.id, true)) {
            delete rezultatet[tjetri.dataset.id];
            document.getElementById("rez-" + tjetri.dataset.id).classList.add("d-none");
        }
    }

    sinkronizoTeDhenat();
}

// Krijon segmentin e parë pasi faqja të jetë ngarkuar
document.addEventListener("DOMContentLoaded", function () {
    inicializoGrafiket();
    shtoSegment();
});
