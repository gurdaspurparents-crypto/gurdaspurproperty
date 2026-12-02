/**
 * Shared Excel (.csv with UTF-8 BOM) export utility for Gurdaspur Property.
 * Exports all field surveys, website leads/submissions, and live properties into a single Excel-ready file.
 */

function csvEscape(value, preserveDigits = false) {
  if (value === null || value === undefined) return '""';
  const str = String(value).replace(/\r?\n/g, ' ').trim();
  if (!str) return '""';
  if (preserveDigits && /^[0-9+\-\s()]{8,}$/.test(str)) {
    return `"=""${str.replace(/"/g, '""')}"""`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

function formatDocs(docs) {
  if (!docs || typeof docs !== 'object') return {};
  return {
    registry: docs.registry || '',
    ownershipProof: docs.ownershipProof || '',
    approvedMap: docs.approvedMap || '',
    noc: docs.noc || '',
    propertyTax: docs.propertyTax || '',
    electricityConnection: docs.electricityConnection || '',
    bankLoan: docs.bankLoan || '',
    legalDispute: docs.legalDispute || ''
  };
}

export function exportAllDataToExcel({ leads = [], properties = [], fileNamePrefix = 'GurdaspurProperty_AllData' }) {
  const headers = [
    'ID',
    'Record Type',
    'Status',
    'Date / Time',
    'Agent / Surveyor Name',
    'Agent Phone',
    'Owner / Client Name',
    'Owner Phone',
    'Alternate Phone',
    'Owner Role',
    'Purpose',
    'Category',
    'Property Title',
    'Locality',
    'Sub-Area / Landmark',
    'Exact Address / House No.',
    'Price / Demand (INR)',
    'Price Display',
    'Negotiable',
    'Size',
    'Unit',
    'Sq. Ft.',
    'Front Width',
    'Depth',
    'Dimensions',
    'Covered Area (Sq.Ft)',
    'Open Area (Sq.Ft)',
    'Bedrooms',
    'Bathrooms',
    'Kitchen',
    'Drawing Room',
    'Dining Room',
    'Floors',
    'Floor Number',
    'Parking',
    'Furnishing Status',
    'Balcony',
    'Terrace',
    'Lift',
    'Condition',
    'Road Width',
    'Facing',
    'Corner Property',
    'Gated Society',
    'Water Supply',
    'Electricity',
    'Sewerage',
    'Boundary Wall',
    'Nearby Facilities',
    'Registry',
    'Ownership / Fard',
    'Approved Map',
    'NOC',
    'Property Tax',
    'Electricity Connection',
    'Bank Loan',
    'Legal Dispute Clear',
    'Security Deposit',
    'Tenant Preference',
    'Available From',
    'Google Maps GPS Link',
    'Video Link',
    'Photos Count',
    'Notes / Description'
  ];

  const rows = [];

  for (const item of leads) {
    if (!item) continue;
    const isSurvey = item.isSurvey || item.type === 'field_survey';
    const recordType = isSurvey
      ? 'Field Survey (Agent)'
      : item.type === 'inquiry'
      ? 'Buyer Inquiry'
      : 'Website Lead / Seller';
    const statusLabel = item.surveyStatus === 'approved' || item.status === 'approved'
      ? 'Approved / Live'
      : 'Pending Approval';
    const docs = formatDocs(item.documents);
    const facilities = Array.isArray(item.nearbyFacilities) ? item.nearbyFacilities.join(', ') : (item.nearbyFacilities || '');
    const photosCount = Array.isArray(item.images) ? item.images.length : 0;

    rows.push([
      csvEscape(item.id),
      csvEscape(recordType),
      csvEscape(statusLabel),
      csvEscape(item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN') : ''),
      csvEscape(item.surveyorName || ''),
      csvEscape(item.surveyorPhone || '', true),
      csvEscape(item.name || ''),
      csvEscape(item.phone || '', true),
      csvEscape(item.alternatePhone || '', true),
      csvEscape(item.ownerRole || ''),
      csvEscape(item.purpose || ''),
      csvEscape(item.category || ''),
      csvEscape(item.title || item.propertyTitle || ''),
      csvEscape(item.locality || item.location || ''),
      csvEscape(item.subArea || ''),
      csvEscape(item.exactLocation || ''),
      csvEscape(item.price || ''),
      csvEscape(item.price ? `₹${Number(item.price).toLocaleString('en-IN')}` : ''),
      csvEscape(item.isNegotiable === false ? 'Fixed' : 'Negotiable'),
      csvEscape(item.size || ''),
      csvEscape(item.unit || ''),
      csvEscape(item.sqft || ''),
      csvEscape(item.frontWidth || ''),
      csvEscape(item.depth || ''),
      csvEscape(item.dimensions || ''),
      csvEscape(item.coveredArea || ''),
      csvEscape(item.openArea || ''),
      csvEscape(item.bedrooms || ''),
      csvEscape(item.bathrooms || ''),
      csvEscape(item.kitchen || item.kitchenWashroom || ''),
      csvEscape(item.drawingRoom || ''),
      csvEscape(item.diningRoom || ''),
      csvEscape(item.floors || ''),
      csvEscape(item.floorNumber || ''),
      csvEscape(item.parking || ''),
      csvEscape(item.furnishingStatus || ''),
      csvEscape(item.balcony || ''),
      csvEscape(item.terrace || ''),
      csvEscape(item.lift || ''),
      csvEscape(item.propertyCondition || ''),
      csvEscape(item.roadWidth || ''),
      csvEscape(item.facing || ''),
      csvEscape(item.isCorner ? 'Yes' : 'No'),
      csvEscape(item.gatedSociety ? 'Yes' : 'No'),
      csvEscape(item.waterSupply || ''),
      csvEscape(item.electricity || item.electricityMeter || ''),
      csvEscape(item.sewerage || ''),
      csvEscape(item.boundaryWall || ''),
      csvEscape(facilities),
      csvEscape(docs.registry || item.registryStatus || ''),
      csvEscape(docs.ownershipProof),
      csvEscape(docs.approvedMap),
      csvEscape(docs.noc),
      csvEscape(docs.propertyTax),
      csvEscape(docs.electricityConnection),
      csvEscape(docs.bankLoan),
      csvEscape(docs.legalDispute),
      csvEscape(item.securityDeposit || ''),
      csvEscape(item.tenantPreference || ''),
      csvEscape(item.availableFrom || ''),
      csvEscape(item.googleMapsUrl || ''),
      csvEscape(item.videoUrl || (item.videoFile ? item.videoFile.name : '')),
      csvEscape(photosCount),
      csvEscape(item.notes || '')
    ]);
  }

  for (const prop of properties) {
    if (!prop) continue;
    const docs = formatDocs(prop.documents);
    const facilities = Array.isArray(prop.nearbyFacilities)
      ? prop.nearbyFacilities.join(', ')
      : Array.isArray(prop.amenities)
      ? prop.amenities.join(', ')
      : '';
    const photosCount = Array.isArray(prop.images) ? prop.images.length : (prop.imageUrl ? 1 : 0);

    rows.push([
      csvEscape(prop.id),
      csvEscape('Live Website Property'),
      csvEscape(prop.status || 'available'),
      csvEscape(prop.dateAdded || prop.updatedAt || ''),
      csvEscape(''),
      csvEscape(''),
      csvEscape('Admin / Published Listing'),
      csvEscape(''),
      csvEscape(''),
      csvEscape(prop.badge || ''),
      csvEscape(prop.purpose || ''),
      csvEscape(prop.category || ''),
      csvEscape(prop.title || ''),
      csvEscape(prop.location || ''),
      csvEscape(prop.cityArea || ''),
      csvEscape(''),
      csvEscape(prop.price || ''),
      csvEscape(prop.pricePerUnit || ''),
      csvEscape(''),
      csvEscape(prop.size || ''),
      csvEscape(prop.unit || ''),
      csvEscape(prop.sqft || ''),
      csvEscape(prop.frontWidth || ''),
      csvEscape(prop.depth || ''),
      csvEscape(prop.dimensions || ''),
      csvEscape(prop.coveredArea || ''),
      csvEscape(prop.openArea || ''),
      csvEscape(prop.bedrooms || ''),
      csvEscape(prop.bathrooms || ''),
      csvEscape(prop.kitchen || ''),
      csvEscape(prop.drawingRoom || ''),
      csvEscape(prop.diningRoom || ''),
      csvEscape(prop.floors || ''),
      csvEscape(prop.floorNumber || ''),
      csvEscape(prop.parking || ''),
      csvEscape(prop.furnishingStatus || ''),
      csvEscape(prop.balcony || ''),
      csvEscape(prop.terrace || ''),
      csvEscape(prop.lift || ''),
      csvEscape(prop.propertyCondition || ''),
      csvEscape(prop.roadWidth || ''),
      csvEscape(prop.facing || ''),
      csvEscape(prop.isCorner ? 'Yes' : 'No'),
      csvEscape(prop.gatedSociety ? 'Yes' : 'No'),
      csvEscape(prop.waterSupply || ''),
      csvEscape(prop.electricity || ''),
      csvEscape(prop.sewerage || ''),
      csvEscape(prop.boundaryWall || ''),
      csvEscape(facilities),
      csvEscape(docs.registry),
      csvEscape(docs.ownershipProof),
      csvEscape(docs.approvedMap),
      csvEscape(docs.noc),
      csvEscape(docs.propertyTax),
      csvEscape(docs.electricityConnection),
      csvEscape(docs.bankLoan),
      csvEscape(docs.legalDispute),
      csvEscape(''),
      csvEscape(''),
      csvEscape(''),
      csvEscape(''),
      csvEscape(prop.videoUrl || ''),
      csvEscape(photosCount),
      csvEscape(prop.description || '')
    ]);
  }

  const csvContent = '\uFEFF' + [headers.map(h => csvEscape(h)).join(','), ...rows.map(r => r.join(','))].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateTag = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = `${fileNamePrefix}_${dateTag}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return { totalRows: rows.length, leadsCount: leads.length, propertiesCount: properties.length };
}
