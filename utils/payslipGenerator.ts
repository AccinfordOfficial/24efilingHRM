
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { PayrollRecord, PayrollItem, Profile } from '../types';

export const generatePayslipPDF = async (
    record: PayrollRecord,
    earnings: PayrollItem[],
    deductions: PayrollItem[],
    employee: Profile
): Promise<Blob> => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.width;

    // Helper to load image
    const loadImage = (src: string): Promise<string> => {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.src = src;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                canvas.width = img.width;
                canvas.height = img.height;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.drawImage(img, 0, 0);
                    resolve(canvas.toDataURL('image/png'));
                } else {
                    reject(new Error("Canvas context failed"));
                }
            };
            img.onerror = (e) => reject(e);
        });
    };

    try {
        const logoData = await loadImage('/payslip-logo.png');
        // Logo dimensions: 40x15 (approx aspect ratio)
        doc.addImage(logoData, 'PNG', 14, 10, 50, 20); // Width 50, Height 20
    } catch (e) {
        console.warn("Logo load failed, skipping", e);
        // Fallback text if logo missing
        doc.setFontSize(20);
        doc.setTextColor(40, 40, 40);
        doc.text("24eFiling", 14, 25);
    }

    // Company Address (Right Aligned)
    doc.setFontSize(10);
    doc.setTextColor(100);
    const companyInfo = [
        "24eFiling",
        "Hitech City, Hyderabad",
        "Telangana, India - 500081",
        "www.24efiling.com"
    ];
    let y = 15;
    companyInfo.forEach(line => {
        doc.text(line, pageWidth - 14, y, { align: 'right' });
        y += 5;
    });

    // Separator
    y = 35;
    doc.setDrawColor(200);
    doc.setLineWidth(0.5);
    doc.line(14, y, pageWidth - 14, y);

    // Title
    y += 10;
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.setFont("helvetica", "bold");
    doc.text(`PAYSLIP FOR ${record.pay_period_month.toUpperCase()} ${record.pay_period_year}`, pageWidth / 2, y, { align: 'center' });

    // Employee Summary Container
    y += 10;
    const boxTop = y;
    doc.setFillColor(248, 250, 252); // Light gray/blue bg
    doc.roundedRect(14, y, pageWidth - 28, 45, 2, 2, 'F');
    doc.setTextColor(60);
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");

    y += 8;
    // Left Col
    const leftX = 20;
    const col2X = 80;
    const rowHeight = 7;

    doc.text("Employee Name:", leftX, y);
    doc.setFont("helvetica", "bold");
    doc.text(`${employee.first_name} ${employee.last_name}`, leftX + 30, y);

    y += rowHeight;
    doc.setFont("helvetica", "normal");
    doc.text("Employee ID:", leftX, y);
    doc.setFont("helvetica", "bold");
    doc.text(`${employee.employee_code || 'N/A'}`, leftX + 30, y);

    y += rowHeight;
    doc.setFont("helvetica", "normal");
    doc.text("Designation:", leftX, y);
    doc.setFont("helvetica", "bold");
    doc.text(`${employee.job_title || 'N/A'}`, leftX + 30, y);

    y += rowHeight;
    doc.setFont("helvetica", "normal");
    doc.text("Department:", leftX, y);
    doc.setFont("helvetica", "bold");
    doc.text(`${employee.department || 'N/A'}`, leftX + 30, y);

    // Right Col
    y = boxTop + 8;
    const rightX = 110;

    doc.setFont("helvetica", "normal");
    doc.text("Bank Name:", rightX, y);
    doc.setFont("helvetica", "bold");
    doc.text(`${employee.bank_name || 'N/A'}`, rightX + 35, y);

    y += rowHeight;
    doc.setFont("helvetica", "normal");
    doc.text("Account No:", rightX, y);
    doc.setFont("helvetica", "bold");
    doc.text(`${employee.account_number || 'N/A'}`, rightX + 35, y);

    y += rowHeight;
    doc.setFont("helvetica", "normal");
    doc.text("PAN Number:", rightX, y);
    doc.setFont("helvetica", "bold");
    doc.text(`${employee.pan_number || 'N/A'}`, rightX + 35, y);

    y += rowHeight;
    doc.setFont("helvetica", "normal");
    doc.text("UAN:", rightX, y);
    doc.setFont("helvetica", "bold");
    doc.text("N/A", rightX + 35, y);

    // Attendance Strip
    y = boxTop + 45 + 5;
    doc.setFillColor(240, 240, 240);
    // doc.rect(14, y, pageWidth - 28, 10, 'F');
    doc.setFontSize(9);
    doc.setTextColor(80);
    // doc.text(`Attendance: Days Worked: ${record.present_days}  |  Paid Days: ${record.total_working_days - record.lop_days}  |  LOP: ${record.lop_days}`, 20, y + 6);

    // Prepare Table Data - Side by Side
    const earningsRows = earnings.map(e => [e.name, e.amount.toLocaleString()]);
    const deductionRows = deductions.map(d => [d.name, d.amount.toLocaleString()]);

    const maxLen = Math.max(earningsRows.length, deductionRows.length);
    const tableBody: any[] = [];

    for (let i = 0; i < maxLen; i++) {
        const e = earningsRows[i] || ['', ''];
        const d = deductionRows[i] || ['', ''];
        tableBody.push([e[0], e[1], d[0], d[1]]);
    }

    // Totals Row
    tableBody.push([
        { content: 'Total Earnings', styles: { fontStyle: 'bold' } },
        { content: record.gross_salary.toLocaleString(), styles: { fontStyle: 'bold' } },
        { content: 'Total Deductions', styles: { fontStyle: 'bold' } },
        { content: record.total_deductions.toLocaleString(), styles: { fontStyle: 'bold' } }
    ]);

    autoTable(doc, {
        startY: y,
        head: [['EARNINGS', 'AMOUNT (INR)', 'DEDUCTIONS', 'AMOUNT (INR)']],
        body: tableBody,
        theme: 'grid',
        headStyles: {
            fillColor: [30, 41, 59], // Dark Slate
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            halign: 'left'
        },
        styles: {
            fontSize: 9,
            cellPadding: 3,
            textColor: 50
        },
        columnStyles: {
            0: { cellWidth: 70 },
            1: { cellWidth: 25, halign: 'right' },
            2: { cellWidth: 70 },
            3: { cellWidth: 25, halign: 'right' },
        },
        margin: { left: 14, right: 14 },
        didDrawPage: (data) => {
            y = data.cursor.y;
        }
    });

    // Net Salary Section
    y = (doc as any).lastAutoTable.finalY + 5;
    doc.setFillColor(240, 253, 244); // Light Green
    doc.setDrawColor(22, 163, 74); // Green border
    doc.roundedRect(14, y, pageWidth - 28, 15, 1, 1, 'FD');

    doc.setFontSize(11);
    doc.setTextColor(22, 101, 52); // Green Text
    doc.setFont("helvetica", "bold");
    doc.text("Net Salary Payable:", 20, y + 10);

    doc.setFontSize(14);
    doc.text(`INR ${record.net_salary.toLocaleString()}/-`, pageWidth - 20, y + 10, { align: 'right' });

    y += 25;

    // Footer / Signatures
    doc.setFontSize(9);
    doc.setTextColor(100);
    doc.setFont("helvetica", "normal");

    doc.text("This is a system generated payslip, hence signature is not required.", pageWidth / 2, pageWidth - 10, { align: 'center' });

    const signY = y + 20;
    doc.text("__________________________", pageWidth - 60, signY);
    doc.text("Authorized Signatory", pageWidth - 45, signY + 5, { align: 'center' });

    return doc.output('blob');
};
