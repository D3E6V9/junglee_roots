/**
 * Chart Download Utility
 * Provides functionality to download charts as PNG/JPG images
 */

/**
 * Downloads a chart as an image using html2canvas
 * @param {HTMLElement} chartElement - The DOM element containing the chart
 * @param {string} fileName - Name of the file to download (without extension)
 * @param {string} format - Image format ('png' or 'jpg')
 */
export const downloadChart = async (chartElement, fileName, format = 'png') => {
  try {
    if (!chartElement) {
      console.error('Chart element not found');
      return;
    }

    // Dynamically import html2canvas
    const html2canvas = (await import('html2canvas')).default;

    // Create a canvas from the chart element
    const canvas = await html2canvas(chartElement, {
      backgroundColor: '#ffffff',
      scale: 2, // Higher quality
      logging: false,
      useCORS: true
    });

    // Convert canvas to blob
    canvas.toBlob((blob) => {
      // Create a temporary URL for the blob
      const url = window.URL.createObjectURL(blob);
      
      // Create a temporary download link
      const link = document.createElement('a');
      link.href = url;
      link.download = `${fileName}-${new Date().toISOString().split('T')[0]}.${format}`;
      
      // Trigger the download
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      // Clean up the URL
      window.URL.revokeObjectURL(url);
      
      console.log(`✅ Chart downloaded as ${link.download}`);
    }, `image/${format === 'jpg' ? 'jpeg' : 'png'}`);
  } catch (error) {
    console.error('Error downloading chart:', error);
    alert('Failed to download chart. Please try again.');
  }
};

/**
 * Downloads multiple charts as a PDF
 * @param {Array<{element: HTMLElement, title: string}>} charts - Array of chart objects
 * @param {string} fileName - Name of the PDF file (without extension)
 */
export const downloadChartsAsPDF = async (charts, fileName = 'analytics-report') => {
  try {
    // Dynamically import jsPDF and html2canvas
    const { jsPDF } = await import('jspdf');
    const html2canvas = (await import('html2canvas')).default;

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4'
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 10;
    const maxWidth = pageWidth - 2 * margin;
    let yPosition = margin;

    // Add title
    pdf.setFontSize(16);
    pdf.text('Analytics & Reports', margin, yPosition);
    yPosition += 10;

    pdf.setFontSize(10);
    pdf.setTextColor(128, 128, 128);
    pdf.text(`Generated on: ${new Date().toLocaleString()}`, margin, yPosition);
    yPosition += 8;

    pdf.setDrawColor(200, 200, 200);
    pdf.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 5;

    // Add each chart
    for (const chart of charts) {
      if (!chart.element) continue;

      // Add chart title
      pdf.setFontSize(12);
      pdf.setTextColor(0, 0, 0);
      
      if (yPosition + 30 > pageHeight - margin) {
        pdf.addPage();
        yPosition = margin;
      }

      pdf.text(chart.title, margin, yPosition);
      yPosition += 8;

      // Convert chart to image
      try {
        const canvas = await html2canvas(chart.element, {
          backgroundColor: '#ffffff',
          scale: 2,
          logging: false,
          useCORS: true
        });

        const imgData = canvas.toDataURL('image/png');
        const imgWidth = maxWidth;
        const imgHeight = (canvas.height / canvas.width) * imgWidth;

        // Check if image fits on current page
        if (yPosition + imgHeight > pageHeight - margin) {
          pdf.addPage();
          yPosition = margin;
        }

        pdf.addImage(imgData, 'PNG', margin, yPosition, imgWidth, imgHeight);
        yPosition += imgHeight + 10;
      } catch (err) {
        console.warn(`Failed to add chart image: ${chart.title}`, err);
        yPosition += 10;
      }
    }

    // Save the PDF
    pdf.save(`${fileName}-${new Date().toISOString().split('T')[0]}.pdf`);
    console.log('✅ PDF report downloaded successfully');
  } catch (error) {
    console.error('Error downloading PDF:', error);
    alert('Failed to generate PDF. Please try again.');
  }
};

/**
 * Downloads chart data as CSV
 * @param {Array} data - Array of data objects
 * @param {string} fileName - Name of the CSV file (without extension)
 */
export const downloadChartDataAsCSV = (data, fileName = 'analytics-data') => {
  try {
    if (!Array.isArray(data) || data.length === 0) {
      console.warn('No data to download');
      return;
    }

    // Get headers from first object
    const headers = Object.keys(data[0]);
    
    // Create CSV content
    let csv = headers.join(',') + '\n';
    data.forEach(row => {
      csv += headers.map(header => {
        const value = row[header];
        // Handle values with commas or quotes
        if (typeof value === 'string' && (value.includes(',') || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`;
        }
        return value;
      }).join(',') + '\n';
    });

    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${fileName}-${new Date().toISOString().split('T')[0]}.csv`);
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    URL.revokeObjectURL(url);
    console.log(`✅ Data downloaded as CSV`);
  } catch (error) {
    console.error('Error downloading CSV:', error);
    alert('Failed to download data. Please try again.');
  }
};
