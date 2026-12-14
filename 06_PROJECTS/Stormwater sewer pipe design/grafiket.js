let grafikuQ = null, grafikuV = null;

function inicializoGrafiket() {
    if (typeof Chart === "undefined") {
        console.error("Chart.js nuk u ngarkua – kontrollo lidhjen me internetin.");
        return;
    }

    const ctxQ = document.getElementById('grafikuQ').getContext('2d');
    const ctxV = document.getElementById('grafikuV').getContext('2d');

    grafikuQ = new Chart(ctxQ, {
        type: 'bar',
        data: {
            labels: [],
            datasets: [{
                label: 'Prurja (m³/s)',
                data: [],
                backgroundColor: 'rgba(54, 162, 235, 0.5)',
                borderColor: 'rgba(54, 162, 235, 1)',
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            animation: false,
            plugins: {
                title: { display: true, text: 'Prurja përgjatë segmenteve' }
            },
            scales: { y: { beginAtZero: true } }
        }
    });

    grafikuV = new Chart(ctxV, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: 'Shpejtësia (m/s)',
                data: [],
                backgroundColor: 'rgba(255, 99, 132, 0.2)',
                borderColor: 'rgba(255, 99, 132, 1)',
                borderWidth: 2,
                fill: true,
                tension: 0.3,
                spanGaps: true
            }]
        },
        options: {
            responsive: true,
            animation: false,
            plugins: {
                title: { display: true, text: 'Shpejtësia përgjatë segmenteve' }
            },
            scales: { y: { beginAtZero: true } }
        }
    });
}

// Merr të dhënat nga vargjet globale (segmentLabels, prurjetData, shpejtesiData)
function perditesoGrafiket() {
    if (!grafikuQ || !grafikuV) return;

    grafikuQ.data.labels = [...segmentLabels];
    grafikuQ.data.datasets[0].data = [...prurjetData];
    grafikuQ.update();

    grafikuV.data.labels = [...segmentLabels];
    grafikuV.data.datasets[0].data = [...shpejtesiData];
    grafikuV.update();
}
