import { jsPDF } from 'jspdf';
import logo from '../assets/tsinini-logo.png';
import { getImageUrl } from '../api/axios';

const colors = {
    ink: [52, 73, 87],
    terracotta: [145, 71, 51],
    sage: [61, 90, 72],
    muted: [87, 86, 79],
    paper: [247, 243, 234],
    line: [228, 221, 209],
    white: [255, 255, 255]
};

const formatMoney = (amount) => new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: 'MXN'
}).format(Number(amount) || 0);

const imageToDataUrl = async (source) => {
    if (!source) return null;
    try {
        const response = await fetch(source);
        if (!response.ok) return null;
        const blob = await response.blob();
        return await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(blob);
        });
    } catch {
        return null;
    }
};

const getPickupPoints = (order) => {
    const sellers = new Map();
    (order.products || []).forEach((item) => {
        const name = item.seller_name || item.entrepreneur_name || 'Taller artesanal';
        const location = item.seller_location || item.entrepreneur_location;
        const mapsUrl = item.seller_maps_url || item.entrepreneur_maps_url;
        const key = `${name}|${location || ''}|${mapsUrl || ''}`;
        if (!sellers.has(key)) sellers.set(key, { name, location, mapsUrl });
    });
    return [...sellers.values()];
};

const drawContinuationHeader = (pdf, orderId, pageWidth) => {
    pdf.setFillColor(...colors.ink);
    pdf.rect(0, 0, pageWidth, 24, 'F');
    pdf.setTextColor(...colors.white);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(11);
    pdf.text('Tsiñiñi · Bordados con Alma Mazahua', 16, 15);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`Comprobante de pedido #${orderId} · continuación`, pageWidth - 16, 15, { align: 'right' });
    pdf.setDrawColor(...colors.terracotta);
    pdf.setLineWidth(1.5);
    pdf.line(0, 24, pageWidth, 24);
};

