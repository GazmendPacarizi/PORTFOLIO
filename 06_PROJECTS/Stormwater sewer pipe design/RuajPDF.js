function saveToPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4" });
    const W = doc.internal.pageSize.getWidth();
    const H = doc.internal.pageSize.getHeight();
    const NAVY = [15, 42, 68];

    const rreshtat = merrRreshtatPermbledhes();
    const teLlogaritura = rreshtat.filter(x => x.r);

    if (!teLlogaritura.length) {
        alert("Llogarit të paktën një segment para se të ruash raportin.");
        return;
    }

    // ---------- Koka ----------
    doc.setFillColor(...NAVY);
    doc.rect(0, 0, W, 28, "F");
    doc.setFillColor(240, 180, 41);
    doc.rect(0, 28, W, 1.2, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");
    doc.text("Raport hidraulik - kanalizimi atmosferik", 14, 13);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.text("Metoda racionale (Q = C·i·A) · Manning, gyp plot", 14, 20);
    doc.text(new Date().toLocaleString("sq-AL"), W - 14, 20, { align: "right" });

    // ---------- Përmbledhja ----------
    doc.setTextColor(...NAVY);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Përmbledhja e rezultateve", 14, 40);

    const f = (x, d) => (x == null || isNaN(x)) ? "-" : x.toFixed(d);

    doc.autoTable({
        startY: 44,
        head: [["#", "Segmenti", "A (ha)", "C", "S (%)", "Material", "Q (m3/s)", "Dmin (mm)", "DN (mm)", "V (m/s)", "Statusi"]],
        body: rreshtat.map(({ nr, emri, r }) => r
            ? [nr, emri, f(r.A, 2), f(r.C, 2), f(r.S * 100, 2), r.materiali,
               f(r.Q, 3), f(r.Dmin_mm, 0), r.DN_mm ?? "-", f(r.V, 2), r.ok ? "OK" : "Jashtë kufijve"]
            : [nr, emri, "", "", "", "", "", "", "", "", "Pa llogaritur"]),
        theme: "grid",
        styles: { fontSize: 8.5, cellPadding: 2, halign: "right" },
        headStyles: { fillColor: NAVY, halign: "center" },
        columnStyles: { 0: { halign: "center" }, 1: { halign: "left", fontStyle: "bold" }, 5: { halign: "left" }, 10: { halign: "center" } },
        alternateRowStyles: { fillColor: [246, 248, 250] },
        didParseCell(data) {
            if (data.section === "body" && data.column.index === 10) {
                if (data.cell.raw === "OK") data.cell.styles.textColor = [25, 135, 84];
                else if (data.cell.raw === "Jashtë kufijve") data.cell.styles.textColor = [192, 57, 43];
            }
        }
    });

    let y = doc.lastAutoTable.finalY + 6;
    doc.setFontSize(8);
    doc.setTextColor(107, 119, 133);
    doc.setFont("helvetica", "normal");
    doc.text("Kufijtë e pranueshëm të shpejtësisë: 0.5 – 3.0 m/s. Q totale përfshin prurjen nga segmenti paraprak kur është zgjedhur.", 14, y);

    // ---------- Grafikët ----------
    function shtoGrafik(id, yPoz) {
        const c = document.getElementById(id);
        if (!c) return yPoz;
        const w = W - 28;
        const h = w * c.height / c.width;   // ruan proporcionin e canvas-it
        if (yPoz + h > H - 15) { doc.addPage(); yPoz = 20; }
        doc.addImage(c.toDataURL("image/png", 1.0), "PNG", 14, yPoz, w, h);
        return yPoz + h + 8;
    }

    doc.addPage();
    doc.setTextColor(...NAVY);
    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.text("Grafikët", 14, 18);
    let yg = shtoGrafik("grafikuQ", 24);
    shtoGrafik("grafikuV", yg);

    // ---------- Fundi i çdo faqeje ----------
    const faqet = doc.getNumberOfPages();
    for (let p = 1; p <= faqet; p++) {
        doc.setPage(p);
        doc.setDrawColor(227, 231, 237);
        doc.line(14, H - 12, W - 14, H - 12);
        doc.setFontSize(8);
        doc.setTextColor(107, 119, 133);
        doc.setFont("helvetica", "normal");
        doc.text("© GazCalc Studio · Gazmend Paçarizi", 14, H - 7);
        doc.text(`Faqja ${p} / ${faqet}`, W - 14, H - 7, { align: "right" });
    }

    doc.save("Raport_Hidraulik.pdf");
}
