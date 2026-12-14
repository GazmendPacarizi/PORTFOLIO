let grafikuQ = null, grafikuV = null;

const NGJYRA = {
    navy: "#0f2a44",
    blu: "#1f6fb2",
    bluCel: "rgba(31, 111, 178, 0.75)",
    ok: "#198754",
    err: "#c0392b",
    rrjeta: "#e9edf2",
    teksti: "#5b6775"
};

// Sfond i bardhë në canvas – që grafiku të dalë mirë edhe në PDF
const sfondiBardhe = {
    id: "sfondiBardhe",
    beforeDraw(chart) {
        const { ctx, width, height } = chart;
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
    }
};

function opsionetBaze(titulli, njesia) {
    return {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        plugins: {
            title: {
                display: true, text: titulli, align: "start",
                color: NGJYRA.navy, font: { size: 14, weight: "600" }, padding: { bottom: 12 }
            },
            legend: { position: "bottom", labels: { boxWidth: 12, color: NGJYRA.teksti } },
            tooltip: {
                callbacks: {
                    label: c => c.raw == null ? "" : `${c.dataset.label}: ${c.raw.toFixed(3)} ${njesia}`
                }
            }
        },
        scales: {
            x: { grid: { display: false }, ticks: { color: NGJYRA.teksti } },
            y: {
                beginAtZero: true,
                grid: { color: NGJYRA.rrjeta },
                ticks: { color: NGJYRA.teksti },
                title: { display: true, text: njesia, color: NGJYRA.teksti }
            }
        }
    };
}

function inicializoGrafiket() {
    if (typeof Chart === "undefined") {
        console.error("Chart.js nuk u ngarkua – kontrollo lidhjen me internetin.");
        return;
    }
    Chart.defaults.font.family = '"Inter", system-ui, sans-serif';

    grafikuQ = new Chart(document.getElementById("grafikuQ"), {
        type: "bar",
        plugins: [sfondiBardhe],
        data: {
            labels: [],
            datasets: [{
                label: "Prurja totale Q",
                data: [],
                backgroundColor: NGJYRA.bluCel,
                borderColor: NGJYRA.blu,
                borderWidth: 1,
                borderRadius: 4,
                maxBarThickness: 60
            }]
        },
        options: opsionetBaze("Prurja përgjatë segmenteve", "m³/s")
    });

    grafikuV = new Chart(document.getElementById("grafikuV"), {
        type: "line",
        plugins: [sfondiBardhe],
        data: {
            labels: [],
            datasets: [
                {
                    label: "Shpejtësia V",
                    data: [],
                    borderColor: NGJYRA.navy,
                    backgroundColor: NGJYRA.navy,
                    borderWidth: 2,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    pointBackgroundColor: [],
                    pointBorderColor: "#fff",
                    pointBorderWidth: 2,
                    tension: 0.25,
                    spanGaps: true
                },
                {
                    label: "V min = 0.5 m/s",
                    data: [],
                    borderColor: NGJYRA.err,
                    backgroundColor: NGJYRA.err,
                    borderDash: [6, 4],
                    borderWidth: 1.5,
                    pointRadius: 0,
                    fill: false
                },
                {
                    label: "V max = 3.0 m/s",
                    data: [],
                    borderColor: "#e08a00",
                    backgroundColor: "#e08a00",
                    borderDash: [6, 4],
                    borderWidth: 1.5,
                    pointRadius: 0,
                    fill: false
                }
            ]
        },
        options: opsionetBaze("Shpejtësia përgjatë segmenteve", "m/s")
    });
}

// Merr të dhënat nga vargjet globale (segmentLabels, prurjetData, shpejtesiData)
function perditesoGrafiket() {
    if (!grafikuQ || !grafikuV) return;

    grafikuQ.data.labels = [...segmentLabels];
    grafikuQ.data.datasets[0].data = [...prurjetData];
    grafikuQ.update();

    let n = segmentLabels.length;
    grafikuV.data.labels = [...segmentLabels];
    grafikuV.data.datasets[0].data = [...shpejtesiData];
    grafikuV.data.datasets[0].pointBackgroundColor = shpejtesiData.map(v =>
        v == null ? NGJYRA.navy : (v >= V_MIN && v <= V_MAX ? NGJYRA.ok : NGJYRA.err));
    grafikuV.data.datasets[1].data = Array(n).fill(V_MIN);
    grafikuV.data.datasets[2].data = Array(n).fill(V_MAX);
    grafikuV.update();
}
