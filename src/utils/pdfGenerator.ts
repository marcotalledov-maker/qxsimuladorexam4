import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { Question, UserAnswer, ExamScore } from '../types';

/**
 * Generates a detailed PDF results report
 */
export function generateResultsPDF(
  questions: Question[],
  userAnswers: (number | null)[],
  score: ExamScore
) {
  const doc = new jsPDF();
  const dateStr = new Date().toLocaleString('es-ES', { dateStyle: 'long', timeStyle: 'short' });

  // Header Banner
  doc.setFillColor(26, 42, 108); // Navy #1a2a6c
  doc.rect(0, 0, 210, 32, 'F');

  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.text("REPORTE DE EXAMEN Y COTEJO", 14, 18);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(220, 230, 255);
  doc.text(`Simulador Pro PDF | By: M. Talledo`, 14, 26);
  doc.text(`Fecha: ${dateStr}`, 130, 26);

  // Score Summary Box
  doc.setFillColor(245, 247, 250);
  doc.roundedRect(14, 38, 182, 32, 3, 3, 'F');
  doc.setDrawColor(220, 225, 235);
  doc.roundedRect(14, 38, 182, 32, 3, 3, 'D');

  // Stats Text
  doc.setFontSize(12);
  doc.setTextColor(26, 42, 108);
  doc.setFont('helvetica', 'bold');
  doc.text("RESUMEN DE PUNTAJE Y DESEMPENO", 20, 47);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);

  doc.text(`Nota (0-20): `, 20, 56);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(score.grade20 >= 11 ? 39 : 192, score.grade20 >= 11 ? 174 : 57, score.grade20 >= 11 ? 96 : 43); // green or red
  doc.text(`${score.grade20.toFixed(1)} / 20`, 45, 56);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(60, 60, 60);
  doc.text(`Porcentaje: `, 85, 56);
  doc.setFont('helvetica', 'bold');
  doc.text(`${score.percentage.toFixed(1)}%`, 110, 56);

  doc.setFont('helvetica', 'normal');
  doc.text(`Puntaje Total: `, 145, 56);
  doc.setFont('helvetica', 'bold');
  doc.text(`${score.scorePoints} pts`, 172, 56);

  doc.setFont('helvetica', 'normal');
  doc.setTextColor(39, 174, 96); // Green
  doc.text(`Correctas: ${score.correctCount}`, 20, 64);

  doc.setTextColor(192, 57, 43); // Red
  doc.text(`Incorrectas: ${score.incorrectCount}`, 75, 64);

  doc.setTextColor(120, 120, 120); // Gray
  doc.text(`Sin Responder: ${score.unansweredCount}`, 135, 64);

  // Table of Questions
  const tableBody = questions.map((q, i) => {
    const userChoiceIdx = userAnswers[i];
    const userChoiceLetter = userChoiceIdx !== null && userChoiceIdx !== undefined && q.options[userChoiceIdx]
      ? q.options[userChoiceIdx].letter
      : "-";

    const userChoiceText = userChoiceIdx !== null && userChoiceIdx !== undefined && q.options[userChoiceIdx]
      ? `${q.options[userChoiceIdx].letter}. ${q.options[userChoiceIdx].text}`
      : "Sin respuesta";

    const hasKey = q.correctOptionIndex !== null && q.correctOptionIndex !== undefined;
    const keyLetter = hasKey ? q.options[q.correctOptionIndex!].letter : "N/A";
    const keyText = hasKey ? `${q.options[q.correctOptionIndex!].letter}. ${q.options[q.correctOptionIndex!].text}` : "N/A";

    let estado = "N/A";
    if (hasKey) {
      if (userChoiceIdx === null || userChoiceIdx === undefined) {
        estado = "Sin responder";
      } else if (userChoiceIdx === q.correctOptionIndex) {
        estado = "Correcto ✓";
      } else {
        estado = "Incorrecto ✗";
      }
    } else {
      estado = userChoiceIdx !== null ? `Respondida (${userChoiceLetter})` : "Sin responder";
    }

    return [
      `${q.number}`,
      q.title.length > 70 ? q.title.substring(0, 70) + "..." : q.title,
      userChoiceText,
      keyText,
      estado
    ];
  });

  (doc as any).autoTable({
    startY: 76,
    head: [['#', 'Pregunta', 'Tu Respuesta', 'Clave Correcta (PDF 2)', 'Estado']],
    body: tableBody,
    headStyles: {
      fillColor: [26, 42, 108],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9
    },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 70 },
      2: { cellWidth: 45 },
      3: { cellWidth: 45 },
      4: { cellWidth: 28, fontStyle: 'bold', halign: 'center' }
    },
    styles: {
      fontSize: 8,
      cellPadding: 2.5
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    didParseCell: function(data: any) {
      if (data.section === 'body' && data.column.index === 4) {
        const text = data.cell.raw;
        if (text.includes("Correcto")) {
          data.cell.styles.textColor = [39, 174, 96]; // Green
        } else if (text.includes("Incorrecto")) {
          data.cell.styles.textColor = [192, 57, 43]; // Red
        } else if (text.includes("Sin responder")) {
          data.cell.styles.textColor = [160, 160, 160]; // Gray
        }
      }
    }
  });

  // Footer Tag
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150, 150, 150);
    doc.text(
      `Simulador Pro PDF | By: M. Talledo — Página ${i} de ${pageCount}`,
      105,
      290,
      { align: 'center' }
    );
  }

  // Attempt save or uri fallback for WebViews
  try {
    doc.save(`Resultado_Examen_Cotejo_${Date.now()}.pdf`);
  } catch (e) {
    const string = doc.output('datauristring');
    const iframe = "<iframe width='100%' height='100%' src='" + string + "'></iframe>";
    const x = window.open();
    if (x) {
      x.document.open();
      x.document.write(iframe);
      x.document.close();
    }
  }
}