export const createOrderReceiptPdf = async ({ order, customer }) => {
    if (!order || !Array.isArray(order.products) || order.products.length === 0) {
        throw new Error('El pedido no contiene piezas para generar el comprobante.');
    }
    const itemTotalCents = order.products.reduce((total, item) => {
        const quantity = Number(item.quantity);
        const unitPriceCents = Math.round(Number(item.price) * 100);
        if (!Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(unitPriceCents) || unitPriceCents < 0) {
            throw new Error('El pedido contiene una cantidad o un precio inválido.');
        }
        return total + unitPriceCents * quantity;
    }, 0);
    if (itemTotalCents !== Math.round(Number(order.total) * 100)) {
        throw new Error('El total del pedido no coincide con el importe de sus piezas.');
    }

    const pdf = new jsPDF();
    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 16;
    const contentWidth = pageWidth - margin * 2;
    const logoData = await imageToDataUrl(logo);
    const productImages = await Promise.all(order.products.map((item) => {
        const imagePath = item.images?.[0] || item.image;
        return imageToDataUrl(getImageUrl(imagePath));
    }));
    const pickupPoints = getPickupPoints(order);

    pdf.setFillColor(...colors.ink);
    pdf.rect(0, 0, pageWidth, 43, 'F');
    pdf.setFillColor(...colors.terracotta);
    pdf.rect(0, 41, pageWidth, 2, 'F');
    pdf.setFillColor(...colors.white);
    pdf.roundedRect(margin, 9, 24, 24, 3, 3, 'F');
    if (logoData) pdf.addImage(logoData, 'PNG', margin + 2, 11, 20, 20);

    pdf.setTextColor(...colors.white);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(19);
    pdf.text('Tsiñiñi', 46, 20);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text('Bordados con Alma Mazahua', 46, 27);
    pdf.setFontSize(8);
    pdf.text('Fresno Nichi · San Felipe del Progreso', 46, 34);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.text('COMPROBANTE DE PEDIDO', pageWidth - margin, 15, { align: 'right' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text(`Pedido #${order.id}`, pageWidth - margin, 23, { align: 'right' });
    const createdAt = order.created_at ? new Date(order.created_at) : new Date();
    const formattedDate = Number.isNaN(createdAt.getTime())
        ? new Date().toLocaleDateString('es-MX')
        : createdAt.toLocaleDateString('es-MX', { year: 'numeric', month: 'long', day: 'numeric' });
    pdf.text(`Fecha: ${formattedDate}`, pageWidth - margin, 31, { align: 'right' });

    let y = 52;
    pdf.setFillColor(...colors.paper);
    pdf.roundedRect(margin, y - 5, contentWidth, 12, 2, 2, 'F');
    pdf.setTextColor(...colors.terracotta);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('ESTADO DEL PEDIDO', margin + 4, y + 2);
    pdf.setTextColor(...colors.ink);
    pdf.setFont('helvetica', 'normal');
    pdf.text(order.status === 'pending' ? 'Pendiente de pago' : (order.status || 'Registrado'), pageWidth - margin - 4, y + 2, { align: 'right' });
    y += 16;

    pdf.setTextColor(...colors.terracotta);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('DATOS DEL CLIENTE', margin, y);
    y += 6;
    pdf.setTextColor(...colors.ink);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(10);
    pdf.text(customer?.name || order.client_name || 'Cliente', margin, y);
    y += 5;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text(customer?.email || order.client_email || 'Correo no disponible', margin, y);
    y += 11;

    pdf.setTextColor(...colors.terracotta);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('PUNTO DE RETIRO', margin, y);
    y += 6;
    pdf.setFillColor(...colors.paper);
    const pickupStartY = y - 4;
    const pickupLines = pickupPoints.length
        ? pickupPoints.flatMap((point) => [
            `${point.name}${point.location ? ` · ${point.location}` : ''}`,
            ...(point.mapsUrl ? ['Abrir ubicación en Google Maps'] : [])
        ])
        : [order.shipping_address || 'Consulta la ubicación con el taller.'];
    const pickupHeight = Math.max(16, 7 + pickupLines.length * 5);
    pdf.roundedRect(margin, pickupStartY, contentWidth, pickupHeight, 2, 2, 'F');
    let pickupY = y + 1;
    pickupPoints.length ? pickupPoints.forEach((point) => {
        pdf.setTextColor(...colors.ink);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(9);
        const locationLine = `${point.name}${point.location ? ` · ${point.location}` : ''}`;
        pdf.text(pdf.splitTextToSize(locationLine, contentWidth - 10), margin + 4, pickupY);
        pickupY += 5;
        if (point.mapsUrl) {
            pdf.setTextColor(...colors.sage);
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(8);
            pdf.textWithLink('Abrir ubicación en Google Maps', margin + 4, pickupY, { url: point.mapsUrl });
            pickupY += 5;
        }
    }) : pdf.text(pdf.splitTextToSize(pickupLines[0], contentWidth - 10), margin + 4, pickupY);
    y = pickupStartY + pickupHeight + 10;

    const drawTableHeader = () => {
        pdf.setFillColor(...colors.ink);
        pdf.roundedRect(margin, y, contentWidth, 9, 1.5, 1.5, 'F');
        pdf.setTextColor(...colors.white);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8);
        pdf.text('PIEZA', margin + 4, y + 6);
        pdf.text('PRECIO', pageWidth - 58, y + 6, { align: 'right' });
        pdf.text('CANT.', pageWidth - 39, y + 6, { align: 'right' });
        pdf.text('IMPORTE', pageWidth - margin - 3, y + 6, { align: 'right' });
        y += 12;
    };

    pdf.setTextColor(...colors.terracotta);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('DETALLE DE LA COMPRA', margin, y);
    y += 4;
    drawTableHeader();

    order.products.forEach((item, index) => {
        const name = item.name || `Pieza ${item.product_id || index + 1}`;
        const nameLines = pdf.splitTextToSize(name, 78);
        const seller = item.seller_name || item.entrepreneur_name || 'Taller artesanal';
        const rowHeight = Math.max(19, nameLines.length * 4 + 9);
        if (y + rowHeight > pageHeight - 36) {
            pdf.addPage();
            drawContinuationHeader(pdf, order.id, pageWidth);
            y = 34;
            drawTableHeader();
        }

        if (index % 2 === 0) {
            pdf.setFillColor(250, 248, 243);
            pdf.rect(margin, y - 2, contentWidth, rowHeight, 'F');
        }
        if (productImages[index]) {
            pdf.addImage(productImages[index], margin + 2, y, 14, 14);
        } else {
            pdf.setFillColor(...colors.paper);
            pdf.rect(margin + 2, y, 14, 14, 'F');
        }

        pdf.setTextColor(...colors.ink);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(9);
        pdf.text(nameLines, margin + 20, y + 4);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7.5);
        pdf.setTextColor(...colors.muted);
        pdf.text(seller, margin + 20, y + 4 + nameLines.length * 4);

        const quantity = Number(item.quantity) || 0;
        const unitPrice = Number(item.price) || 0;
        pdf.setTextColor(...colors.ink);
        pdf.setFontSize(8);
        pdf.text(formatMoney(unitPrice), pageWidth - 58, y + 7, { align: 'right' });
        pdf.text(String(quantity), pageWidth - 39, y + 7, { align: 'right' });
        pdf.setFont('helvetica', 'bold');
        pdf.text(formatMoney(unitPrice * quantity), pageWidth - margin - 3, y + 7, { align: 'right' });
        y += rowHeight;
    });

    y += 5;
    if (y + 65 > pageHeight - 16) {
        pdf.addPage();
        drawContinuationHeader(pdf, order.id, pageWidth);
        y = 34;
    }
    pdf.setDrawColor(...colors.line);
    pdf.line(margin, y, pageWidth - margin, y);
    y += 9;
    pdf.setTextColor(...colors.muted);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text(`Forma de pago: ${order.payment_method || 'Pago en tienda'}`, margin, y);
    pdf.text('Retiro en taller: sin costo', margin, y + 6);

    pdf.setTextColor(...colors.terracotta);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(15);
    pdf.text(`TOTAL: ${formatMoney(order.total)}`, pageWidth - margin, y + 4, { align: 'right' });

    y += 22;
    pdf.setFillColor(...colors.paper);
    pdf.roundedRect(margin, y, contentWidth, 22, 2, 2, 'F');
    pdf.setTextColor(...colors.ink);
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.text('Pago y entrega directamente en el taller indicado.', margin + 4, y + 7);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text('Presenta este comprobante al recoger tu pedido. El pago se confirma en el taller.', margin + 4, y + 14);

    const pageCount = pdf.internal.getNumberOfPages();
    for (let page = 1; page <= pageCount; page += 1) {
        pdf.setPage(page);
        pdf.setTextColor(...colors.muted);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(7);
        pdf.text(`Tsiñiñi · Bordados con Alma Mazahua  |  Página ${page} de ${pageCount}`, pageWidth / 2, pageHeight - 8, { align: 'center' });
    }

    return pdf;
};

export const downloadOrderReceipt = async (receiptData) => {
    const pdf = await createOrderReceiptPdf(receiptData);
    pdf.save(`comprobante-pedido-${receiptData.order.id}.pdf`);
};
