import React, { useState, useEffect } from 'react';
import { 
  X, 
  Lock, 
  Unlock, 
  Plus, 
  Trash2, 
  Edit3, 
  Phone, 
  MessageCircle, 
  Settings, 
  Building2, 
  Users, 
  RefreshCcw, 
  CheckCircle2,
  Save,
  Tag,
  Camera,
  Video,
  Play,
  Film,
  ExternalLink,
  Upload,
  Image as ImageIcon,
  ClipboardCheck,
  QrCode,
  MapPin,
  BadgeCheck,
  AlertCircle,
  Clock,
  Sparkles,
  LogOut,
  Car,
  Zap,
  Droplets,
  Printer,
  UserCheck,
  Download,
  Shield,
  Ruler,
  FileText,
  FileCheck2,
  Smartphone,
  FileSpreadsheet,
  LayoutDashboard,
  Search,
  Share2
} from 'lucide-react';
import { 
  getLeads, 
  deleteLead, 
  updateLead,
  addLead,
  saveProperties, 
  markPropertyDeleted,
  saveSettings, 
  resetToDefault,
  syncCloudData,
  pushCloudData,
  reconcileApprovedLeads,
  getAdminSession,
  setAdminSession,
  clearAdminSession,
  getMediaItem,
  compressImageFileForWeb,
  uploadImageToCloudOrDataUrl,
  uploadVideoToCloud,
  formatPropertyAreaInfo,
  formatCitySuffix,
  hasNonGurdaspurCityName,
  computeSqftFromArea,
  formatIndianPriceLabel,
  sharePropertyOnWhatsApp,
  copyPropertyShareLink
} from '../utils/storage';
import { exportAllDataToExcel } from '../utils/excelExport';
import { GURDASPUR_LOCALITIES } from '../data/initialProperties';
import FieldSurveyPortal from './FieldSurveyPortal';
import ExecutiveIdCardKit from './ExecutiveIdCardKit';
import PropertyParametersSection from './PropertyParametersSection';
import PropertyDocumentsSection, { DOCUMENT_KEYS, STATUS_OPTIONS } from './PropertyDocumentsSection';
import PropertyMediaSection from './PropertyMediaSection';
import LocalitySelectInput from './LocalitySelectInput';
import ErrorBoundary from './ErrorBoundary';

export default function AdminModal({ 
  isOpen, 
  onClose, 
  properties, 
  setProperties, 
  settings, 
  setSettings 
}) {
  const [initialAdminSession] = useState(() => getAdminSession());
  const [isAuthenticated, setIsAuthenticated] = useState(Boolean(initialAdminSession?.authenticated));
  const [authRole, setAuthRole] = useState(initialAdminSession?.role || null); // 'admin' | 'surveyor'
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard'); // 'dashboard' | 'properties' | 'surveys' | 'leads' | 'id_cards' | 'settings'
  const [dashboardFilter, setDashboardFilter] = useState('all'); // 'all' | 'properties' | 'surveys' | 'leads' | 'pending'
  const [dashboardPurposeFilter, setDashboardPurposeFilter] = useState('all'); // 'all' | 'sale' | 'rent'
  const [dashboardCategoryFilter, setDashboardCategoryFilter] = useState('all'); // 'all' | 'commercial' | 'plot' | 'kothi' | 'room' | 'land'
  const [dashboardSearch, setDashboardSearch] = useState('');
  const [surveyFilter, setSurveyFilter] = useState('all'); // 'all' | 'pending' | 'approved'
  const [leadFilter, setLeadFilter] = useState('all'); // 'all' | 'pending' | 'approved'
  const [leads, setLeads] = useState([]);
  const [editingLeadId, setEditingLeadId] = useState(null);
  const [editLeadForm, setEditLeadForm] = useState(null);

  // Property Form State
  const [showPropertyForm, setShowPropertyForm] = useState(false);
  const [editingPropertyId, setEditingPropertyId] = useState(null);
  const [publishingLeadId, setPublishingLeadId] = useState(null);
  const [propForm, setPropForm] = useState({
    title: '',
    category: 'plot',
    purpose: 'buy',
    price: '',
    pricePerUnit: '',
    size: '',
    unit: 'Marla',
    sqft: '',
    frontWidth: '',
    depth: '',
    dimensions: '',
    coveredArea: '',
    openArea: '',
    bedrooms: '',
    bathrooms: '',
    kitchen: '',
    drawingRoom: '',
    diningRoom: '',
    floors: '',
    floorNumber: '',
    parking: '',
    furnishingStatus: '',
    balcony: '',
    terrace: '',
    lift: '',
    propertyCondition: '',
    waterSupply: '',
    electricity: '',
    sewerage: '',
    boundaryWall: '',
    gatedSociety: false,
    isCorner: false,
    documents: null,
    nearbyFacilities: [],
    location: 'Tibri Road',
    cityArea: '',
    ownerName: '',
    ownerPhone: '',
    privateAddress: '',
    surveyorName: '',
    surveyorPhone: '',
    description: '',
    amenities: '30 Ft Wide Road, Immediate Registry, Clear Mutation',
    imageUrl: '/images/properties/gurdaspur_plotted_colony.jpg',
    images: [],
    videoUrl: '',
    badge: 'Hot Deal',
    verified: true,
    facing: 'East'
  });

  // Settings Form State
  const [settingsForm, setSettingsForm] = useState({ ...settings });
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [hydratedVideos, setHydratedVideos] = useState({});
  const [isUploadingPropPhotos, setIsUploadingPropPhotos] = useState(false);
  const [isUploadingPropVideo, setIsUploadingPropVideo] = useState(false);
  const [propVideoProgress, setPropVideoProgress] = useState(0);
  const [isPublishingMissing, setIsPublishingMissing] = useState(false);

  // Quick Manual / Email Import State
  const [showImportModal, setShowImportModal] = useState(false);
  const [importForm, setImportForm] = useState({
    name: '',
    phone: '',
    locality: 'Batala Road',
    subArea: '',
    price: '',
    size: '10 Marla',
    category: 'residential',
    purpose: 'sell',
    surveyorName: 'Field Executive',
    notes: ''
  });

  const handleImportSubmission = async (e) => {
    e.preventDefault();
    if (!importForm.name.trim() || !importForm.phone.trim()) {
      alert("Please provide at least the owner/seller name and mobile number.");
      return;
    }
    const newSurvey = {
      ...importForm,
      name: importForm.name.trim(),
      phone: importForm.phone.trim(),
      subArea: importForm.subArea.trim(),
      price: importForm.price.trim(),
      notes: importForm.notes.trim(),
      isSurvey: true,
      type: 'field_survey',
      surveyStatus: 'pending_approval',
      title: `${importForm.size} ${importForm.category.toUpperCase()} in ${importForm.locality}`,
      createdAt: new Date().toISOString()
    };
    await addLead(newSurvey);
    setLeads(getLeads());
    setShowImportModal(false);
    setImportForm({
      name: '',
      phone: '',
      locality: 'Batala Road',
      subArea: '',
      price: '',
      size: '10 Marla',
      category: 'residential',
      purpose: 'sell',
      surveyorName: 'Field Executive',
      notes: ''
    });
    alert("✅ Submission successfully added to queue! You can now review and 1-click approve it.");
  };

  const performCloudSync = async (showNotification = false) => {
    setIsSyncingCloud(true);
    try {
      const { leads: syncedLeads, properties: syncedProps, syncOk } = await syncCloudData();
      if (syncedLeads) setLeads(syncedLeads);
      if (syncedProps && syncedProps.length > 0) setProperties(syncedProps);
      if (syncOk) {
        setLastSyncTime(new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }));
      }
      if (showNotification) {
        if (!syncOk) {
          alert("⚠️ Could not reach cloud server. Showing locally saved entries only. Please check your internet connection and retry.");
        } else {
          const surveyCount = (syncedLeads || []).filter(l => l.isSurvey || l.type === 'field_survey').length;
          alert(`✅ Cloud Sync Complete!\n\nField Surveys in Queue: ${surveyCount}\nTotal Properties: ${(syncedProps || properties).length}`);
        }
      }
    } catch (err) {
      console.warn("Cloud sync error in admin modal:", err);
      if (showNotification) alert("Cloud sync encountered a network issue. Please check your internet connection.");
    } finally {
      setIsSyncingCloud(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      const { leads: reconciled, changed } = reconcileApprovedLeads(getLeads(), properties);
      setLeads(reconciled);
      setSettingsForm({ ...settings });
      if (changed) {
        pushCloudData(reconciled, properties);
      }
      performCloudSync(false);

      // Auto-poll cloud every 10 seconds while admin panel is open
      const pollTimer = setInterval(() => {
        performCloudSync(false);
      }, 10000);

      return () => clearInterval(pollTimer);
    }
  }, [isOpen, settings]);

  // Restore locally saved walkthrough videos from IndexedDB when available on this device
  useEffect(() => {
    if (!isOpen || !leads.length) return;
    let active = true;
    (async () => {
      const updates = {};
      for (const l of leads) {
        if (l?.videoFile?.hasVideo && !l.videoFile.dataUrl && !hydratedVideos[l.id]) {
          const media = await getMediaItem(l.videoFile.mediaId || `${l.id}_video`);
          if (media?.dataUrl) {
            updates[l.id] = media.dataUrl;
          }
        }
      }
      if (active && Object.keys(updates).length > 0) {
        setHydratedVideos(prev => ({ ...prev, ...updates }));
      }
    })();
    return () => { active = false; };
  }, [isOpen, leads]);

  function findLinkedLeadForProperty(prop) {
    if (!prop) return null;
    const exactMatch = leads.find(
      (l) => l.id === prop.sourceLeadId || l.publishedPropertyId === prop.id
    );
    if (exactMatch) return exactMatch;
    if (prop.sourceLeadId) return null;

    return leads.find((l) => {
      if (l.publishedPropertyId && l.publishedPropertyId !== prop.id) return false;
      const pPrice = Number(prop.price) || 0;
      const lPrice = Number(l.price) || 0;
      const pLoc = (prop.location || '').trim().toLowerCase();
      const lLoc = (l.locality || '').trim().toLowerCase();
      const sameLoc = Boolean(pLoc && pLoc === lLoc);
      if (pPrice > 0 && pPrice === lPrice && sameLoc) {
        return true;
      }
      const sub = (l.subArea || '').trim().toLowerCase();
      const city = (prop.cityArea || '').trim().toLowerCase();
      if (sub.length >= 4 && city.includes(sub) && sameLoc) {
        if ((l.frontWidth && prop.frontWidth && l.frontWidth === prop.frontWidth) ||
            (l.category && prop.category && l.category.toLowerCase() === prop.category.toLowerCase())) {
          return true;
        }
      }
      return false;
    }) || null;
  }

  if (!isOpen) return null;

  const surveys = leads.filter(l => l.isSurvey || l.type === 'field_survey');
  const webLeads = leads.filter(l => !l.isSurvey && l.type !== 'field_survey');
  const pendingSurveysCount = surveys.filter(s => s.surveyStatus !== 'approved' && s.status !== 'approved').length;
  const pendingLeadsCount = webLeads.filter(l => l.surveyStatus !== 'approved' && l.status !== 'approved').length;

  const publishedLeadIdsSet = new Set();
  properties.forEach((p) => {
    if (p?.sourceLeadId) publishedLeadIdsSet.add(p.sourceLeadId);
    const linked = findLinkedLeadForProperty(p);
    if (linked?.id) publishedLeadIdsSet.add(linked.id);
  });
  leads.forEach((l) => {
    if (l?.publishedPropertyId && properties.some((p) => p.id === l.publishedPropertyId)) {
      publishedLeadIdsSet.add(l.id);
    }
  });
  const unpublishedApprovedLeads = leads.filter(
    (l) => (l.surveyStatus === 'approved' || l.status === 'approved') && !publishedLeadIdsSet.has(l.id)
  );

  const handleLogin = (e) => {
    e.preventDefault();
    const cleanInput = pinInput.trim();
    if (cleanInput === '4051#' || cleanInput === settings.adminPin) {
      setAdminSession('admin');
      setIsAuthenticated(true);
      setAuthRole('admin');
      setActiveTab('dashboard');
      setPinError(false);
    } else if (cleanInput === '2026#' || cleanInput === (settings.surveyorPin || '2026#')) {
      setAdminSession('surveyor');
      setIsAuthenticated(true);
      setAuthRole('surveyor');
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const handleDeleteProperty = (id) => {
    if (window.confirm("Are you sure you want to delete this property?")) {
      markPropertyDeleted(id);
      const updated = properties.filter(p => p.id !== id);
      setProperties(updated);
      saveProperties(updated);
    }
  };

  const handleToggleStatus = (id) => {
    const updated = properties.map(p => {
      if (p.id === id) {
        const nextStatus = p.status === 'available' ? 'token_paid' : p.status === 'token_paid' ? 'sold' : 'available';
        return { ...p, status: nextStatus };
      }
      return p;
    });
    setProperties(updated);
    saveProperties(updated);
  };

  const handleOpenAddPropertyForm = () => {
    setActiveTab('properties');
    setEditingPropertyId(null);
    setPublishingLeadId(null);
    setPropForm({
      title: '',
      category: 'plot',
      purpose: 'buy',
      price: '',
      pricePerUnit: '',
      size: '',
      unit: 'Marla',
      sqft: '',
      frontWidth: '',
      depth: '',
      dimensions: '',
      roadWidth: '',
      location: 'Tibri Road',
      cityArea: '',
      ownerName: '',
      ownerPhone: '',
      privateAddress: '',
      surveyorName: '',
      surveyorPhone: '',
      description: '',
      amenities: '30 Ft Wide Road, Immediate Registry, Clear Mutation',
      imageUrl: '/images/properties/gurdaspur_plotted_colony.jpg',
      images: [],
      videoUrl: '',
      badge: 'Hot Deal',
      verified: true,
      facing: 'East'
    });
    setShowPropertyForm(true);
  };

  const handleEditClick = (prop) => {
    setActiveTab('properties');
    setEditingPropertyId(prop.id);
    setPublishingLeadId(null);
    const linkedLead = findLinkedLeadForProperty(prop);
    const areaInfo = formatPropertyAreaInfo(prop);
    const isNonRoom = ['plot', 'commercial', 'kothi', 'land'].includes((prop.category || '').toLowerCase()) ||
      /shop|plot|kothi|sco/i.test(prop.title || '');
    const hasStaleRoom = /room\s*set/i.test(String(prop.size || '')) || /room\s*set/i.test(String(prop.unit || ''));
    const cleanSize = (isNonRoom && hasStaleRoom)
      ? (areaInfo.sqftValue > 0 ? String(areaInfo.sqftValue) : '')
      : (prop.size || '');
    const cleanUnit = (isNonRoom && (!prop.unit || hasStaleRoom))
      ? (hasStaleRoom && areaInfo.sqftValue > 0 ? 'Sq. Ft.' : prop.category === 'commercial' || /shop|sco/i.test(prop.title || '') ? 'Sq. Ft.' : prop.category === 'land' ? 'Kanal' : 'Marla')
      : (prop.unit || 'Marla');
    const cleanLocation = (!prop.location || prop.location === 'All Localities') ? 'Tibri Road' : prop.location;

    setPropForm({
      title: prop.title,
      category: prop.category,
      purpose: prop.purpose,
      price: prop.price,
      pricePerUnit: prop.pricePerUnit || formatIndianPriceLabel(prop.price, prop.purpose),
      size: cleanSize,
      unit: cleanUnit,
      sqft: areaInfo.sqftValue || prop.sqft || '',
      frontWidth: prop.frontWidth || '',
      depth: prop.depth || '',
      dimensions: prop.dimensions || '',
      coveredArea: prop.coveredArea || '',
      openArea: prop.openArea || '',
      bedrooms: prop.bedrooms || '',
      bathrooms: prop.bathrooms || '',
      kitchen: prop.kitchen || '',
      drawingRoom: prop.drawingRoom || '',
      diningRoom: prop.diningRoom || '',
      floors: prop.floors || '',
      floorNumber: prop.floorNumber || '',
      parking: prop.parking || '',
      furnishingStatus: prop.furnishingStatus || '',
      balcony: prop.balcony || '',
      terrace: prop.terrace || '',
      lift: prop.lift || '',
      propertyCondition: prop.propertyCondition || '',
      waterSupply: prop.waterSupply || '',
      electricity: prop.electricity || '',
      sewerage: prop.sewerage || '',
      boundaryWall: prop.boundaryWall || '',
      gatedSociety: !!prop.gatedSociety,
      isCorner: !!prop.isCorner,
      documents: prop.documents || null,
      nearbyFacilities: prop.nearbyFacilities || [],
      location: cleanLocation,
      cityArea: prop.cityArea || '',
      ownerName: prop.ownerName || linkedLead?.name || '',
      ownerPhone: prop.ownerPhone || linkedLead?.phone || '',
      privateAddress: prop.privateAddress || linkedLead?.exactLocation || '',
      surveyorName: prop.surveyorName || linkedLead?.surveyorName || '',
      surveyorPhone: prop.surveyorPhone || linkedLead?.surveyorPhone || '',
      description: prop.description,
      amenities: prop.amenities?.join(', ') || '',
      imageUrl: (typeof prop.images?.[0] === 'string' ? prop.images[0] : (prop.images?.[0]?.url || prop.images?.[0]?.dataUrl)) || prop.imageUrl || '',
      images: (prop.images && prop.images.length > 0) ? prop.images : (prop.imageUrl ? [prop.imageUrl] : []),
      videoUrl: prop.videoUrl || '',
      badge: prop.badge || 'Hot Deal',
      verified: prop.verified !== false,
      facing: prop.facing || 'East'
    });
    setShowPropertyForm(true);
  };

  const handleConvertLeadToProperty = (lead) => {
    setActiveTab('properties');
    setEditingPropertyId(null);
    setPublishingLeadId(lead.id);
    const sizeNumber = lead.size ? lead.size.split(' ')[0] : '10';
    const unitName = lead.size && lead.size.includes('Kanal') ? 'Kanal' : 'Marla';
    const priceNum = parseFloat(lead.price) || 0;
    
    const leadImages = (lead.images && lead.images.length > 0) ? lead.images : [];
    const defaultCover = lead.category === 'kothi' 
      ? '/images/properties/gurdaspur_real_kothi.jpg'
      : lead.category === 'commercial'
      ? '/images/properties/gurdaspur_commercial_sco.jpg'
      : lead.category === 'land'
      ? '/images/properties/punjab_tubewell_farm.jpg'
      : '/images/properties/gurdaspur_plotted_colony.jpg';

    setPropForm({
      title: lead.title || `${lead.size || '10 Marla'} ${lead.category === 'plot' ? 'Residential Plot' : lead.category === 'kothi' ? 'Modern Kothi' : lead.category === 'commercial' ? 'Commercial Space' : 'Land'} at ${lead.subArea || lead.locality || 'Gurdaspur'}`,
      category: lead.category || 'plot',
      purpose: lead.purpose || 'buy',
      price: priceNum,
      pricePerUnit: priceNum >= 10000000 ? `₹${(priceNum / 10000000).toFixed(2)} Cr` : `₹${(priceNum / 100000).toFixed(2)} Lakh`,
      size: sizeNumber,
      unit: unitName,
      sqft: (parseFloat(sizeNumber) || 10) * (unitName === 'Marla' ? 225 : 5445),
      frontWidth: lead.frontWidth || '',
      depth: lead.depth || '',
      dimensions: lead.dimensions || '',
      coveredArea: lead.coveredArea || '',
      openArea: lead.openArea || '',
      bedrooms: lead.bedrooms || '',
      bathrooms: lead.bathrooms || '',
      kitchen: lead.kitchen || '',
      drawingRoom: lead.drawingRoom || '',
      diningRoom: lead.diningRoom || '',
      floors: lead.floors || '',
      floorNumber: lead.floorNumber || '',
      parking: lead.parking || '',
      furnishingStatus: lead.furnishingStatus || '',
      balcony: lead.balcony || '',
      terrace: lead.terrace || '',
      lift: lead.lift || '',
      propertyCondition: lead.propertyCondition || '',
      waterSupply: lead.waterSupply || '',
      electricity: lead.electricity || '',
      sewerage: lead.sewerage || '',
      boundaryWall: lead.boundaryWall || '',
      gatedSociety: !!lead.gatedSociety,
      isCorner: !!lead.isCorner,
      documents: lead.documents || null,
      nearbyFacilities: lead.nearbyFacilities || [],
      subArea: lead.subArea || '',
      location: lead.locality || 'Tibri Road',
      cityArea: lead.subArea ? `${lead.subArea} • ${lead.locality}, Gurdaspur` : `Near ${lead.locality}, Gurdaspur`,
      ownerName: lead.name || '',
      ownerPhone: lead.phone || '',
      privateAddress: lead.exactLocation || '',
      surveyorName: lead.surveyorName || '',
      surveyorPhone: lead.surveyorPhone || '',
      description: lead.notes || `${lead.subArea ? `Location / Landmark: ${lead.subArea} • Side Area: ${lead.locality || 'Gurdaspur'}, Gurdaspur. ` : ''}Prime verified ${lead.category || 'property'} available on direct deal. Road width: ${lead.roadWidth || '30 Feet'}. Clear government registry with authenticated mutation (Inteqaal). Direct deals handled via Travelx Gurdaspur Property Consultants.`,
      amenities: `${lead.roadWidth || '30 Ft Road'}, Immediate Registry, 100% Clear Mutation (Inteqaal), Verified Title`,
      imageUrl: leadImages.length > 0 ? (typeof leadImages[0] === 'string' ? leadImages[0] : (leadImages[0]?.url || leadImages[0]?.dataUrl || defaultCover)) : defaultCover,
      images: leadImages.length > 0 ? leadImages.map(img => (typeof img === 'string' ? img : (img?.url || img?.dataUrl || ''))).filter(Boolean) : [defaultCover],
      videoUrl: lead.videoUrl || lead.videoFile?.url || '',
      badge: 'Direct Listing',
      verified: true,
      facing: lead.facing || 'East'
    });
    setShowPropertyForm(true);
  };

  const buildPropertyFromLead = (survey, usedIdsSet = new Set(), isCustomerSubmission = false) => {
    const priceNum = parseFloat(survey.price) || 0;
    const isRent = survey.purpose === 'rent';
    const cat = survey.category || (isCustomerSubmission ? 'plot' : 'room');
    const resolvedUnit = cat === 'room'
      ? (survey.unit || 'Room Set')
      : (survey.unit && survey.unit !== 'Room Set'
        ? survey.unit
        : (cat === 'commercial' ? 'Sq. Ft.' : cat === 'land' ? 'Kanal' : 'Marla'));

    const rawSize = survey.size || '';
    const isStaleRoomDefault = cat !== 'room' && /room set/i.test(rawSize);
    const sizeStr = (!rawSize || isStaleRoomDefault)
      ? (cat === 'room' ? '1 Room Set' : cat === 'commercial' ? (survey.coveredArea || '250') : cat === 'land' ? '2' : '10')
      : rawSize;

    const sizeHasUnit = /marla|mrle|marle|marlay|kanal|gaj|acre|sq|room|bhk|yard|ft/i.test(String(sizeStr));
    const displaySize = sizeHasUnit ? String(sizeStr).replace(/\bmrle\b|\bmarle\b|\bmarlay\b/gi, 'Marla') : `${sizeStr} ${resolvedUnit}`.trim();
    const numericSize = parseFloat(sizeStr) || 0;
    const areaDerivedSqft = computeSqftFromArea(sizeStr, resolvedUnit, survey.frontWidth, survey.depth);
    const rawCovered = parseFloat(survey.coveredArea) || 0;
    const isStaleCovered = rawCovered === 2250 && areaDerivedSqft > 0 && areaDerivedSqft !== 2250;
    const computedSqft = (!isStaleCovered && rawCovered > 0)
      ? rawCovered
      : (areaDerivedSqft || Number(survey.sqft) || (cat === 'room' ? 375 : 2250));

    let newId = `GP-${Math.floor(100 + Math.random() * 900)}`;
    while (usedIdsSet.has(newId) || properties.some(p => p.id === newId)) {
      newId = `GP-${Math.floor(100 + Math.random() * 900)}`;
    }
    usedIdsSet.add(newId);

    const defaultCover = cat === 'room' || cat === 'kothi'
      ? '/images/properties/gurdaspur_real_kothi.jpg'
      : cat === 'commercial'
      ? '/images/properties/gurdaspur_commercial_sco.jpg'
      : cat === 'land'
      ? '/images/properties/punjab_tubewell_farm.jpg'
      : '/images/properties/gurdaspur_plotted_colony.jpg';

    const validImages = (survey.images || [])
      .map(img => (typeof img === 'string' ? img : (img?.url || img?.dataUrl || '')))
      .filter(Boolean);
    const images = validImages.length > 0 ? validImages : [defaultCover];

    const catLabel = cat === 'commercial' ? 'Commercial Shop / SCO' : cat === 'plot' ? 'Residential Plot' : cat === 'kothi' ? 'Kothi / House' : cat === 'land' ? 'Agricultural Land' : 'Room Set';
    const primaryPlace = survey.subArea || survey.locality || 'Gurdaspur';
    const propTitle = (survey.title && !isStaleRoomDefault && !/room set/i.test(cat !== 'room' ? survey.title : ''))
      ? survey.title
      : `${displaySize} ${catLabel} for ${isRent ? 'Rent' : 'Sale'} at ${primaryPlace}`;

    const hasExternalCityInSub = hasNonGurdaspurCityName(survey.subArea);
    const cleanLocality = String(survey.locality || '').trim();
    const sideAreaLabel = cleanLocality
      ? formatCitySuffix(cleanLocality)
      : (hasExternalCityInSub ? '' : 'Gurdaspur');
    let desc = survey.subArea
      ? `Location / Landmark: ${survey.subArea}${sideAreaLabel ? ` • Side Area: ${sideAreaLabel}` : ''}. ${propTitle} available for ${isRent ? 'immediate rent' : 'direct sale'}. `
      : `${propTitle} available for ${isRent ? 'immediate rent' : 'direct sale'} in ${sideAreaLabel || 'Gurdaspur'}. `;
    if (isRent) {
      if (survey.electricityMeter) desc += `Electricity: ${survey.electricityMeter}. `;
      if (survey.waterSupply) desc += `Water Supply: ${survey.waterSupply}. `;
      if (survey.parking) desc += `Parking: ${survey.parking}. `;
      if (survey.tenantPreference) desc += `Preferred Tenant: ${survey.tenantPreference}. `;
      if (survey.securityDeposit) desc += `Security Deposit: ${survey.securityDeposit}. `;
    }
    if (survey.notes) desc += `${survey.notes}. `;
    desc += isCustomerSubmission
      ? `Clear title verified with Punjab revenue records. Direct deals handled via Travelx Gurdaspur Property Consultants.`
      : `Verified on-site visit by Gurdaspur Property field team. Direct deal, zero hidden brokerage.`;

    const amenities = survey.amenities
      ? (Array.isArray(survey.amenities) ? survey.amenities : String(survey.amenities).split(',').map(a => a.trim()).filter(Boolean))
      : [
          survey.parking || 'Parking Available',
          survey.waterSupply || 'Water Supply',
          survey.electricityMeter || 'Electricity Connection',
          'Verified Physical GPS Visit',
          'Direct Landlord Deal'
        ].filter(Boolean);

    const nowIso = new Date().toISOString();
    return {
      id: newId,
      title: propTitle,
      category: cat,
      purpose: isRent ? 'rent' : 'buy',
      price: priceNum,
      pricePerUnit: isRent
        ? `₹${priceNum.toLocaleString('en-IN')}/month`
        : (priceNum >= 10000000 ? `₹${(priceNum / 10000000).toFixed(2)} Cr` : `₹${(priceNum / 100000).toFixed(2)} Lakh`),
      size: sizeStr,
      unit: resolvedUnit,
      sqft: computedSqft,
      frontWidth: survey.frontWidth || '',
      depth: survey.depth || '',
      dimensions: survey.dimensions || '',
      coveredArea: survey.coveredArea || '',
      openArea: survey.openArea || '',
      bedrooms: survey.bedrooms || '',
      bathrooms: survey.bathrooms || '',
      kitchen: survey.kitchen || '',
      drawingRoom: survey.drawingRoom || '',
      diningRoom: survey.diningRoom || '',
      floors: survey.floors || '',
      floorNumber: survey.floorNumber || '',
      parking: survey.parking || '',
      furnishingStatus: survey.furnishingStatus || '',
      balcony: survey.balcony || '',
      terrace: survey.terrace || '',
      lift: survey.lift || '',
      propertyCondition: survey.propertyCondition || '',
      waterSupply: survey.waterSupply || '',
      electricity: survey.electricity || '',
      sewerage: survey.sewerage || '',
      boundaryWall: survey.boundaryWall || '',
      roadWidth: survey.roadWidth || '30 Feet Wide Road',
      isCorner: !!survey.isCorner,
      gatedSociety: !!survey.gatedSociety,
      documents: survey.documents || null,
      nearbyFacilities: survey.nearbyFacilities || [],
      subArea: survey.subArea || '',
      location: cleanLocality || (hasExternalCityInSub ? '' : 'Tibri Road'),
      cityArea: survey.subArea
        ? (sideAreaLabel ? `${survey.subArea} • ${sideAreaLabel}` : survey.subArea)
        : (sideAreaLabel || 'Gurdaspur'),
      ownerName: survey.name || '',
      ownerPhone: survey.phone || '',
      privateAddress: survey.exactLocation || '',
      surveyorName: survey.surveyorName || '',
      surveyorPhone: survey.surveyorPhone || '',
      description: desc,
      amenities,
      imageUrl: images[0],
      images,
      videoUrl: survey.videoUrl || survey.videoFile?.url || '',
      badge: isCustomerSubmission ? 'Owner Verified' : 'Field Verified',
      verified: true,
      facing: survey.facing || 'East',
      status: 'available',
      sourceLeadId: survey.id,
      dateAdded: nowIso.split('T')[0],
      updatedAt: nowIso
    };
  };

  const handleApproveSurveyLead = async (survey) => {
    const newProp = buildPropertyFromLead(survey, new Set(), false);
    const updatedLeads = updateLead(survey.id, { surveyStatus: 'approved', status: 'approved', publishedPropertyId: newProp.id }, true);
    setLeads(updatedLeads);

    const updatedProps = [newProp, ...properties];
    setProperties(updatedProps);
    await saveProperties(updatedProps, true);
    const res = await pushCloudData(updatedLeads, updatedProps);

    alert(
      res?.success
        ? `✅ Survey Published Live!\n\nListing ID: ${newProp.id}\n"${newProp.title}" is now LIVE on www.gurdaspurproperty.in!`
        : `✅ Saved locally (${newProp.id}). Click 'Sync Cloud' if offline.`
    );
  };

  const handleApproveCustomerSubmission = async (lead) => {
    const newProp = buildPropertyFromLead(lead, new Set(), true);
    const updatedLeads = updateLead(lead.id, { surveyStatus: 'approved', status: 'approved', publishedPropertyId: newProp.id }, true);
    setLeads(updatedLeads);

    const updatedProps = [newProp, ...properties];
    setProperties(updatedProps);
    await saveProperties(updatedProps, true);
    const res = await pushCloudData(updatedLeads, updatedProps);

    alert(
      res?.success
        ? `✅ Customer Property Published Live!\n\nListing ID: ${newProp.id}\n"${newProp.title}" is now LIVE on www.gurdaspurproperty.in!`
        : `✅ Saved locally (${newProp.id}). Click 'Sync Cloud' if offline.`
    );
  };

  const handlePublishAllApprovedMissing = async (missingList) => {
    if (!Array.isArray(missingList) || missingList.length === 0) return;
    setIsPublishingMissing(true);
    try {
      const usedIds = new Set();
      const newProps = [];
      let workingLeads = getLeads();
      const nowIso = new Date().toISOString();

      for (const item of missingList) {
        const isCustomer = !item.isSurvey && item.type !== 'field_survey';
        const prop = buildPropertyFromLead(item, usedIds, isCustomer);
        newProps.push(prop);
        workingLeads = workingLeads.map((l) =>
          l.id === item.id
            ? { ...l, surveyStatus: 'approved', status: 'approved', publishedPropertyId: prop.id, updatedAt: nowIso }
            : l
        );
      }

      localStorage.setItem('gp_seller_leads_v1', JSON.stringify(workingLeads));
      setLeads(workingLeads);

      const updatedProps = [...newProps, ...properties];
      setProperties(updatedProps);
      await saveProperties(updatedProps, true);
      const syncRes = await pushCloudData(workingLeads, updatedProps);

      if (syncRes?.success) {
        alert(`✅ ${newProps.length} Properties Website par Publish aur Cloud Sync ho gayi hain!\n\nTotal Live Website Listings: ${updatedProps.length}`);
      } else {
        alert(`⚠️ ${newProps.length} properties locally publish hui hain; online hone par 'Sync Cloud' dabaein.`);
      }
    } finally {
      setIsPublishingMissing(false);
    }
  };

  const handleMarkLeadApprovedOnly = async (lead) => {
    if (!window.confirm(`Kya aap "${lead.title || lead.size || lead.id}" ko bina Website par post kiye sirf Pending list se hatana chahte hain?\n\n(Agar aap isse Website par dikhana chahte hain to Cancel dabakar "Approve & Publish Live" click karein.)`)) {
      return;
    }
    const updatedLeads = updateLead(lead.id, { surveyStatus: 'approved', status: 'approved' }, true);
    setLeads(updatedLeads);
    const syncRes = await pushCloudData(updatedLeads, properties);
    if (syncRes?.success) {
      alert(`✅ Marked "${lead.title || lead.size || lead.id}" as Approved (not published to website).`);
    } else {
      alert("⚠️ Marked approved locally; click 'Sync Cloud Surveys' when online.");
    }
  };

  const handleConvertSurveyToForm = (survey) => {
    setActiveTab('properties');
    setEditingPropertyId(null);
    setPublishingLeadId(survey.id);
    const isRent = survey.purpose === 'rent';
    const priceNum = parseFloat(survey.price) || 0;
    const sizeStr = survey.size || (survey.category === 'room' ? '1 Room Set' : '10 Marla');

    const defaultCover = survey.category === 'room'
      ? '/images/properties/gurdaspur_real_kothi.jpg'
      : survey.category === 'kothi'
      ? '/images/properties/gurdaspur_real_kothi.jpg'
      : survey.category === 'commercial'
      ? '/images/properties/gurdaspur_commercial_sco.jpg'
      : survey.category === 'land'
      ? '/images/properties/punjab_tubewell_farm.jpg'
      : '/images/properties/gurdaspur_plotted_colony.jpg';

    const validSurveyImages = (survey.images || [])
      .map(img => (typeof img === 'string' ? img : (img?.url || img?.dataUrl || '')))
      .filter(Boolean);
    const images = validSurveyImages.length > 0 ? validSurveyImages : [defaultCover];

    let desc = `${sizeStr} available for ${isRent ? 'immediate rent' : 'sale'} in ${survey.locality}, Gurdaspur. `;
    if (survey.subArea) desc += `Near ${survey.subArea}. `;
    if (isRent) {
      if (survey.electricityMeter) desc += `Electricity: ${survey.electricityMeter}. `;
      if (survey.waterSupply) desc += `Water Supply: ${survey.waterSupply}. `;
      if (survey.parking) desc += `Parking: ${survey.parking}. `;
      if (survey.tenantPreference) desc += `Preferred Tenant: ${survey.tenantPreference}. `;
    }
    if (survey.notes) desc += `${survey.notes}. `;

    setPropForm({
      title: survey.title || `${sizeStr} for ${isRent ? 'Rent' : 'Sale'} in ${survey.locality}`,
      category: survey.category || 'room',
      purpose: isRent ? 'rent' : 'buy',
      price: priceNum,
      pricePerUnit: isRent
        ? `₹${priceNum.toLocaleString('en-IN')}/month`
        : (priceNum >= 10000000 ? `₹${(priceNum / 10000000).toFixed(2)} Cr` : `₹${(priceNum / 100000).toFixed(2)} Lakh`),
      size: survey.size || sizeStr,
      unit: survey.unit || (survey.category === 'room' ? 'Room Set' : 'Marla'),
      sqft: survey.sqft || (survey.category === 'room' ? 250 : 2250),
      frontWidth: survey.frontWidth || '',
      depth: survey.depth || '',
      dimensions: survey.dimensions || '',
      coveredArea: survey.coveredArea || '',
      openArea: survey.openArea || '',
      bedrooms: survey.bedrooms || '',
      bathrooms: survey.bathrooms || '',
      kitchen: survey.kitchen || '',
      drawingRoom: survey.drawingRoom || '',
      diningRoom: survey.diningRoom || '',
      floors: survey.floors || '',
      floorNumber: survey.floorNumber || '',
      parking: survey.parking || '',
      furnishingStatus: survey.furnishingStatus || '',
      balcony: survey.balcony || '',
      terrace: survey.terrace || '',
      lift: survey.lift || '',
      propertyCondition: survey.propertyCondition || '',
      waterSupply: survey.waterSupply || '',
      electricity: survey.electricity || '',
      sewerage: survey.sewerage || '',
      boundaryWall: survey.boundaryWall || '',
      gatedSociety: !!survey.gatedSociety,
      isCorner: !!survey.isCorner,
      documents: survey.documents || null,
      nearbyFacilities: survey.nearbyFacilities || [],
      location: survey.locality || 'Tibri Road',
      cityArea: survey.subArea ? `${survey.subArea}, ${survey.locality}, Gurdaspur` : `${survey.locality}, Gurdaspur`,
      ownerName: survey.name || '',
      ownerPhone: survey.phone || '',
      privateAddress: survey.exactLocation || '',
      surveyorName: survey.surveyorName || '',
      surveyorPhone: survey.surveyorPhone || '',
      description: desc,
      amenities: `${survey.parking || 'Parking'}, ${survey.electricityMeter || 'Sub-Meter'}, Physical GPS Verified Visit, Direct Landlord Deal`,
      imageUrl: images[0],
      images: images,
      videoUrl: survey.videoUrl || survey.videoFile?.url || '',
      badge: 'Field Verified',
      verified: true,
      facing: survey.facing || 'East'
    });
    setShowPropertyForm(true);
  };

  const handleSaveProperty = async (e) => {
    e.preventDefault();
    const amenitiesArray = propForm.amenities.split(',').map(a => a.trim()).filter(Boolean);
    const numericPrice = parseFloat(propForm.price) || 0;
    const isNonRoom = ['plot', 'commercial', 'kothi', 'land'].includes((propForm.category || '').toLowerCase());
    const finalUnit = (isNonRoom && (!propForm.unit || /room\s*set/i.test(propForm.unit)))
      ? (propForm.category === 'commercial' ? 'Sq. Ft.' : propForm.category === 'land' ? 'Kanal' : 'Marla')
      : (propForm.unit || 'Marla');
    const parsedSizeNum = parseFloat(propForm.size);
    const finalSize = !isNaN(parsedSizeNum) && parsedSizeNum > 0 ? parsedSizeNum : (propForm.size || (finalUnit === 'Sq. Ft.' ? '250' : '10'));
    const numericSqft = parseFloat(propForm.sqft) || computeSqftFromArea(finalSize, finalUnit, propForm.frontWidth, propForm.depth) || 0;
    const syncedPriceLabel = formatIndianPriceLabel(numericPrice, propForm.purpose) || propForm.pricePerUnit || '';
    let resolvedImages = (propForm.images && propForm.images.length > 0 ? propForm.images : [propForm.imageUrl])
      .map(img => (typeof img === 'string' ? img : (img?.url || img?.dataUrl || '')))
      .filter(Boolean);

    if (propForm.imageUrl && !propForm.imageUrl.startsWith('/images/properties/') && resolvedImages[0] !== propForm.imageUrl) {
      resolvedImages = [propForm.imageUrl, ...resolvedImages.filter(i => i !== propForm.imageUrl)];
    }
    const finalImageUrl = resolvedImages[0] || propForm.imageUrl || '/images/properties/gurdaspur_plotted_colony.jpg';

    const nowIso = new Date().toISOString();
    let updated;
    if (editingPropertyId) {
      updated = properties.map(p => {
        if (p.id === editingPropertyId) {
          return {
            ...p,
            ...propForm,
            price: numericPrice,
            pricePerUnit: syncedPriceLabel,
            size: finalSize,
            unit: finalUnit,
            sqft: numericSqft,
            amenities: amenitiesArray,
            imageUrl: finalImageUrl,
            images: resolvedImages.length > 0 ? resolvedImages : [finalImageUrl],
            videoUrl: propForm.videoUrl || '',
            updatedAt: nowIso
          };
        }
        return p;
      });
    } else {
      const newId = `GP-${Math.floor(100 + Math.random() * 900)}`;
      const newProp = {
        id: newId,
        ...propForm,
        price: numericPrice,
        pricePerUnit: syncedPriceLabel,
        size: finalSize,
        unit: finalUnit,
        sqft: numericSqft,
        amenities: amenitiesArray,
        imageUrl: finalImageUrl,
        images: resolvedImages.length > 0 ? resolvedImages : [finalImageUrl],
        videoUrl: propForm.videoUrl || '',
        status: 'available',
        ...(publishingLeadId ? { sourceLeadId: publishingLeadId } : {}),
        dateAdded: nowIso.split('T')[0],
        updatedAt: nowIso
      };
      updated = [newProp, ...properties];
    }

    let currentLeadsList = leads;
    const wasPublishingLead = Boolean(publishingLeadId);
    let syncedLeadUpdated = false;
    if (publishingLeadId) {
      currentLeadsList = updateLead(publishingLeadId, {
        surveyStatus: 'approved',
        status: 'approved',
        name: propForm.ownerName || undefined,
        phone: propForm.ownerPhone || undefined,
        exactLocation: propForm.privateAddress || undefined,
        surveyorName: propForm.surveyorName || undefined,
        surveyorPhone: propForm.surveyorPhone || undefined
      }, true);
      setLeads(currentLeadsList);
      setPublishingLeadId(null);
      syncedLeadUpdated = true;
    } else if (editingPropertyId) {
      const targetProp = updated.find(p => p.id === editingPropertyId);
      const linkedLead = findLinkedLeadForProperty(targetProp);
      if (linkedLead) {
        currentLeadsList = updateLead(linkedLead.id, {
          name: propForm.ownerName || linkedLead.name,
          phone: propForm.ownerPhone || linkedLead.phone,
          exactLocation: propForm.privateAddress || linkedLead.exactLocation,
          locality: propForm.location || linkedLead.locality,
          surveyorName: propForm.surveyorName || linkedLead.surveyorName,
          surveyorPhone: propForm.surveyorPhone || linkedLead.surveyorPhone
        }, true);
        setLeads(currentLeadsList);
        syncedLeadUpdated = true;
      }
    }

    setProperties(updated);
    let syncRes = await saveProperties(updated, wasPublishingLead || syncedLeadUpdated);
    if (wasPublishingLead || syncedLeadUpdated) {
      syncRes = await pushCloudData(currentLeadsList, updated);
    }
    setShowPropertyForm(false);
    setEditingPropertyId(null);
    if (syncRes?.success) {
      alert("✅ Property Saved & Synced to Live Website (All Devices)!");
    } else {
      alert("⚠️ Saved locally, but cloud sync had a network error. Click 'Sync Cloud Surveys' when online.");
    }
  };

  const compressImageFile = (file) => uploadImageToCloudOrDataUrl(file);

  const handleDeleteLeadPhoto = (leadId, photoIndex, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete Photo #${photoIndex + 1}?`)) {
      const currentLead = leads.find(l => l.id === leadId);
      if (!currentLead) return;
      const updatedImages = (currentLead.images || []).filter((_, idx) => idx !== photoIndex);
      updateLead(leadId, { images: updatedImages });
      setLeads(getLeads());
    }
  };

  const handleAddPhotosToLead = async (leadId, e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    const currentLead = leads.find(l => l.id === leadId);
    const existingImages = currentLead?.images || [];
    const remainingSlots = 15 - existingImages.length;
    if (remainingSlots <= 0) {
      alert("Maximum 15 photos allowed per listing.");
      return;
    }

    const selectedFiles = files.slice(0, remainingSlots);
    const uploadedList = await Promise.all(selectedFiles.map(compressImageFile));
    const valid = uploadedList.filter(Boolean);
    if (valid.length === 0) {
      alert("Photo upload nahi ho saki. Kripya JPG/PNG photo choose karein.");
      return;
    }

    const updatedImages = [...existingImages, ...valid];
    const nextLeads = updateLead(leadId, { images: updatedImages });
    setLeads(nextLeads);
  };

  const handleDeleteLead = (id) => {
    if (window.confirm("Are you sure you want to permanently delete this lead?")) {
      deleteLead(id);
      setLeads(getLeads());
    }
  };

  const handleStartEditLead = (lead) => {
    setEditingLeadId(lead.id);
    setEditLeadForm({
      name: lead.name || '',
      phone: lead.phone || '',
      ownerRole: lead.ownerRole || 'Property Owner',
      purpose: lead.purpose || 'sell',
      category: lead.category || 'plot',
      locality: lead.locality || 'Tibri Road',
      subArea: lead.subArea || '',
      size: lead.size || '',
      dimensions: lead.dimensions || '',
      price: lead.price || '',
      isNegotiable: lead.isNegotiable !== false,
      exactLocation: lead.exactLocation || '',
      registryStatus: lead.registryStatus || '',
      notes: lead.notes || ''
    });
  };

  const handleSaveEditLead = (leadId, e) => {
    e.preventDefault();
    updateLead(leadId, editLeadForm);
    setLeads(getLeads());
    setEditingLeadId(null);
    setEditLeadForm(null);
  };

  const handleAddPhotosToPropForm = async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;

    setIsUploadingPropPhotos(true);
    try {
      const uploadedList = await Promise.all(files.map(uploadImageToCloudOrDataUrl));
      const valid = uploadedList.filter(Boolean);
      if (valid.length === 0) {
        alert("Photo add nahi ho saki. Kripya JPG/PNG photo choose karein.");
        return;
      }
      setPropForm((prev) => {
        const currentImages = (prev.images && prev.images.length > 0
          ? prev.images
          : (prev.imageUrl ? [prev.imageUrl] : [])
        )
          .map(img => (typeof img === 'string' ? img : (img?.url || img?.dataUrl || '')))
          .filter(url => url && !url.startsWith('/images/properties/'));
        const remaining = Math.max(0, 15 - currentImages.length);
        const updated = [...currentImages, ...valid.slice(0, remaining)];
        return {
          ...prev,
          imageUrl: updated[0] || '',
          images: updated
        };
      });
    } catch (err) {
      console.warn('Admin photo upload error:', err);
      alert("Photos upload karne me error aaya.");
    } finally {
      setIsUploadingPropPhotos(false);
    }
  };

  const handleUploadPropVideoFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (file.size > 50 * 1024 * 1024) {
      alert("Video size 50MB se zyada hai. Kripya chhota video choose karein ya YouTube/Google Drive link paste karein.");
      return;
    }

    setIsUploadingPropVideo(true);
    setPropVideoProgress(5);
    try {
      const cloudUrl = await uploadVideoToCloud(file, (evt) => {
        if (evt?.percentage != null) {
          setPropVideoProgress(Math.round(evt.percentage));
        }
      });
      if (cloudUrl) {
        setPropForm((prev) => ({ ...prev, videoUrl: cloudUrl }));
      } else {
        alert("Video cloud par upload nahi ho saki. Internet check karein ya YouTube / Google Drive link paste karein.");
      }
    } finally {
      setIsUploadingPropVideo(false);
      setPropVideoProgress(0);
    }
  };

  const handleDeletePropFormPhoto = (index, e) => {
    e.preventDefault();
    e.stopPropagation();
    const currentImages = propForm.images && propForm.images.length > 0
      ? propForm.images
      : (propForm.imageUrl ? [propForm.imageUrl] : []);
    const updated = currentImages.filter((_, idx) => idx !== index);
    setPropForm({
      ...propForm,
      imageUrl: updated[0] || '',
      images: updated
    });
  };

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setSettings(settingsForm);
    saveSettings(settingsForm);
    setSettingsSaved(true);
    setTimeout(() => setSettingsSaved(false), 2500);
  };

  const handleResetData = () => {
    if (window.confirm("Are you sure you want to reset all properties and settings to initial default?")) {
      resetToDefault();
      window.location.reload();
    }
  };

  const handleDownloadBackup = () => {
    const backupData = {
      portal: "Gurdaspur Property Consultants (www.gurdaspurproperty.in)",
      exportTimestamp: new Date().toISOString(),
      propertiesCount: properties.length,
      leadsCount: leads.length,
      properties: properties,
      leads: leads,
      settings: settings
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `GurdaspurProperty_FullBackup_${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleDownloadAllExcel = async () => {
    try {
      const { leads: syncedLeads, properties: syncedProps } = await syncCloudData();
      const allLeads = syncedLeads || leads;
      const allProps = syncedProps && syncedProps.length > 0 ? syncedProps : properties;
      if (syncedLeads) setLeads(syncedLeads);
      if (syncedProps && syncedProps.length > 0) setProperties(syncedProps);
      const { totalRows } = exportAllDataToExcel({
        leads: allLeads,
        properties: allProps,
        fileNamePrefix: 'GurdaspurProperty_AllData'
      });
      alert(`✅ Excel Downloaded Successfully!\n\nTotal Rows Exported: ${totalRows}\n(Surveys: ${allLeads.length}, Properties: ${allProps.length})`);
    } catch (err) {
      const { totalRows } = exportAllDataToExcel({
        leads,
        properties,
        fileNamePrefix: 'GurdaspurProperty_AllData'
      });
      alert(`✅ Excel Downloaded (${totalRows} rows)!`);
    }
  };

  const handleRestoreBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (parsed.properties && Array.isArray(parsed.properties)) {
          setProperties(parsed.properties);
          saveProperties(parsed.properties);
        }
        if (parsed.leads && Array.isArray(parsed.leads)) {
          setLeads(parsed.leads);
          localStorage.setItem("gp_seller_leads_v1", JSON.stringify(parsed.leads));
          pushCloudData(parsed.leads);
        }
        if (parsed.settings) {
          setSettings(parsed.settings);
          saveSettings(parsed.settings);
        }
        alert("✅ Backup Restored Successfully!\nAll properties, door surveys, and leads have been reinstated.");
      } catch (err) {
        alert("Failed to restore backup: Invalid JSON file format.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl max-w-7xl w-full max-h-[94vh] overflow-y-auto shadow-2xl border border-slate-100 relative text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Header */}
        <div className="bg-slate-900 text-white px-6 py-4 rounded-t-3xl flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <img 
              src="/logo.svg" 
              alt="Gurdaspur Property" 
              className="h-10 w-auto object-contain brightness-110 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold font-['Outfit']">
                  {authRole === 'surveyor' 
                    ? 'Field Surveyor Mobile Portal' 
                    : 'Gurdaspur Property Admin Panel'}
                </h2>
                {isAuthenticated && (
                  <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    authRole === 'surveyor' 
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' 
                      : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                  }`}>
                    {authRole === 'surveyor' ? 'Field Executive Mode' : 'Owner Master Control'}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                {authRole === 'surveyor' 
                  ? 'Door-to-door property logging with live GPS verification' 
                  : 'Manage listings, field surveys, leads & office settings'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                onClick={() => {
                  clearAdminSession();
                  setIsAuthenticated(false);
                  setAuthRole(null);
                  setPinInput('');
                }}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                title="Switch PIN / Sign Out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            )}

            <button 
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-6">
          {!isAuthenticated ? (
            <div className="max-w-md mx-auto py-8 text-center">
              <div className="flex justify-center mb-4">
                <img src="/logo.svg" alt="Gurdaspur Property" className="h-14 w-auto object-contain" />
              </div>
              <h3 className="text-xl font-extrabold text-slate-900 font-['Outfit'] mb-1">
                Portal Authentication
              </h3>
              <p className="text-xs text-slate-500 mb-6">
                Enter your authorized security PIN to continue
              </p>

              <form onSubmit={handleLogin} className="space-y-4">
                <input
                  type="password"
                  maxLength="8"
                  autoFocus
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full text-center text-3xl tracking-widest font-mono font-bold bg-slate-50 border-2 border-slate-200 rounded-2xl py-3 text-slate-800 focus:outline-none focus:border-emerald-600 focus:bg-white transition-all shadow-inner"
                />

                {pinError && (
                  <p className="text-xs text-red-500 font-semibold bg-red-50 py-2 px-3 rounded-xl border border-red-200">
                    Incorrect security PIN. Please try again.
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-md transition-colors cursor-pointer"
                >
                  Unlock Dashboard
                </button>
              </form>
            </div>
          ) : authRole === 'surveyor' ? (
            <ErrorBoundary>
              <FieldSurveyPortal 
                settings={settings} 
                onSurveySubmitted={() => setLeads(getLeads())}
                onLogout={() => {
                  clearAdminSession();
                  setIsAuthenticated(false);
                  setAuthRole(null);
                  setPinInput('');
                }}
              />
            </ErrorBoundary>
          ) : (
            <div>
              {/* Approved-But-Not-Yet-Published Banner */}
              {unpublishedApprovedLeads.length > 0 && (
                <div className="mb-4 bg-gradient-to-r from-blue-600/15 via-indigo-500/10 to-emerald-500/15 border-2 border-blue-500 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md animate-in fade-in">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-black text-lg shrink-0 shadow-sm">
                      🚀
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-blue-950 uppercase tracking-wide flex flex-wrap items-center gap-2">
                        <span>{unpublishedApprovedLeads.length} Approved {unpublishedApprovedLeads.length === 1 ? 'Survey' : 'Surveys/Leads'} Website Par Publish Nahi Hue Hain</span>
                        <span className="bg-blue-600 text-white text-[10px] px-2 py-0.5 rounded-full font-black">
                          NOT LIVE ON WEBSITE
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-700 mt-0.5">
                        Yeh sirf Approved mark hue the, website listings me add nahi hue. Ek click me sabhi ko Live Website par publish karein:
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isPublishingMissing}
                    onClick={() => handlePublishAllApprovedMissing(unpublishedApprovedLeads)}
                    className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all shrink-0 cursor-pointer flex items-center gap-1.5 hover:scale-[1.02] disabled:opacity-60"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {isPublishingMissing
                        ? 'Publishing...'
                        : `Publish All (${unpublishedApprovedLeads.length}) to Website Now`}
                    </span>
                  </button>
                </div>
              )}

              {/* Executive Field Surveys Alert Banner */}
              {pendingSurveysCount > 0 && activeTab !== 'surveys' && (
                <div className="mb-5 bg-gradient-to-r from-amber-500/15 via-amber-500/10 to-amber-500/15 border-2 border-amber-400 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-md animate-in fade-in">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center font-black text-xl shrink-0 shadow-sm animate-pulse">
                      🔔
                    </div>
                    <div>
                      <h4 className="text-xs font-black text-amber-950 uppercase tracking-wide flex items-center gap-2">
                        <span>{pendingSurveysCount} Field Survey{pendingSurveysCount > 1 ? 's' : ''} Submitted by Executive</span>
                        <span className="bg-amber-400 text-amber-950 text-[10px] px-2 py-0.5 rounded-full font-black">
                          ACTION REQUIRED
                        </span>
                      </h4>
                      <p className="text-[11px] text-amber-900 mt-0.5">
                        Your marketing executive logged new door-to-door property details. Review landlord phone, walkthrough video & GPS pin, then click "Approve" to publish live to www.gurdaspurproperty.in.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setActiveTab('surveys')}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all shrink-0 cursor-pointer flex items-center gap-1.5 hover:scale-105"
                  >
                    <span>Open Door Surveys ({pendingSurveysCount})</span>
                    <span>→</span>
                  </button>
                </div>
              )}

              {/* Navigation Tabs */}
              <div className="flex flex-wrap border-b border-slate-200 pb-3 mb-6 gap-2">
                <button
                  onClick={() => { setActiveTab('dashboard'); setShowPropertyForm(false); }}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'dashboard' 
                      ? 'bg-indigo-600 text-white shadow-xs' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Dashboard ({properties.length + pendingSurveysCount + pendingLeadsCount})
                </button>

                <button
                  onClick={() => { setActiveTab('properties'); setShowPropertyForm(false); }}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'properties' 
                      ? 'bg-slate-900 text-white shadow-xs' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Building2 className="w-4 h-4" />
                  Properties ({properties.length})
                </button>

                <button
                  onClick={() => setActiveTab('surveys')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer relative ${
                    activeTab === 'surveys' 
                      ? 'bg-emerald-600 text-white shadow-xs' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <ClipboardCheck className="w-4 h-4" />
                  Door Surveys ({surveys.length})
                  {pendingSurveysCount > 0 && (
                    <span className="bg-amber-400 text-amber-950 font-black text-[10px] px-1.5 py-0.2 rounded-full shadow-xs">
                      {pendingSurveysCount} pending
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('leads')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'leads' 
                      ? 'bg-blue-600 text-white shadow-xs' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Website Leads &amp; Submissions ({webLeads.length})</span>
                  {pendingLeadsCount > 0 && (
                    <span className="bg-amber-400 text-slate-950 font-black text-[10px] px-1.5 py-0.2 rounded-full animate-pulse ml-0.5">
                      {pendingLeadsCount} Pending
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setActiveTab('id_cards')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'id_cards' 
                      ? 'bg-purple-600 text-white shadow-xs' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <QrCode className="w-4 h-4" />
                  Staff ID & Cards
                </button>

                <button
                  onClick={() => setActiveTab('settings')}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'settings' 
                      ? 'bg-slate-900 text-white shadow-xs' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  Portal Settings
                </button>
              </div>

              {/* TAB 0: MASTER LIST-WISE ADMIN DASHBOARD */}
              {activeTab === 'dashboard' && (() => {
                const q = dashboardSearch.trim().toLowerCase();

                const linkedLeadIdsSet = new Set();
                const propertyRows = properties.map((p) => {
                  const areaInfo = formatPropertyAreaInfo(p);
                  const linkedLead = findLinkedLeadForProperty(p);
                  if (linkedLead?.id) linkedLeadIdsSet.add(linkedLead.id);
                  const priceLabel = formatIndianPriceLabel(p.price, p.purpose) || p.pricePerUnit || `₹${p.price || 0}`;
                  const combinedSubArea = [p.cityArea, p.privateAddress || linkedLead?.exactLocation]
                    .filter(Boolean)
                    .join(' • ');
                  return {
                    rowKey: `prop-${p.id}`,
                    kind: 'property',
                    id: p.id,
                    linkedLeadId: linkedLead?.id || p.sourceLeadId || '',
                    title: p.title || `${p.category || 'Property'} in ${p.location || 'Gurdaspur'}`,
                    category: p.category || 'plot',
                    purpose: p.purpose || 'buy',
                    locality: p.location || 'Gurdaspur',
                    subArea: combinedSubArea,
                    areaDisplay: areaInfo.areaText,
                    sqftDisplay: areaInfo.sqftText,
                    dimensions: p.dimensions || (p.frontWidth && p.depth ? `${p.frontWidth} × ${p.depth}` : ''),
                    roadWidth: p.roadWidth || '',
                    facing: p.facing || '',
                    priceDisplay: priceLabel,
                    isNegotiable: false,
                    ownerName: p.ownerName || linkedLead?.name || 'Gurdaspur Property Direct',
                    ownerPhone: p.ownerPhone || linkedLead?.phone || settings.primaryPhone || '',
                    executiveName: p.surveyorName || linkedLead?.surveyorName || '',
                    dateStr: p.updatedAt || p.dateAdded || '',
                    isPending: false,
                    statusLabel: (p.status || 'available').replace('_', ' '),
                    raw: p
                  };
                });

                const leadRows = leads.map((l) => {
                  const isSurvey = Boolean(l.isSurvey || l.type === 'field_survey');
                  const isApproved = l.surveyStatus === 'approved' || l.status === 'approved';
                  const numPrice = parseFloat(l.price) || 0;
                  const priceLabel = numPrice > 0
                    ? (formatIndianPriceLabel(numPrice, l.purpose) || `₹${numPrice.toLocaleString('en-IN')}`)
                    : (l.price || 'Price on Request');
                  return {
                    rowKey: `lead-${l.id}`,
                    kind: isSurvey ? 'survey' : 'lead',
                    id: l.id,
                    title: l.title || `${l.size || ''} ${l.category || 'Property'}`.trim(),
                    category: l.category || 'plot',
                    purpose: l.purpose || 'sell',
                    locality: l.locality || 'Gurdaspur',
                    subArea: [l.subArea, l.exactLocation].filter(Boolean).join(' • '),
                    areaDisplay: l.size || '—',
                    sqftDisplay: l.coveredArea ? `${l.coveredArea} ft²` : '—',
                    dimensions: l.dimensions || (l.frontWidth && l.depth ? `${l.frontWidth} × ${l.depth}` : ''),
                    roadWidth: l.roadWidth || '',
                    facing: l.facing || '',
                    priceDisplay: priceLabel,
                    isNegotiable: !!l.isNegotiable,
                    ownerName: l.name || 'Owner',
                    ownerPhone: l.phone || '',
                    executiveName: l.surveyorName || '',
                    dateStr: l.updatedAt || l.createdAt || '',
                    isPending: !isApproved,
                    isPublished: publishedLeadIdsSet.has(l.id),
                    statusLabel: isApproved
                      ? (publishedLeadIdsSet.has(l.id) ? 'Approved & Live' : 'Approved (Not Live)')
                      : 'Pending Approval',
                    raw: l
                  };
                });

                // Exclude approved surveys/leads already represented by a Live Property in the default "All" list
                const uniqueLeadRowsForAll = leadRows.filter((lr) => lr.isPending || !linkedLeadIdsSet.has(lr.id));
                const baseRows =
                  dashboardFilter === 'properties'
                    ? propertyRows
                    : dashboardFilter === 'surveys'
                    ? leadRows.filter((row) => row.kind === 'survey')
                    : dashboardFilter === 'leads'
                    ? leadRows.filter((row) => row.kind === 'lead')
                    : dashboardFilter === 'pending'
                    ? leadRows.filter((row) => row.isPending)
                    : [...propertyRows, ...uniqueLeadRowsForAll];

                const purposeFilteredBase = baseRows.filter((row) => {
                  if (dashboardPurposeFilter === 'sale') return row.purpose !== 'rent';
                  if (dashboardPurposeFilter === 'rent') return row.purpose === 'rent';
                  return true;
                });

                const saleFilterCount = baseRows.filter((row) => row.purpose !== 'rent').length;
                const rentFilterCount = baseRows.filter((row) => row.purpose === 'rent').length;
                const catCounts = {
                  commercial: purposeFilteredBase.filter((r) => (r.category || '').toLowerCase() === 'commercial').length,
                  plot: purposeFilteredBase.filter((r) => (r.category || '').toLowerCase() === 'plot').length,
                  kothi: purposeFilteredBase.filter((r) => (r.category || '').toLowerCase() === 'kothi').length,
                  room: purposeFilteredBase.filter((r) => (r.category || '').toLowerCase() === 'room').length,
                  land: purposeFilteredBase.filter((r) => (r.category || '').toLowerCase() === 'land').length
                };

                const combinedRows = purposeFilteredBase
                  .filter((row) => {
                    if (dashboardCategoryFilter !== 'all' && (row.category || '').toLowerCase() !== dashboardCategoryFilter) {
                      return false;
                    }
                    if (!q) return true;
                    const haystack = [
                      row.id,
                      row.linkedLeadId,
                      row.title,
                      row.category,
                      row.purpose === 'rent' ? 'rent' : 'buy sell sale',
                      row.locality,
                      row.subArea,
                      row.areaDisplay,
                      row.roadWidth,
                      row.facing,
                      row.priceDisplay,
                      row.ownerName,
                      row.ownerPhone,
                      row.executiveName,
                      row.statusLabel
                    ].join(' ').toLowerCase();
                    return haystack.includes(q);
                  });

                const totalPending = pendingSurveysCount + pendingLeadsCount;

                return (
                  <div className="space-y-4">
                    {/* Top Dashboard Header & Quick Buttons */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                      <div>
                        <h3 className="font-extrabold text-sm sm:text-base text-slate-900 font-['Outfit'] flex items-center gap-2">
                          <LayoutDashboard className="w-4 h-4 text-indigo-600" />
                          <span>Master Admin Dashboard — Complete List View</span>
                        </h3>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          Sabhi Live Properties, Field Door Surveys, aur Customer Leads ek hi list me full details ke saath
                          {lastSyncTime ? ` • Last synced: ${lastSyncTime}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => performCloudSync(true)}
                          disabled={isSyncingCloud}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCcw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                          <span>{isSyncingCloud ? 'Syncing...' : 'Sync Cloud'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadAllExcel}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Download Excel</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleOpenAddPropertyForm}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add Property</span>
                        </button>
                      </div>
                    </div>

                    {/* 4 Summary Stat Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <button
                        type="button"
                        onClick={() => setDashboardFilter('properties')}
                        className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          dashboardFilter === 'properties'
                            ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className={`text-[10px] font-black uppercase tracking-wider ${dashboardFilter === 'properties' ? 'text-slate-300' : 'text-slate-400'}`}>
                          Live Website Listings
                        </div>
                        <div className="text-2xl font-black mt-1">{properties.length}</div>
                        <div className={`text-[11px] mt-0.5 ${dashboardFilter === 'properties' ? 'text-emerald-300' : 'text-emerald-700 font-semibold'}`}>
                          {properties.filter(p => p.purpose !== 'rent').length} Sale • {properties.filter(p => p.purpose === 'rent').length} Rent
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDashboardFilter('surveys')}
                        className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          dashboardFilter === 'surveys'
                            ? 'bg-emerald-700 text-white border-emerald-700 shadow-md'
                            : 'bg-white border-slate-200 hover:border-emerald-300'
                        }`}
                      >
                        <div className={`text-[10px] font-black uppercase tracking-wider ${dashboardFilter === 'surveys' ? 'text-emerald-100' : 'text-slate-400'}`}>
                          Executive Door Surveys
                        </div>
                        <div className="text-2xl font-black mt-1">{surveys.length}</div>
                        <div className={`text-[11px] mt-0.5 ${dashboardFilter === 'surveys' ? 'text-amber-200' : 'text-slate-600 font-semibold'}`}>
                          {pendingSurveysCount} Pending • {surveys.length - pendingSurveysCount} Approved
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDashboardFilter('leads')}
                        className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          dashboardFilter === 'leads'
                            ? 'bg-blue-700 text-white border-blue-700 shadow-md'
                            : 'bg-white border-slate-200 hover:border-blue-300'
                        }`}
                      >
                        <div className={`text-[10px] font-black uppercase tracking-wider ${dashboardFilter === 'leads' ? 'text-blue-100' : 'text-slate-400'}`}>
                          Website Leads &amp; Submissions
                        </div>
                        <div className="text-2xl font-black mt-1">{webLeads.length}</div>
                        <div className={`text-[11px] mt-0.5 ${dashboardFilter === 'leads' ? 'text-blue-100' : 'text-slate-600 font-semibold'}`}>
                          {pendingLeadsCount} Pending Approval
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setDashboardFilter('pending')}
                        className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          dashboardFilter === 'pending'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-md'
                            : totalPending > 0
                            ? 'bg-amber-50 border-amber-300 hover:border-amber-400'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className={`text-[10px] font-black uppercase tracking-wider ${dashboardFilter === 'pending' ? 'text-amber-100' : 'text-amber-800'}`}>
                          Pending Approvals
                        </div>
                        <div className="text-2xl font-black mt-1">{totalPending}</div>
                        <div className={`text-[11px] mt-0.5 ${dashboardFilter === 'pending' ? 'text-amber-100' : 'text-amber-900 font-semibold'}`}>
                          {totalPending > 0 ? 'Click to filter pending items' : 'All caught up!'}
                        </div>
                      </button>
                    </div>

                    {/* Search & Quick Filter Pills */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-2.5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div className="relative flex-1">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={dashboardSearch}
                            onChange={(e) => setDashboardSearch(e.target.value)}
                            placeholder="Search by ID, title, locality, owner name, phone, road width, executive..."
                            className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white"
                          />
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          {[
                            { id: 'all', label: `All (${propertyRows.length + uniqueLeadRowsForAll.length})` },
                            { id: 'properties', label: `Live (${propertyRows.length})` },
                            { id: 'surveys', label: `Surveys (${surveys.length})` },
                            { id: 'leads', label: `Leads (${webLeads.length})` },
                            { id: 'pending', label: `Pending (${totalPending})` }
                          ].map((tab) => (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setDashboardFilter(tab.id)}
                              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold cursor-pointer transition-all ${
                                dashboardFilter === tab.id
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Purpose (Buy/Sale, Rent) & Property Type (Commercial, Plot, Kothi, Room, Land) Filters */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 mr-0.5">
                            Filter:
                          </span>
                          {[
                            { id: 'all', label: `All (${baseRows.length})` },
                            { id: 'sale', label: `Buy / Sell (${saleFilterCount})` },
                            { id: 'rent', label: `Rent (${rentFilterCount})` }
                          ].map((pf) => (
                            <button
                              key={pf.id}
                              type="button"
                              onClick={() => setDashboardPurposeFilter(pf.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                                dashboardPurposeFilter === pf.id
                                  ? 'bg-emerald-600 text-white shadow-xs'
                                  : 'bg-emerald-50/80 text-emerald-900 hover:bg-emerald-100 border border-emerald-200/70'
                              }`}
                            >
                              {pf.label}
                            </button>
                          ))}

                          <span className="text-slate-300 mx-0.5">|</span>

                          {[
                            { id: 'all', label: 'All Types' },
                            { id: 'commercial', label: `Commercial (${catCounts.commercial})` },
                            { id: 'plot', label: `Plot (${catCounts.plot})` },
                            { id: 'kothi', label: `Kothi / House (${catCounts.kothi})` },
                            { id: 'room', label: `Room Set (${catCounts.room})` },
                            { id: 'land', label: `Land (${catCounts.land})` }
                          ].map((cf) => (
                            <button
                              key={cf.id}
                              type="button"
                              onClick={() => setDashboardCategoryFilter(cf.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                                dashboardCategoryFilter === cf.id
                                  ? 'bg-slate-900 text-white shadow-xs'
                                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                              }`}
                            >
                              {cf.label}
                            </button>
                          ))}
                        </div>

                        {(dashboardPurposeFilter !== 'all' || dashboardCategoryFilter !== 'all' || dashboardSearch) && (
                          <button
                            type="button"
                            onClick={() => {
                              setDashboardPurposeFilter('all');
                              setDashboardCategoryFilter('all');
                              setDashboardSearch('');
                            }}
                            className="text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-2.5 py-1 rounded-lg cursor-pointer shrink-0"
                          >
                            Reset ({combinedRows.length})
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Unified Master List-Wise Detail Table */}
                    <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[920px]">
                          <thead className="bg-slate-900 text-slate-100 font-bold uppercase text-[10px] tracking-wider">
                            <tr>
                              <th className="p-3"># / Type &amp; ID</th>
                              <th className="p-3">Property &amp; Specs</th>
                              <th className="p-3">Location &amp; Dimensions</th>
                              <th className="p-3">Price</th>
                              <th className="p-3">Owner &amp; Executive</th>
                              <th className="p-3">Status</th>
                              <th className="p-3 text-right">Quick Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {combinedRows.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="p-8 text-center text-slate-400 text-xs">
                                  No matching records found. Try clearing search or changing filter.
                                </td>
                              </tr>
                            ) : (
                              combinedRows.map((row, idx) => {
                                const cleanRowPhone = String(row.ownerPhone || '').replace(/[^0-9]/g, '');
                                const formattedDate = row.dateStr
                                  ? new Date(row.dateStr).toLocaleString('en-IN', {
                                      day: '2-digit',
                                      month: 'short',
                                      hour: '2-digit',
                                      minute: '2-digit'
                                    })
                                  : '—';

                                return (
                                  <tr
                                    key={row.rowKey}
                                    className={`transition-colors ${
                                      row.isPending ? 'bg-amber-50/40 hover:bg-amber-50/80' : 'hover:bg-slate-50'
                                    }`}
                                  >
                                    {/* # / Type & ID */}
                                    <td className="p-3 align-top">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[10px] font-bold text-slate-400">#{idx + 1}</span>
                                        <span
                                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                                            row.kind === 'property'
                                              ? 'bg-slate-900 text-white'
                                              : row.kind === 'survey'
                                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                              : 'bg-blue-100 text-blue-800 border border-blue-200'
                                          }`}
                                        >
                                          {row.kind === 'property' ? 'Live Property' : row.kind === 'survey' ? 'Door Survey' : 'Web Lead'}
                                        </span>
                                      </div>
                                      <div className="font-mono text-[11px] font-bold text-slate-700 mt-1">{row.id}</div>
                                      {row.linkedLeadId && (
                                        <div className="text-[9px] text-emerald-700 font-semibold mt-0.5">From: {row.linkedLeadId}</div>
                                      )}
                                      <div className="text-[10px] text-slate-400 mt-0.5">{formattedDate}</div>
                                    </td>

                                    {/* Property Title & Category */}
                                    <td className="p-3 align-top max-w-[200px]">
                                      <div className="font-bold text-slate-900 leading-snug">{row.title}</div>
                                      <div className="flex flex-wrap items-center gap-1 mt-1">
                                        <span className="text-[10px] uppercase font-bold bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                          {row.category}
                                        </span>
                                        <span
                                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                            row.purpose === 'rent' ? 'bg-emerald-50 text-emerald-700' : 'bg-blue-50 text-blue-700'
                                          }`}
                                        >
                                          {row.purpose === 'rent' ? 'For Rent' : 'For Sale'}
                                        </span>
                                      </div>
                                    </td>

                                    {/* Location & Dimensions */}
                                    <td className="p-3 align-top max-w-[230px]">
                                      {row.subArea ? (
                                        <>
                                          <div className="font-bold text-slate-800 leading-tight">{row.subArea}</div>
                                          <div className="text-[11px] font-semibold text-emerald-700 mt-0.5">{row.locality}</div>
                                        </>
                                      ) : (
                                        <div className="font-bold text-slate-800">{row.locality}</div>
                                      )}
                                      <div className="flex flex-wrap gap-1 mt-1 text-[10px]">
                                        <span className="bg-slate-100 text-slate-800 font-semibold px-1.5 py-0.5 rounded">
                                          Area: {row.areaDisplay}
                                        </span>
                                        {row.sqftDisplay && row.sqftDisplay !== '—' && (
                                          <span className="bg-slate-100 text-slate-700 font-medium px-1.5 py-0.5 rounded">
                                            {row.sqftDisplay}
                                          </span>
                                        )}
                                        {row.dimensions && (
                                          <span className="bg-indigo-50 text-indigo-800 font-medium px-1.5 py-0.5 rounded">
                                            {row.dimensions}
                                          </span>
                                        )}
                                        {row.roadWidth && (
                                          <span className="bg-emerald-50 text-emerald-800 font-semibold px-1.5 py-0.5 rounded">
                                            Road: {row.roadWidth}
                                          </span>
                                        )}
                                        {row.facing && (
                                          <span className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded">
                                            Facing: {row.facing}
                                          </span>
                                        )}
                                      </div>
                                    </td>

                                    {/* Price */}
                                    <td className="p-3 align-top whitespace-nowrap">
                                      <div className="font-black text-emerald-700 text-sm">{row.priceDisplay}</div>
                                      {row.isNegotiable && (
                                        <span className="inline-block text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded mt-0.5">
                                          Negotiable
                                        </span>
                                      )}
                                    </td>

                                    {/* Owner & Executive */}
                                    <td className="p-3 align-top">
                                      <div className="font-bold text-slate-900">{row.ownerName}</div>
                                      {row.ownerPhone && (
                                        <div className="flex items-center gap-1.5 mt-1">
                                          <a
                                            href={`tel:${row.ownerPhone}`}
                                            className="text-[11px] font-semibold text-blue-700 hover:underline flex items-center gap-0.5"
                                          >
                                            <Phone className="w-3 h-3" />
                                            <span>{row.ownerPhone}</span>
                                          </a>
                                          {cleanRowPhone.length >= 10 && (
                                            <a
                                              href={`https://wa.me/${cleanRowPhone.length === 10 ? '91' + cleanRowPhone : cleanRowPhone}`}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded hover:bg-emerald-200"
                                            >
                                              WA
                                            </a>
                                          )}
                                        </div>
                                      )}
                                      {row.executiveName && (
                                        <div className="text-[10px] text-slate-500 mt-1">
                                          Exec: <strong className="text-slate-700">{row.executiveName}</strong>
                                        </div>
                                      )}
                                    </td>

                                    {/* Status */}
                                    <td className="p-3 align-top whitespace-nowrap">
                                      {row.kind === 'property' ? (
                                        <button
                                          type="button"
                                          onClick={() => handleToggleStatus(row.id)}
                                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase cursor-pointer ${
                                            row.raw.status === 'available'
                                              ? 'bg-emerald-100 text-emerald-800'
                                              : row.raw.status === 'token_paid'
                                              ? 'bg-amber-100 text-amber-800'
                                              : 'bg-red-100 text-red-800'
                                          }`}
                                          title="Click to toggle status"
                                        >
                                          {row.statusLabel}
                                        </button>
                                      ) : (
                                        <span
                                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                            row.isPending
                                              ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                              : row.isPublished
                                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                              : 'bg-blue-100 text-blue-900 border border-blue-300'
                                          }`}
                                        >
                                          {row.isPending ? 'Pending Approval' : row.isPublished ? 'Approved & Live' : 'Approved (Not Live)'}
                                        </span>
                                      )}
                                    </td>

                                    {/* Quick Actions */}
                                    <td className="p-3 align-top text-right">
                                      <div className="flex flex-wrap items-center justify-end gap-1">
                                        {row.kind === 'property' ? (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() => sharePropertyOnWhatsApp(row.raw)}
                                              className="px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[10px] font-bold cursor-pointer"
                                              title="Share direct property link on WhatsApp"
                                            >
                                              Share
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleEditClick(row.raw)}
                                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-bold cursor-pointer"
                                            >
                                              Edit
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteProperty(row.id)}
                                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                                              title="Delete Property"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </>
                                        ) : (
                                          <>
                                            {(row.isPending || !publishedLeadIdsSet.has(row.id)) && (
                                              <>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    row.kind === 'survey'
                                                      ? handleApproveSurveyLead(row.raw)
                                                      : handleApproveCustomerSubmission(row.raw)
                                                  }
                                                  className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-extrabold cursor-pointer"
                                                  title="Publish to Live Website"
                                                >
                                                  {row.isPending ? 'Approve & Publish' : 'Publish to Website'}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() =>
                                                    row.kind === 'survey'
                                                      ? handleConvertSurveyToForm(row.raw)
                                                      : handleConvertLeadToProperty(row.raw)
                                                  }
                                                  className="px-2 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[10px] font-bold cursor-pointer"
                                                  title="Customize & Publish"
                                                >
                                                  Customize
                                                </button>
                                                {row.isPending && (
                                                  <button
                                                    type="button"
                                                    onClick={() => handleMarkLeadApprovedOnly(row.raw)}
                                                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-amber-50 text-slate-600 border border-slate-200 text-[10px] font-semibold cursor-pointer"
                                                    title="Hide from Pending without publishing to website"
                                                  >
                                                    Hide
                                                  </button>
                                                )}
                                              </>
                                            )}
                                            <button
                                              type="button"
                                              onClick={() => setActiveTab(row.kind === 'survey' ? 'surveys' : 'leads')}
                                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer"
                                            >
                                              Full Card
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleDeleteLead(row.id)}
                                              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                                              title="Delete Entry"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                            </button>
                                          </>
                                        )}
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* TAB 1: PROPERTIES */}
              {activeTab === 'properties' && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-bold text-sm text-slate-800">Active Listings in Gurdaspur</h3>
                      <p className="text-xs text-slate-400">Total {properties.length} properties displayed on website</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadAllExcel}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        Download All in Excel
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenAddPropertyForm}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        Add New Property
                      </button>
                    </div>
                  </div>

                  {/* Add / Edit Form Modal inside */}
                  {showPropertyForm && (
                    <div className="mb-6 p-5 bg-slate-50 border-2 border-emerald-500/40 rounded-2xl animate-in fade-in">
                      <div className="flex items-center justify-between mb-4 border-b border-slate-200 pb-2">
                        <h4 className="font-bold text-sm text-emerald-900 font-['Outfit']">
                          {editingPropertyId ? `Edit Property (${editingPropertyId})` : 'Add New Property Listing'}
                        </h4>
                        <button 
                          onClick={() => setShowPropertyForm(false)}
                          className="text-xs text-slate-400 hover:text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>

                      <form onSubmit={handleSaveProperty} className="space-y-3">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Title</label>
                            <input
                              type="text"
                              required
                              placeholder="e.g. 10 Marla Corner Plot on Tibri Road"
                              value={propForm.title}
                              onChange={(e) => setPropForm({ ...propForm, title: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                            />
                          </div>

                          <div>
                            <LocalitySelectInput
                              value={propForm.location}
                              onChange={(val) => setPropForm({ ...propForm, location: val })}
                              label="Side Area / Locality in Gurdaspur"
                              placeholder="e.g. Kalanaur Road, Batala, Doranga"
                              labelClassName="block text-[11px] font-bold uppercase text-slate-500"
                              selectClassName="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                              inputClassName="w-full bg-emerald-50/50 border border-emerald-400 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 focus:outline-none"
                            />
                          </div>
                        </div>

                        {/* Public Colony / Sub-Area & Private Admin Owner Contact / Address */}
                        <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold uppercase text-amber-900 flex items-center gap-1.5">
                              <Lock className="w-3.5 h-3.5 text-amber-700" />
                              <span>Address, Owner Mobile &amp; Contact Details (Admin Update)</span>
                            </span>
                            <span className="text-[10px] font-bold bg-white text-amber-800 border border-amber-200 px-2 py-0.5 rounded-full">
                              Mobile &amp; Exact Street Public Website par Hidden Rahega
                            </span>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                            <div>
                              <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">Owner / Landlord Name</label>
                              <input
                                type="text"
                                placeholder="e.g. Rajesh Kumar / Landlord"
                                value={propForm.ownerName || ''}
                                onChange={(e) => setPropForm({ ...propForm, ownerName: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">Owner Mobile / WhatsApp No.</label>
                              <input
                                type="tel"
                                placeholder="e.g. 98765 43210"
                                value={propForm.ownerPhone || ''}
                                onChange={(e) => setPropForm({ ...propForm, ownerPhone: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-emerald-800"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">Colony / Sub-Area (Website Label)</label>
                              <input
                                type="text"
                                placeholder="e.g. Chahal Enclave, Gurdaspur"
                                value={propForm.cityArea || ''}
                                onChange={(e) => setPropForm({ ...propForm, cityArea: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div className="sm:col-span-2">
                              <label className="block text-[10px] font-bold uppercase text-rose-700 mb-1">Exact Private Address (House / Street / Landmark — Admin Only)</label>
                              <input
                                type="text"
                                placeholder="e.g. Near City Star Gym Wali Gali, H.No 14"
                                value={propForm.privateAddress || ''}
                                onChange={(e) => setPropForm({ ...propForm, privateAddress: e.target.value })}
                                className="w-full bg-white border border-rose-200 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800"
                              />
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold uppercase text-slate-600 mb-1">Executive Name</label>
                              <input
                                type="text"
                                placeholder="e.g. Prince"
                                value={propForm.surveyorName || ''}
                                onChange={(e) => setPropForm({ ...propForm, surveyorName: e.target.value })}
                                className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                              />
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Category</label>
                            <select
                              value={propForm.category}
                              onChange={(e) => {
                                const nextCat = e.target.value;
                                const nextUnit = nextCat === 'commercial'
                                  ? 'Sq. Ft.'
                                  : nextCat === 'land'
                                  ? 'Kanal'
                                  : nextCat === 'rent'
                                  ? 'Room Set'
                                  : 'Marla';
                                const nextPurpose = nextCat === 'rent' ? 'rent' : propForm.purpose;
                                const nextSqft = computeSqftFromArea(propForm.size, nextUnit, propForm.frontWidth, propForm.depth);
                                setPropForm({
                                  ...propForm,
                                  category: nextCat,
                                  purpose: nextPurpose,
                                  unit: nextUnit,
                                  sqft: nextSqft || propForm.sqft
                                });
                              }}
                              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                            >
                              <option value="plot">Plot</option>
                              <option value="kothi">Kothi / House</option>
                              <option value="commercial">Shop / Commercial SCO</option>
                              <option value="land">Agricultural Land</option>
                              <option value="rent">Room Set / Rental</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Purpose</label>
                            <select
                              value={propForm.purpose}
                              onChange={(e) => setPropForm({ ...propForm, purpose: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                            >
                              <option value="buy">For Sale</option>
                              <option value="rent">For Rent</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">
                              Price (₹) {propForm.price ? <span className="text-emerald-700 normal-case font-extrabold">= {formatIndianPriceLabel(propForm.price, propForm.purpose)}</span> : ''}
                            </label>
                            <input
                              type="number"
                              required
                              placeholder={propForm.purpose === 'rent' ? 'e.g. 20000' : 'e.g. 800000'}
                              value={propForm.price}
                              onChange={(e) => setPropForm({ ...propForm, price: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-800"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Area Size</label>
                            <input
                              type="text"
                              required
                              placeholder={propForm.unit === 'Sq. Ft.' ? 'e.g. 250' : 'e.g. 10'}
                              value={propForm.size}
                              onChange={(e) => {
                                const val = e.target.value;
                                const nextSqft = computeSqftFromArea(val, propForm.unit, propForm.frontWidth, propForm.depth);
                                setPropForm({ ...propForm, size: val, sqft: nextSqft || propForm.sqft });
                              }}
                              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-800"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Area Unit</label>
                            <select
                              value={propForm.unit}
                              onChange={(e) => {
                                const nextUnit = e.target.value;
                                const nextSqft = computeSqftFromArea(propForm.size, nextUnit, propForm.frontWidth, propForm.depth);
                                setPropForm({ ...propForm, unit: nextUnit, sqft: nextSqft || propForm.sqft });
                              }}
                              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-slate-800"
                            >
                              <option value="Marla">Marla</option>
                              <option value="Kanal">Kanal</option>
                              <option value="Gaj">Gaj (Sq. Yard)</option>
                              <option value="Sq. Ft.">Sq. Ft.</option>
                              <option value="Acre">Acre</option>
                              {(propForm.category === 'rent' || propForm.category === 'room') && (
                                <option value="Room Set">Room Set</option>
                              )}
                              <option value="BHK">BHK</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Total Sq. Ft.</label>
                            <input
                              type="number"
                              placeholder="Auto"
                              value={propForm.sqft}
                              onChange={(e) => setPropForm({ ...propForm, sqft: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Badge</label>
                            <select
                              value={propForm.badge}
                              onChange={(e) => setPropForm({ ...propForm, badge: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                            >
                              <option value="Hot Deal">Hot Deal</option>
                              <option value="Field Verified">Field Verified</option>
                              <option value="Luxury">Luxury</option>
                              <option value="High ROI">High ROI</option>
                              <option value="Price Dropped">Price Dropped</option>
                              <option value="Verified Land">Verified Land</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Image URL (Cover Photo)</label>
                            <input
                              type="text"
                              placeholder="https://..."
                              value={propForm.imageUrl}
                              onChange={(e) => setPropForm({ ...propForm, imageUrl: e.target.value })}
                              className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Video Walkthrough URL or Upload Video (MP4/MOV)</label>
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                placeholder="https://youtu.be/... or upload video file ->"
                                value={propForm.videoUrl || ''}
                                onChange={(e) => setPropForm({ ...propForm, videoUrl: e.target.value })}
                                className="flex-1 min-w-[160px] bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                              />
                              <label className="inline-flex items-center gap-1 px-3 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg text-xs font-bold cursor-pointer shrink-0 shadow-xs">
                                <Video className="w-3.5 h-3.5" />
                                <span>{isUploadingPropVideo ? `${propVideoProgress}%...` : 'Upload Video'}</span>
                                <input
                                  type="file"
                                  accept="video/*,.mp4,.mov"
                                  onChange={handleUploadPropVideoFile}
                                  disabled={isUploadingPropVideo}
                                  className="hidden"
                                />
                              </label>
                            </div>
                            {propForm.videoUrl && (propForm.videoUrl.includes('blob.vercel-storage.com') || /\.(mp4|mov|webm|m4v)(\?|$)/i.test(propForm.videoUrl)) && (
                              <div className="mt-2 bg-black rounded-lg overflow-hidden">
                                <video src={propForm.videoUrl} controls playsInline className="w-full max-h-40 object-contain" />
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Listing Gallery Photos Upload & Delete */}
                        <div className="space-y-2 p-3 bg-white rounded-xl border border-slate-200">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase text-slate-600 flex items-center gap-1.5">
                              <Camera className="w-3.5 h-3.5 text-blue-600" />
                              <span>Listing Gallery Photos ({(propForm.images || []).length} / 15 Photos)</span>
                            </span>
                            <label className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold cursor-pointer transition-colors shadow-xs">
                              <Plus className="w-3.5 h-3.5" />
                              <span>{isUploadingPropPhotos ? 'Uploading Photos...' : '+ Add Photos from Device'}</span>
                              <input 
                                type="file" 
                                multiple 
                                accept="image/*" 
                                onChange={handleAddPhotosToPropForm} 
                                disabled={isUploadingPropPhotos}
                                className="hidden" 
                              />
                            </label>
                          </div>

                          {(propForm.images && propForm.images.length > 0) ? (
                            <div className="space-y-2 pt-1">
                              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                                {propForm.images.map((img, idx) => {
                                  const imgSrc = typeof img === 'string' ? img : (img?.url || img?.dataUrl || '');
                                  return (
                                  <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-slate-300 bg-slate-900 group shadow-xs">
                                    <img src={imgSrc} alt={`Gallery ${idx + 1}`} className="w-full h-full object-cover" />
                                    <span className="absolute bottom-0.5 left-0.5 bg-black/75 text-[8px] text-white px-1 rounded font-mono">
                                      {idx === 0 ? 'Cover' : `#${idx + 1}`}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={(e) => handleDeletePropFormPhoto(idx, e)}
                                      className="absolute top-0.5 right-0.5 p-1 bg-red-600 hover:bg-red-700 text-white rounded-md cursor-pointer transition-transform hover:scale-110"
                                      title="Delete photo"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                  );
                                })}
                              </div>
                              {propForm.images.some(img => {
                                const s = typeof img === 'string' ? img : (img?.url || img?.dataUrl || '');
                                return s.startsWith('data:image/') && s.length < 22000;
                              }) && (
                                <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                                  HD Upgrade Tip: Yeh purani low-res photo hai — crisp Full HD quality ke liye ise delete karke "+ Add Photos from Device" se dubara upload karein.
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-400 italic">No gallery photos uploaded yet. Click "+ Add Photos from Device" above or enter a cover URL.</p>
                          )}
                        </div>

                        {/* Extended Category-Specific Parameters Section */}
                        <div className="space-y-3 pt-2">
                          <PropertyParametersSection
                            formData={propForm}
                            onChange={(updated) => setPropForm(updated)}
                            category={propForm.category}
                          />

                          <PropertyDocumentsSection
                            documents={propForm.documents || {}}
                            onChange={(docs) => setPropForm({ ...propForm, documents: docs })}
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Description</label>
                          <textarea
                            rows="2"
                            placeholder="Complete description of the property..."
                            value={propForm.description}
                            onChange={(e) => setPropForm({ ...propForm, description: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
                          ></textarea>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowPropertyForm(false)}
                            className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                          >
                            Save Listing
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Properties List Table */}
                  <div className="border border-slate-200 rounded-2xl overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[760px]">
                      <thead className="bg-slate-100 text-slate-600 font-bold border-b border-slate-200 uppercase">
                        <tr>
                          <th className="p-3">Property</th>
                          <th className="p-3">Location &amp; Address</th>
                          <th className="p-3">Owner Mobile</th>
                          <th className="p-3">Size</th>
                          <th className="p-3">Price</th>
                          <th className="p-3">Status</th>
                          <th className="p-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {properties.map(p => {
                          const linkedLead = findLinkedLeadForProperty(p);
                          const displayOwnerName = p.ownerName || linkedLead?.name || '';
                          const displayOwnerPhone = p.ownerPhone || linkedLead?.phone || '';
                          const displayPrivateAddr = p.privateAddress || linkedLead?.exactLocation || '';
                          return (
                          <tr key={p.id} className="hover:bg-slate-50">
                            <td className="p-3">
                              <div className="font-bold text-slate-900">{p.title}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{p.id} • {p.category}</div>
                            </td>
                            <td className="p-3 text-slate-700">
                              <div className="font-semibold">{p.location}</div>
                              {(p.cityArea || displayPrivateAddr) && (
                                <div className="text-[10px] text-slate-500">
                                  {p.cityArea}{displayPrivateAddr ? ` • 🔒 ${displayPrivateAddr}` : ''}
                                </div>
                              )}
                            </td>
                            <td className="p-3">
                              {displayOwnerPhone ? (
                                <div>
                                  {displayOwnerName && <div className="font-bold text-slate-800">{displayOwnerName}</div>}
                                  <div className="text-[11px] font-bold text-emerald-700">{displayOwnerPhone}</div>
                                </div>
                              ) : (
                                <span className="text-[10px] text-slate-400">Click Edit to add</span>
                              )}
                            </td>
                            <td className="p-3 text-slate-700 font-semibold">{formatPropertyAreaInfo(p).areaText}</td>
                            <td className="p-3 text-emerald-700 font-bold">
                              ₹{(p.price >= 100000 ? (p.price / 100000).toFixed(2) + 'L' : p.price)}
                            </td>
                            <td className="p-3">
                              <button
                                onClick={() => handleToggleStatus(p.id)}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase cursor-pointer ${
                                  p.status === 'available'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : p.status === 'token_paid'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-red-100 text-red-800'
                                }`}
                                title="Click to toggle status"
                              >
                                {p.status || 'available'}
                              </button>
                            </td>
                            <td className="p-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => sharePropertyOnWhatsApp(p)}
                                  className="p-1 rounded text-emerald-600 hover:text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                                  title="Share direct property link on WhatsApp"
                                >
                                  <Share2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const url = await copyPropertyShareLink(p);
                                    alert(`✅ Direct Property Link Copied!\n\n${url}\n\nIs link ko kisi ko bhi bhejenge to seedha yahi property open hogi.`);
                                  }}
                                  className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 hover:bg-blue-100 text-[10px] font-bold cursor-pointer"
                                  title="Copy direct property link"
                                >
                                  Copy Link
                                </button>
                                <button
                                  onClick={() => handleEditClick(p)}
                                  className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-100"
                                  title="Edit"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteProperty(p.id)}
                                  className="p-1 rounded text-red-400 hover:text-red-600 hover:bg-red-50"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB: FIELD SURVEYS (DOOR-TO-DOOR INTAKE) */}
              {activeTab === 'surveys' && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-emerald-50/70 border border-emerald-200/80 p-4 rounded-2xl">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-200 text-emerald-900 px-2 py-0.5 rounded-full">
                          Door-to-Door Intake
                        </span>
                        <h3 className="font-extrabold text-sm text-slate-900 font-['Outfit']">
                          Field Executive Survey Queue
                        </h3>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Verify GPS physical proof & photos, then 1-click publish to www.gurdaspurproperty.in
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-emerald-200 shadow-2xs shrink-0">
                      <button
                        onClick={() => setSurveyFilter('all')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          surveyFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        All ({surveys.length})
                      </button>
                      <button
                        onClick={() => setSurveyFilter('pending')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          surveyFilter === 'pending' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        Pending ({pendingSurveysCount})
                      </button>
                      <button
                        onClick={() => setSurveyFilter('approved')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          surveyFilter === 'approved' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        Live ({surveys.length - pendingSurveysCount})
                      </button>
                    </div>
                  </div>

                  {/* Multi-Device Cloud Sync Status Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white p-3 rounded-2xl shadow-xs text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
                      <span className="font-bold">Multi-Device Cloud Sync:</span>
                      <span className="text-slate-300">
                        {lastSyncTime ? `Last updated: ${lastSyncTime}` : 'Connected to live cloud repository'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleDownloadAllExcel}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl font-bold text-xs transition-all cursor-pointer shadow-xs"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>Download Excel</span>
                      </button>
                      <button
                        onClick={() => setShowImportModal(true)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-bold text-xs transition-all cursor-pointer shadow-xs"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>📥 Import from Email</span>
                      </button>
                      <button
                        onClick={() => performCloudSync(true)}
                        disabled={isSyncingCloud}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs transition-all cursor-pointer shadow-xs disabled:opacity-50"
                      >
                        <RefreshCcw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                        <span>{isSyncingCloud ? 'Syncing...' : 'Sync Cloud Surveys'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Import from Email Modal / Drawer */}
                  {showImportModal && (
                    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-400 p-4 sm:p-5 rounded-2xl shadow-md space-y-4 animate-in fade-in">
                      <div className="flex items-center justify-between pb-2 border-b border-blue-200">
                        <div className="flex items-center gap-2">
                          <span className="text-blue-600 font-extrabold text-sm">📥 Quick Import from Email / WhatsApp</span>
                        </div>
                        <button
                          onClick={() => setShowImportModal(false)}
                          className="text-xs text-slate-500 hover:text-slate-800 font-bold px-2 py-1 bg-white rounded-lg border border-slate-200"
                        >
                          ✕ Close
                        </button>
                      </div>

                      <p className="text-xs text-slate-600">
                        If an executive submitted a survey or lead and you received the email at <strong>navkiransharma@gmail.com</strong>, you can quickly enter or paste the details here to add it straight to your approval queue:
                      </p>

                      <form onSubmit={handleImportSubmission} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Landlord / Owner Name *</label>
                          <input
                            type="text"
                            required
                            placeholder="e.g. Harpreet Singh"
                            value={importForm.name}
                            onChange={(e) => setImportForm({ ...importForm, name: e.target.value })}
                            className="w-full p-2 bg-white border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Mobile / WhatsApp Number *</label>
                          <input
                            type="tel"
                            required
                            placeholder="e.g. 98888 26257"
                            value={importForm.phone}
                            onChange={(e) => setImportForm({ ...importForm, phone: e.target.value })}
                            className="w-full p-2 bg-white border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Location / Landmark Address</label>
                          <input
                            type="text"
                            placeholder="e.g. Kalanaur Road, Near Raj Palace"
                            value={importForm.subArea}
                            onChange={(e) => setImportForm({ ...importForm, subArea: e.target.value })}
                            className="w-full p-2 bg-white border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div>
                          <LocalitySelectInput
                            value={importForm.locality}
                            onChange={(val) => setImportForm({ ...importForm, locality: val })}
                            label="Side Area / Locality"
                            placeholder="e.g. Kalanaur Road, Batala"
                            labelClassName="block font-bold text-slate-700"
                            selectClassName="w-full p-2 bg-white border border-slate-300 rounded-xl"
                            inputClassName="w-full p-2 bg-emerald-50/50 border border-emerald-400 rounded-xl focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Property Size & Unit</label>
                          <input
                            type="text"
                            placeholder="e.g. 10 Marla or 2 Kanal"
                            value={importForm.size}
                            onChange={(e) => setImportForm({ ...importForm, size: e.target.value })}
                            className="w-full p-2 bg-white border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Expected Price / Rent (₹)</label>
                          <input
                            type="text"
                            placeholder="e.g. 45 Lakh or 12000"
                            value={importForm.price}
                            onChange={(e) => setImportForm({ ...importForm, price: e.target.value })}
                            className="w-full p-2 bg-white border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Purpose</label>
                          <select
                            value={importForm.purpose}
                            onChange={(e) => setImportForm({ ...importForm, purpose: e.target.value })}
                            className="w-full p-2 bg-white border border-slate-300 rounded-xl"
                          >
                            <option value="sell">For Sale (Sell)</option>
                            <option value="rent">For Rent</option>
                          </select>
                        </div>

                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Surveyor / Executive Name</label>
                          <input
                            type="text"
                            placeholder="e.g. Executive 1"
                            value={importForm.surveyorName}
                            onChange={(e) => setImportForm({ ...importForm, surveyorName: e.target.value })}
                            className="w-full p-2 bg-white border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">Additional Notes from Email</label>
                          <textarea
                            rows={2}
                            placeholder="Paste any extra specifications or notes from email..."
                            value={importForm.notes}
                            onChange={(e) => setImportForm({ ...importForm, notes: e.target.value })}
                            className="w-full p-2 bg-white border border-slate-300 rounded-xl"
                          />
                        </div>

                        <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() => setShowImportModal(false)}
                            className="px-4 py-2 bg-white border border-slate-300 rounded-xl font-bold text-slate-700"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-black shadow-md cursor-pointer"
                          >
                            Add to Approval Queue
                          </button>
                        </div>
                      </form>
                    </div>
                  )}

                  {/* Surveys List */}
                  {surveys.length === 0 ? (
                    <div className="text-center py-12 px-4 bg-slate-50 border border-dashed border-slate-300 rounded-2xl space-y-4">
                      <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                        <ClipboardCheck className="w-6 h-6" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-800">No Field Surveys in Local/Cloud Queue</h4>
                        <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
                          When your field executive goes door-to-door in Gurdaspur and submits a survey on their smartphone, it syncs across the cloud and appears right here with GPS coordinates for your review before going live.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                        <button
                          onClick={() => setShowImportModal(true)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>📥 Import from Email / WhatsApp</span>
                        </button>
                        <button
                          onClick={() => performCloudSync(true)}
                          disabled={isSyncingCloud}
                          className="inline-flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all cursor-pointer disabled:opacity-50"
                        >
                          <RefreshCcw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                          <span>{isSyncingCloud ? 'Checking Cloud...' : 'Check Cloud for Field Submissions'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {surveys
                        .filter(s => {
                          const approved = s.surveyStatus === 'approved' || s.status === 'approved';
                          if (surveyFilter === 'pending') return !approved;
                          if (surveyFilter === 'approved') return approved;
                          return true;
                        })
                        .map(survey => {
                          const cleanPhone = survey.phone?.replace(/[^0-9]/g, '');
                          const isApproved = survey.surveyStatus === 'approved' || survey.status === 'approved';

                          return (
                            <div 
                              key={survey.id} 
                              className={`p-4 sm:p-5 rounded-2xl border-2 transition-all shadow-xs space-y-3.5 ${
                                isApproved 
                                  ? 'bg-white border-slate-200' 
                                  : 'bg-amber-50/30 border-amber-300'
                              }`}
                            >
                              {/* Header */}
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-extrabold text-sm text-slate-900">
                                    {survey.size || '1 Room Set'} {survey.category === 'room' ? 'Room Set' : survey.category}
                                  </span>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                    survey.purpose === 'rent' ? 'bg-emerald-100 text-emerald-800' : 'bg-blue-100 text-blue-800'
                                  }`}>
                                    {survey.purpose === 'rent' ? 'For Rent' : 'For Sale'}
                                  </span>
                                  <span className="text-[10px] font-mono text-slate-400">{survey.id}</span>
                                </div>

                                <div className="flex items-center gap-2">
                                  {isApproved ? (
                                    <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                      <span>Approved & Live</span>
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                                      <Clock className="w-3 h-3 text-amber-700" />
                                      <span>Pending Owner Approval</span>
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Surveyor & Date Info */}
                              <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 gap-2">
                                <div className="flex items-center gap-1.5">
                                  <UserCheck className="w-4 h-4 text-emerald-600" />
                                  <span>Surveyed by: <strong className="text-slate-800">{survey.surveyorName || 'Field Executive'}</strong></span>
                                </div>
                                <div className="text-[11px] text-slate-400">
                                  {survey.createdAt ? new Date(survey.createdAt).toLocaleString('en-IN') : 'Recent'}
                                </div>
                              </div>

                              {/* GPS Verification Badge */}
                              {survey.googleMapsUrl ? (
                                <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-emerald-50 border-2 border-emerald-400 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
                                  <div className="flex items-start sm:items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-sm">
                                      <MapPin className="w-5 h-5 text-white" />
                                    </div>
                                    <div>
                                      <div className="text-xs font-black text-emerald-950 flex items-center gap-1.5">
                                        <span>PHYSICAL ON-SITE VISIT PROOF (GPS SATELLITE TAGGED)</span>
                                        <BadgeCheck className="w-4 h-4 text-emerald-600 inline" />
                                      </div>
                                      {survey.gpsCoordinates && (
                                        <div className="text-[11px] text-emerald-800 font-mono mt-0.5">
                                          Coordinates: <strong>{survey.gpsCoordinates.latitude}, {survey.gpsCoordinates.longitude}</strong> (Accuracy: ±{survey.gpsCoordinates.accuracy} meters)
                                        </div>
                                      )}
                                      <div className="text-[11px] text-slate-600 mt-0.5">
                                        📍 Proves executive stood physically at this property. Click button to inspect on Google Maps.
                                      </div>
                                    </div>
                                  </div>

                                  <a
                                    href={survey.googleMapsUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs rounded-xl shadow-md transition-all shrink-0 hover:scale-[1.02]"
                                  >
                                    <MapPin className="w-4 h-4 text-emerald-200" />
                                    <span>Open Exact Pin in Google Maps ↗</span>
                                  </a>
                                </div>
                              ) : (
                                <div className="bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-500 flex items-center gap-2">
                                  <AlertCircle className="w-3.5 h-3.5 text-amber-500" />
                                  <span>No GPS coordinates tagged for this survey.</span>
                                </div>
                              )}

                              {/* Details Grid */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700 bg-slate-50/70 p-3 rounded-xl border border-slate-200/60">
                                <div className="space-y-1.5">
                                  <div>
                                    <strong>Landlord / Owner:</strong> <span className="font-bold text-slate-900">{survey.name}</span>
                                    {survey.ownerRole && <span className="text-[10px] text-slate-500 ml-1.5">({survey.ownerRole})</span>}
                                  </div>
                                  <div>
                                    <strong>Locality:</strong> <span className="font-semibold text-slate-900">{survey.locality}</span> {survey.subArea ? `(${survey.subArea})` : ''}
                                  </div>
                                  <div>
                                    <strong>Expected {survey.purpose === 'rent' ? 'Rent' : 'Price'}:</strong>{' '}
                                    <span className="font-black text-emerald-700 text-sm">
                                      ₹{Number(survey.price || 0).toLocaleString('en-IN')}{survey.purpose === 'rent' ? '/month' : ''}
                                    </span>{' '}
                                    {survey.isNegotiable ? '(Negotiable)' : '(Fixed)'}
                                  </div>
                                  {survey.purpose === 'rent' && survey.securityDeposit && (
                                    <div><strong>Security Deposit:</strong> {survey.securityDeposit}</div>
                                  )}
                                  {survey.roadWidth && (
                                    <div><strong>Road Width / Facing:</strong> {survey.roadWidth} • {survey.facing || 'East'}</div>
                                  )}
                                </div>

                                <div className="space-y-1.5">
                                  {survey.purpose === 'rent' && (
                                    <>
                                      <div><strong>Electricity:</strong> {survey.electricityMeter || 'Sub-Meter'}</div>
                                      <div><strong>Water Supply:</strong> {survey.waterSupply || '24x7 Submersible'}</div>
                                      <div><strong>Parking:</strong> {survey.parking || 'Available'}</div>
                                      <div><strong>Tenant Preference:</strong> {survey.tenantPreference || 'Family or Working'}</div>
                                      {survey.kitchenWashroom && (
                                        <div><strong>Kitchen & Bath:</strong> {survey.kitchenWashroom}</div>
                                      )}
                                    </>
                                  )}
                                  {survey.exactLocation && (
                                    <div><strong>Exact House / Street:</strong> {survey.exactLocation}</div>
                                  )}
                                </div>
                              </div>

                              {/* Parameter Specifications & Dimensions */}
                              {(survey.frontWidth || survey.coveredArea || survey.bedrooms || survey.propertyCondition || (survey.nearbyFacilities && survey.nearbyFacilities.length > 0)) && (
                                <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100 text-xs text-slate-700 space-y-2">
                                  <div className="text-[10px] uppercase font-bold text-blue-800 flex items-center justify-between">
                                    <div className="flex items-center gap-1.5">
                                      <Ruler className="w-3.5 h-3.5 text-blue-600" />
                                      <span>Surveyed Property Parameters & Specifications:</span>
                                    </div>
                                    <span className="bg-blue-200 text-blue-900 text-[9px] px-2 py-0.5 rounded-full font-bold uppercase">
                                      {survey.category || 'Property'}
                                    </span>
                                  </div>
                                  
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                                    {(survey.frontWidth || survey.depth || survey.dimensions) && (
                                      <div className="bg-white p-2 rounded-lg border border-blue-100">
                                        <span className="text-slate-400 block text-[9px] font-bold uppercase">Front & Depth</span>
                                        <span className="font-bold text-slate-800">
                                          {survey.frontWidth && survey.depth 
                                            ? `${survey.frontWidth} Ft Front × ${survey.depth} Ft Depth`
                                            : (survey.dimensions || `${survey.frontWidth || '0'} Ft Frontage`)}
                                        </span>
                                      </div>
                                    )}
                                    {(survey.coveredArea || survey.openArea) && (
                                      <div className="bg-white p-2 rounded-lg border border-blue-100">
                                        <span className="text-slate-400 block text-[9px] font-bold uppercase">Covered / Open Area</span>
                                        <span className="font-bold text-slate-800">
                                          {survey.coveredArea ? `${survey.coveredArea} Sq.Ft` : ''} 
                                          {survey.openArea ? ` • Open: ${survey.openArea} Sq.Ft` : ''}
                                        </span>
                                      </div>
                                    )}
                                    {(survey.bedrooms || survey.bathrooms || survey.kitchen || survey.drawingRoom) && (
                                      <div className="bg-white p-2 rounded-lg border border-blue-100">
                                        <span className="text-slate-400 block text-[9px] font-bold uppercase">Room Layout</span>
                                        <span className="font-bold text-slate-800">
                                          {survey.bedrooms ? `${survey.bedrooms} Bed` : ''} 
                                          {survey.bathrooms ? ` • ${survey.bathrooms} Bath` : ''} 
                                          {survey.kitchen ? ` • ${survey.kitchen}` : ''}
                                        </span>
                                      </div>
                                    )}
                                    {(survey.furnishingStatus || survey.propertyCondition) && (
                                      <div className="bg-white p-2 rounded-lg border border-blue-100">
                                        <span className="text-slate-400 block text-[9px] font-bold uppercase">Furnishing & Condition</span>
                                        <span className="font-bold text-slate-800">
                                          {survey.furnishingStatus || ''} {survey.propertyCondition ? `(${survey.propertyCondition})` : ''}
                                        </span>
                                      </div>
                                    )}
                                    {(survey.floors || survey.lift || survey.parking) && (
                                      <div className="bg-white p-2 rounded-lg border border-blue-100">
                                        <span className="text-slate-400 block text-[9px] font-bold uppercase">Floors / Parking / Lift</span>
                                        <span className="font-bold text-slate-800">
                                          {survey.floors ? `${survey.floors} Floors` : ''} 
                                          {survey.parking ? ` • ${survey.parking}` : ''} 
                                          {survey.lift ? ` • Lift: ${survey.lift}` : ''}
                                        </span>
                                      </div>
                                    )}
                                    {(survey.waterSupply || survey.electricity || survey.sewerage || survey.boundaryWall) && (
                                      <div className="bg-white p-2 rounded-lg border border-blue-100">
                                        <span className="text-slate-400 block text-[9px] font-bold uppercase">Utilities & Wall</span>
                                        <span className="font-bold text-slate-800">
                                          {survey.waterSupply || ''} 
                                          {survey.boundaryWall ? ` • Wall: ${survey.boundaryWall}` : ''}
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  {/* Badges for Gated Society, Corner, Facilities */}
                                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                    {survey.isCorner && (
                                      <span className="text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-full">
                                        Corner Property
                                      </span>
                                    )}
                                    {survey.gatedSociety && (
                                      <span className="text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-200 px-2 py-0.5 rounded-full">
                                        Gated Society
                                      </span>
                                    )}
                                    {survey.nearbyFacilities && survey.nearbyFacilities.map((fac, idx) => (
                                      <span key={idx} className="text-[10px] font-medium bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-full shadow-2xs">
                                        ✓ {fac}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* Property Document Verification Checklist */}
                              {survey.documents && (
                                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                                  <div className="text-[10px] uppercase font-bold text-slate-600 flex items-center justify-between">
                                    <span className="flex items-center gap-1.5">
                                      <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                                      Document Availability Status (Checked by Field Executive)
                                    </span>
                                    <span className="text-[9px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-mono font-bold">
                                      8 Documents
                                    </span>
                                  </div>
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                    {DOCUMENT_KEYS.map(doc => {
                                      const status = survey.documents[doc.id] || 'Not Checked';
                                      const opt = STATUS_OPTIONS.find(o => o.value === status) || STATUS_OPTIONS[2];
                                      return (
                                        <div key={doc.id} className="bg-white p-2 rounded-lg border border-slate-200 text-[11px] flex flex-col justify-between">
                                          <div className="text-slate-600 font-semibold truncate">{doc.name}</div>
                                          <span className={`inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded border text-center ${opt.badgeClass}`}>
                                            {status}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {survey.notes && (
                                <div className="bg-white p-2.5 rounded-xl border border-slate-200 text-xs text-slate-600 italic">
                                  "{survey.notes}"
                                </div>
                              )}

                              {/* Photos Grid */}
                              {survey.images && survey.images.length > 0 && (
                                <div>
                                  <div className="text-[10px] uppercase font-bold text-slate-500 mb-1.5 flex items-center gap-1.5">
                                    <Camera className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Field Photos ({survey.images.length} Photos Captured)</span>
                                  </div>
                                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2">
                                    {survey.images.map((img, idx) => {
                                      const imgUrl = typeof img === 'string' ? img : (img.url || img.dataUrl);
                                      const imgTag = typeof img === 'object' ? img.tag : '';
                                      return (
                                        <a
                                          key={idx}
                                          href={imgUrl}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="relative aspect-square rounded-xl overflow-hidden border border-slate-200 group bg-slate-900 shadow-2xs block"
                                        >
                                          <img src={imgUrl} alt={`Field photo ${idx + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                                          {imgTag && (
                                            <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[8px] text-white text-center font-bold px-1 py-0.5 truncate">
                                              {imgTag}
                                            </span>
                                          )}
                                        </a>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {/* Walkthrough Video Player / Link */}
                              {(survey.videoFile || survey.videoUrl) && (
                                <div className="space-y-2 bg-rose-50/70 p-3.5 rounded-2xl border border-rose-200">
                                  <div className="text-[10px] uppercase font-bold text-rose-800 flex items-center justify-between">
                                    <div className="flex items-center gap-1.5">
                                      <Video className="w-3.5 h-3.5 text-rose-600" />
                                      <span>Walkthrough Video Recorded on Field:</span>
                                    </div>
                                    <span className="bg-rose-200 text-rose-900 text-[9px] px-2 py-0.5 rounded-full font-bold">
                                      Video Available
                                    </span>
                                  </div>

                                  {(survey.videoFile?.url || survey.videoFile?.dataUrl || hydratedVideos[survey.id]) ? (
                                    <div className="bg-white p-2.5 rounded-xl border border-rose-200 space-y-1.5">
                                      <div className="flex items-center justify-between text-xs text-slate-700">
                                        <span className="font-bold truncate">{survey.videoFile?.name || 'Walkthrough Video'}</span>
                                        <span className="text-[10px] text-slate-400 font-mono">({survey.videoFile?.size || ''})</span>
                                      </div>
                                      <video 
                                        src={survey.videoFile?.url || survey.videoFile?.dataUrl || hydratedVideos[survey.id]} 
                                        controls 
                                        playsInline
                                        className="w-full max-h-56 rounded-lg bg-black object-contain shadow-inner"
                                      />
                                    </div>
                                  ) : survey.videoFile && (
                                    <div className="bg-white p-2.5 rounded-xl border border-rose-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                                      <div>
                                        <div className="font-bold">{survey.videoFile.name} <span className="text-slate-400 font-mono">({survey.videoFile.size})</span></div>
                                        <div className="text-[11px] text-slate-500">Executive ({survey.surveyorName || 'Field Staff'}) ke phone par saved hai — WhatsApp par mangwa sakte hain.</div>
                                      </div>
                                      {(survey.surveyorPhone || cleanPhone) && (
                                        <a
                                          href={`https://wa.me/${(survey.surveyorPhone || cleanPhone).replace(/[^0-9]/g, '').length === 10 ? '91' + (survey.surveyorPhone || cleanPhone).replace(/[^0-9]/g, '') : (survey.surveyorPhone || cleanPhone).replace(/[^0-9]/g, '')}?text=${encodeURIComponent(`Please send walkthrough video (${survey.videoFile.name}) for ${survey.title || survey.locality} (${survey.id}).`)}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px]"
                                        >
                                          <MessageCircle className="w-3.5 h-3.5" />
                                          <span>Get Video on WhatsApp</span>
                                        </a>
                                      )}
                                    </div>
                                  )}

                                  {survey.videoUrl && (
                                    <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded-xl border border-rose-200">
                                      <div className="text-xs text-slate-700 truncate font-mono text-[11px] max-w-sm">
                                        {survey.videoUrl}
                                      </div>
                                      <a
                                        href={survey.videoUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-lg shrink-0 shadow-xs"
                                      >
                                        <Play className="w-3.5 h-3.5 fill-white" />
                                        <span>Watch Walkthrough Video</span>
                                      </a>
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Action Row */}
                              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                                <div className="flex items-center gap-2">
                                  <a
                                    href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hello ${survey.name}, I am contacting you from Gurdaspur Property Consultants regarding your ${survey.size || 'property'} for ${survey.purpose === 'rent' ? 'rent' : 'sale'} in ${survey.locality} surveyed by our executive.`)}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5 fill-white text-emerald-600" />
                                    <span>WhatsApp Landlord</span>
                                  </a>

                                  <a
                                    href={`tel:${survey.phone}`}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs"
                                  >
                                    <Phone className="w-3.5 h-3.5 text-slate-600" />
                                    <span>Call</span>
                                  </a>
                                </div>

                                <div className="flex flex-wrap items-center gap-2">
                                  {(!isApproved || !publishedLeadIdsSet.has(survey.id)) && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleApproveSurveyLead(survey)}
                                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs shadow-md shadow-emerald-600/30 cursor-pointer transition-all hover:scale-[1.02]"
                                      >
                                        <CheckCircle2 className="w-3.5 h-3.5" />
                                        <span>{isApproved ? '🚀 Publish to Website Live' : '✓ Approve & Publish Live'}</span>
                                      </button>

                                      <button
                                        type="button"
                                        onClick={() => handleConvertSurveyToForm(survey)}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 font-bold text-xs cursor-pointer"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                        <span>Customize &amp; Publish</span>
                                      </button>

                                      {!isApproved && (
                                        <button
                                          type="button"
                                          onClick={() => handleMarkLeadApprovedOnly(survey)}
                                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-800 border border-slate-200 font-bold text-xs cursor-pointer"
                                          title="Hide from Pending without posting on website"
                                        >
                                          <CheckCircle2 className="w-3.5 h-3.5" />
                                          <span>Hide (Don't Post)</span>
                                        </button>
                                      )}
                                    </>
                                  )}

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteLead(survey.id)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 font-bold text-xs cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </div>

                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: WEBSITE LEADS & CUSTOMER SUBMISSIONS */}
              {activeTab === 'leads' && (
                <div className="space-y-4">
                  {/* Share Direct Owner Link Banner */}
                  <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-blue-50 border border-emerald-300/80 p-3.5 sm:p-4 rounded-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-3 shadow-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500 text-slate-950 px-2 py-0.5 rounded-full">
                          📲 Client Sharing Link
                        </span>
                        <span className="font-extrabold text-xs sm:text-sm text-slate-900">
                          Direct Link for Property Owners to Add Listings
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-1">
                        Send this direct link to any property owner on WhatsApp. When they click it, the mobile OTP login &amp; property posting form opens automatically.
                      </p>
                    </div>

                    <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const link = `${window.location.origin}/#post`;
                          navigator.clipboard.writeText(link);
                          alert(`✅ Copied to clipboard!\n\nLink: ${link}\n\nYou can now paste and send it to your client on WhatsApp.`);
                        }}
                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer"
                      >
                        <span>📋 Copy Link</span>
                      </button>

                      <a
                        href={`https://api.whatsapp.com/send?text=${encodeURIComponent("Namaste! Agar aap Gurdaspur me apni property (Makaan, Plot, Kothi, Shop, Zameen) bechna ya rent par dena chahte hain, toh neeche diye direct link par click karke details add karein:\n\n👉 https://gurdaspurproperty.in/#post\n\n- Gurdaspur Property Consultants")}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 md:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-[#25D366] hover:bg-[#20ba5a] text-white rounded-xl font-bold text-xs shadow-xs transition-all cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5 fill-white text-[#25D366]" />
                        <span>Send on WhatsApp</span>
                      </a>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-blue-50/70 border border-blue-200/80 p-4 rounded-2xl">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-black uppercase tracking-wider bg-blue-200 text-blue-900 px-2 py-0.5 rounded-full">
                          Customer Portal
                        </span>
                        <h3 className="font-extrabold text-sm text-slate-900 font-['Outfit']">
                          Website Customer &amp; Seller Submissions
                        </h3>
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Verify OTP-authenticated listings &amp; 1-click publish to www.gurdaspurproperty.in
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-blue-200 shadow-2xs shrink-0">
                      <button
                        onClick={() => setLeadFilter('all')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          leadFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        All ({webLeads.length})
                      </button>
                      <button
                        onClick={() => setLeadFilter('pending')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          leadFilter === 'pending' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        Pending ({pendingLeadsCount})
                      </button>
                      <button
                        onClick={() => setLeadFilter('approved')}
                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                          leadFilter === 'approved' ? 'bg-emerald-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        Live ({webLeads.length - pendingLeadsCount})
                      </button>
                    </div>
                  </div>

                  {webLeads.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 text-xs">
                      No website leads received yet. As soon as a user verifies their phone with OTP and submits the "Post Property" form, it will appear here for your approval.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {webLeads
                        .filter(l => {
                          if (leadFilter === 'pending') return l.surveyStatus !== 'approved' && l.status !== 'approved';
                          if (leadFilter === 'approved') return l.surveyStatus === 'approved' || l.status === 'approved';
                          return true;
                        })
                        .map(lead => {
                          const cleanLeadPhone = lead.phone?.replace(/[^0-9]/g, '');
                          const isApproved = lead.surveyStatus === 'approved' || lead.status === 'approved';
                          return (
                            <div 
                              key={lead.id} 
                              className={`p-4 rounded-2xl border-2 transition-all shadow-xs space-y-3 ${
                                isApproved ? 'bg-white border-slate-200' : 'bg-amber-50/20 border-amber-300'
                              }`}
                            >
                              
                              {/* Top Badge & ID Row */}
                              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-extrabold text-sm text-slate-900">{lead.name}</span>
                                  <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                                    {lead.ownerRole || 'Owner'}
                                  </span>
                                  {lead.otpVerified && (
                                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300 px-2 py-0.5 rounded-full flex items-center gap-1">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                      <span>OTP Verified Phone (+91 {lead.phone})</span>
                                    </span>
                                  )}
                                  <span className="text-[10px] font-mono text-slate-400">{lead.id}</span>
                                </div>

                                <div className="flex items-center gap-2">
                                  {isApproved ? (
                                    <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                      <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                      <span>Approved &amp; Live on Website</span>
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300 px-2.5 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                                      <Clock className="w-3 h-3 text-amber-700" />
                                      <span>Pending Owner Approval</span>
                                    </span>
                                  )}
                                  <span className="text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-800 border border-rose-200 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                                    <Lock className="w-3 h-3 text-rose-600" />
                                    <span>Confidential Lead</span>
                                  </span>
                                </div>
                              </div>

                            {/* Middle Details Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-700">
                              
                              {/* Left Specs */}
                              <div className="space-y-1">
                                <div><strong>Property Type:</strong> <span className="uppercase font-bold text-slate-900">{lead.category || 'plot'}</span> ({lead.purpose === 'rent' ? 'For Rent' : 'For Sale'})</div>
                                <div><strong>General Locality:</strong> <span className="font-semibold text-slate-900">{lead.locality || 'Gurdaspur'}</span> {lead.subArea ? `(${lead.subArea})` : ''}</div>
                                <div><strong>Size & Dimensions:</strong> <span className="font-bold text-slate-900">{lead.size || 'N/A'}</span> {lead.dimensions ? `• ${lead.dimensions}` : ''}</div>
                                <div><strong>Expected Price:</strong> <span className="font-black text-emerald-700 text-sm">₹{lead.price || 'N/A'}</span> {lead.isNegotiable ? '(Negotiable)' : ''}</div>
                              </div>

                              {/* Right Private Location & Documents */}
                              <div className="space-y-1.5 bg-rose-50/70 border border-rose-200/80 rounded-xl p-2.5">
                                <div className="text-[10px] uppercase font-black text-rose-700 flex items-center gap-1">
                                  <Lock className="w-3 h-3 text-rose-600" />
                                  <span>Strictly Private Location (Not on website):</span>
                                </div>
                                <div className="font-bold text-xs text-slate-900">
                                  {lead.exactLocation || 'Shared on Call/WhatsApp'}
                                </div>
                                {lead.registryStatus && (
                                  <div className="text-[11px] text-slate-600 pt-1 border-t border-rose-200/60">
                                    <strong>Registry:</strong> {lead.registryStatus}
                                  </div>
                                )}
                              </div>

                            </div>

                            {/* Extended Parameters & Dimensions Breakdown */}
                            {(lead.frontWidth || lead.coveredArea || lead.bedrooms || lead.propertyCondition || (lead.nearbyFacilities && lead.nearbyFacilities.length > 0)) && (
                              <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100 text-xs text-slate-700 space-y-2">
                                <div className="text-[10px] uppercase font-bold text-blue-800 flex items-center justify-between">
                                  <div className="flex items-center gap-1.5">
                                    <Ruler className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Detailed Parameters & Living Space:</span>
                                  </div>
                                  <span className="bg-blue-200 text-blue-900 text-[9px] px-2 py-0.5 rounded-full font-bold uppercase">
                                    {lead.category || 'Property'}
                                  </span>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
                                  {(lead.frontWidth || lead.depth || lead.dimensions) && (
                                    <div className="bg-white p-2 rounded-lg border border-blue-100">
                                      <span className="text-slate-400 block text-[9px] font-bold uppercase">Front & Depth</span>
                                      <span className="font-bold text-slate-800">
                                        {lead.frontWidth && lead.depth 
                                          ? `${lead.frontWidth} Ft Front × ${lead.depth} Ft Depth` 
                                          : (lead.dimensions || `${lead.frontWidth || '0'} Ft Frontage`)}
                                      </span>
                                    </div>
                                  )}
                                  {(lead.coveredArea || lead.openArea) && (
                                    <div className="bg-white p-2 rounded-lg border border-blue-100">
                                      <span className="text-slate-400 block text-[9px] font-bold uppercase">Covered / Open</span>
                                      <span className="font-bold text-slate-800">
                                        {lead.coveredArea ? `${lead.coveredArea} Sq.Ft` : ''}
                                        {lead.openArea ? ` • Open: ${lead.openArea} Sq.Ft` : ''}
                                      </span>
                                    </div>
                                  )}
                                  {(lead.bedrooms || lead.bathrooms || lead.kitchen) && (
                                    <div className="bg-white p-2 rounded-lg border border-blue-100">
                                      <span className="text-slate-400 block text-[9px] font-bold uppercase">Rooms</span>
                                      <span className="font-bold text-slate-800">
                                        {lead.bedrooms ? `${lead.bedrooms} Bed` : ''}
                                        {lead.bathrooms ? ` • ${lead.bathrooms} Bath` : ''}
                                        {lead.kitchen ? ` • ${lead.kitchen}` : ''}
                                      </span>
                                    </div>
                                  )}
                                  {(lead.furnishingStatus || lead.propertyCondition) && (
                                    <div className="bg-white p-2 rounded-lg border border-blue-100">
                                      <span className="text-slate-400 block text-[9px] font-bold uppercase">Condition</span>
                                      <span className="font-bold text-slate-800">
                                        {lead.furnishingStatus || ''} {lead.propertyCondition ? `(${lead.propertyCondition})` : ''}
                                      </span>
                                    </div>
                                  )}
                                  {(lead.floors || lead.lift || lead.parking) && (
                                    <div className="bg-white p-2 rounded-lg border border-blue-100">
                                      <span className="text-slate-400 block text-[9px] font-bold uppercase">Floors / Parking</span>
                                      <span className="font-bold text-slate-800">
                                        {lead.floors ? `${lead.floors} Floors` : ''}
                                        {lead.parking ? ` • ${lead.parking}` : ''}
                                      </span>
                                    </div>
                                  )}
                                  {(lead.waterSupply || lead.electricity || lead.sewerage || lead.boundaryWall) && (
                                    <div className="bg-white p-2 rounded-lg border border-blue-100">
                                      <span className="text-slate-400 block text-[9px] font-bold uppercase">Utilities</span>
                                      <span className="font-bold text-slate-800">
                                        {lead.waterSupply || ''} {lead.boundaryWall ? ` • Wall: ${lead.boundaryWall}` : ''}
                                      </span>
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                                  {lead.isCorner && (
                                    <span className="text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-200 px-2 py-0.5 rounded-full">
                                      Corner Property
                                    </span>
                                  )}
                                  {lead.gatedSociety && (
                                    <span className="text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-200 px-2 py-0.5 rounded-full">
                                      Gated Society
                                    </span>
                                  )}
                                  {lead.nearbyFacilities && lead.nearbyFacilities.map((fac, idx) => (
                                    <span key={idx} className="text-[10px] font-medium bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-full shadow-2xs">
                                      ✓ {fac}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}

                            {/* Property Documents Checklist */}
                            {lead.documents && (
                              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2">
                                <div className="text-[10px] uppercase font-bold text-slate-600 flex items-center justify-between">
                                  <span className="flex items-center gap-1.5">
                                    <FileCheck2 className="w-3.5 h-3.5 text-emerald-600" />
                                    Property Legal Documents Status (Submitted by Seller)
                                  </span>
                                  <span className="text-[9px] bg-slate-200 text-slate-700 px-2 py-0.5 rounded font-mono font-bold">
                                    8 Documents
                                  </span>
                                </div>
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                  {DOCUMENT_KEYS.map(doc => {
                                    const status = lead.documents[doc.id] || 'Not Checked';
                                    const opt = STATUS_OPTIONS.find(o => o.value === status) || STATUS_OPTIONS[2];
                                    return (
                                      <div key={doc.id} className="bg-white p-2 rounded-lg border border-slate-200 text-[11px] flex flex-col justify-between">
                                        <div className="text-slate-600 font-semibold truncate">{doc.name}</div>
                                        <span className={`inline-block mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded border text-center ${opt.badgeClass}`}>
                                          {status}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            )}

                            {lead.notes && (
                              <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-100 text-xs text-slate-600 italic">
                                "{lead.notes}"
                              </div>
                            )}

                            {/* Customer Uploaded Photos Preview (up to 15 photos) */}
                            <div className="space-y-2 bg-slate-50 p-3.5 rounded-2xl border border-slate-200">
                              <div className="text-[10px] uppercase font-bold text-slate-600 flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <Camera className="w-3.5 h-3.5 text-blue-600" />
                                  <span>Customer Uploaded Photos ({(lead.images || []).length} / 15 Photos):</span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <span className="text-[10px] text-slate-400 hidden sm:inline">Click thumbnail to view full resolution</span>
                                  <label 
                                    htmlFor={`add-photos-${lead.id}`}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer shadow-xs transition-colors"
                                    title="Add more photos from device"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>+ Add Photos</span>
                                  </label>
                                  <input
                                    type="file"
                                    id={`add-photos-${lead.id}`}
                                    multiple
                                    accept="image/*"
                                    onChange={(e) => handleAddPhotosToLead(lead.id, e)}
                                    className="hidden"
                                  />
                                </div>
                              </div>

                              {lead.images && lead.images.length > 0 ? (
                                <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-8 gap-2 pt-1">
                                  {lead.images.map((img, i) => (
                                    <div 
                                      key={i} 
                                      className="relative aspect-square rounded-lg overflow-hidden border border-slate-300 shadow-2xs group bg-slate-900"
                                    >
                                      <a 
                                        href={typeof img === 'string' ? img : (img?.url || img?.dataUrl || '')} 
                                        target="_blank" 
                                        rel="noopener noreferrer" 
                                        className="block w-full h-full"
                                        title={`View Photo #${i + 1} in full resolution`}
                                      >
                                        <img src={typeof img === 'string' ? img : (img?.url || img?.dataUrl || '')} alt={`Upload ${i + 1}`} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                                      </a>
                                      
                                      <span className="absolute bottom-0.5 left-0.5 bg-black/75 text-[8px] text-white px-1 rounded font-mono">
                                        #{i + 1}
                                      </span>
                                      {typeof img === 'object' && img?.tag && (
                                        <span className="absolute bottom-0 inset-x-0 bg-black/85 text-[7px] text-white text-center font-bold px-0.5 py-0.5 truncate">
                                          {img.tag}
                                        </span>
                                      )}

                                      {/* Delete Photo Button (Top Right) */}
                                      <button
                                        type="button"
                                        onClick={(e) => handleDeleteLeadPhoto(lead.id, i, e)}
                                        className="absolute top-0.5 right-0.5 p-1 bg-red-600/90 hover:bg-red-700 text-white rounded-md shadow-md cursor-pointer transition-all hover:scale-110"
                                        title={`Delete Photo #${i + 1}`}
                                      >
                                        <Trash2 className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ))}

                                  {/* Add photo card inside grid if under limit */}
                                  {(lead.images || []).length < 15 && (
                                    <label
                                      htmlFor={`add-photos-${lead.id}`}
                                      className="aspect-square rounded-lg border-2 border-dashed border-emerald-400 bg-emerald-50/60 hover:bg-emerald-100 flex flex-col items-center justify-center text-emerald-800 cursor-pointer transition-all gap-0.5 text-center p-1"
                                      title="Add photo"
                                    >
                                      <Plus className="w-4 h-4 text-emerald-600" />
                                      <span className="text-[9px] font-black uppercase leading-none">Add</span>
                                    </label>
                                  )}
                                </div>
                              ) : (
                                <div className="py-4 text-center border-2 border-dashed border-slate-200 rounded-xl bg-white">
                                  <p className="text-[11px] text-slate-500 mb-1.5">No photos attached yet.</p>
                                  <label
                                    htmlFor={`add-photos-${lead.id}`}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer shadow-xs"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                    <span>+ Upload Property Photos</span>
                                  </label>
                                </div>
                              )}
                            </div>

                            {/* Customer Video Walkthrough Section */}
                            {(lead.videoUrl || lead.videoFile) ? (
                              <div className="bg-purple-50/70 border border-purple-200 rounded-xl p-3 space-y-2">
                                <div className="text-[10px] uppercase font-black text-purple-900 flex items-center justify-between">
                                  <div className="flex items-center gap-1.5">
                                    <Video className="w-3.5 h-3.5 text-purple-600" />
                                    <span>Customer Video Walkthrough</span>
                                  </div>
                                  <span className="bg-purple-200 text-purple-900 text-[9px] px-2 py-0.5 rounded-full font-bold">
                                    Walkthrough Available
                                  </span>
                                </div>

                                {lead.videoUrl && (
                                  <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-2.5 rounded-lg border border-purple-200">
                                    <div className="text-xs text-slate-700 truncate font-mono text-[11px] max-w-sm">
                                      {lead.videoUrl}
                                    </div>
                                    <a
                                      href={lead.videoUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-lg shrink-0 shadow-xs"
                                    >
                                      <Play className="w-3.5 h-3.5 fill-white" />
                                      <span>Watch Walkthrough Video</span>
                                    </a>
                                  </div>
                                )}

                                {lead.videoFile && (
                                  <div className="bg-white p-2.5 rounded-lg border border-purple-200 space-y-2">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="font-bold text-slate-800 truncate">{lead.videoFile.name}</span>
                                      <span className="text-[10px] text-slate-500 font-medium">{lead.videoFile.size}</span>
                                    </div>
                                    {(lead.videoFile.url || lead.videoFile.dataUrl || hydratedVideos[lead.id]) ? (
                                      <video 
                                        src={lead.videoFile.url || lead.videoFile.dataUrl || hydratedVideos[lead.id]} 
                                        controls 
                                        playsInline
                                        className="w-full max-h-48 rounded-lg bg-black object-contain shadow-inner"
                                      />
                                    ) : (
                                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
                                        <span>Customer phone par saved hai — WhatsApp par mangwa sakte hain.</span>
                                        <a
                                          href={`https://wa.me/${cleanLeadPhone}?text=${encodeURIComponent(`Hello ${lead.name}, please send the walkthrough video (${lead.videoFile.name}) for your property in ${lead.locality}.`)}`}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-emerald-700 font-bold hover:underline"
                                        >
                                          Request on WhatsApp →
                                        </a>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="bg-slate-50 border border-slate-100 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                                <div className="flex items-center gap-1.5">
                                  <Video className="w-3.5 h-3.5 text-slate-400" />
                                  <span>No video attached by customer yet.</span>
                                </div>
                                <a
                                  href={`https://wa.me/${cleanLeadPhone}?text=${encodeURIComponent(`Hello ${lead.name}, please share a short video walkthrough of your property in ${lead.locality} on WhatsApp so we can attract serious verified buyers.`)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] font-bold text-emerald-700 hover:underline flex items-center gap-1"
                                >
                                  <MessageCircle className="w-3 h-3 text-emerald-600" />
                                  <span>Request Video on WhatsApp</span>
                                </a>
                              </div>
                            )}

                            {/* Inline Edit Form (when active) */}
                            {editingLeadId === lead.id && editLeadForm && (
                              <form onSubmit={(e) => handleSaveEditLead(lead.id, e)} className="p-4 bg-amber-50/70 rounded-xl border border-amber-200 space-y-3">
                                <div className="flex items-center justify-between border-b border-amber-200 pb-2">
                                  <h4 className="text-xs font-bold text-amber-900 uppercase">Edit Lead Details ({lead.id})</h4>
                                  <button type="button" onClick={() => setEditingLeadId(null)} className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer">Cancel</button>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Owner Name</label>
                                    <input 
                                      type="text" 
                                      value={editLeadForm.name} 
                                      onChange={(e) => setEditLeadForm({ ...editLeadForm, name: e.target.value })} 
                                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium" 
                                      required 
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Phone Number</label>
                                    <input 
                                      type="text" 
                                      value={editLeadForm.phone} 
                                      onChange={(e) => setEditLeadForm({ ...editLeadForm, phone: e.target.value })} 
                                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium" 
                                      required 
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Expected Price (₹)</label>
                                    <input 
                                      type="text" 
                                      value={editLeadForm.price} 
                                      onChange={(e) => setEditLeadForm({ ...editLeadForm, price: e.target.value })} 
                                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium" 
                                      required 
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Size & Unit</label>
                                    <input 
                                      type="text" 
                                      value={editLeadForm.size} 
                                      onChange={(e) => setEditLeadForm({ ...editLeadForm, size: e.target.value })} 
                                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium" 
                                      required 
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Location / Landmark</label>
                                    <input 
                                      type="text" 
                                      value={editLeadForm.subArea} 
                                      onChange={(e) => setEditLeadForm({ ...editLeadForm, subArea: e.target.value })} 
                                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium" 
                                    />
                                  </div>
                                  <div>
                                    <LocalitySelectInput
                                      value={editLeadForm.locality}
                                      onChange={(val) => setEditLeadForm({ ...editLeadForm, locality: val })}
                                      label="Side Area / Locality"
                                      placeholder="e.g. Kalanaur Road, Batala"
                                      labelClassName="block text-[10px] font-bold uppercase text-slate-500"
                                      selectClassName="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium"
                                      inputClassName="w-full bg-emerald-50/50 border border-emerald-400 rounded-lg px-2.5 py-1.5 text-xs font-medium focus:outline-none"
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Private Location (House #, Khasra #)</label>
                                    <input 
                                      type="text" 
                                      value={editLeadForm.exactLocation} 
                                      onChange={(e) => setEditLeadForm({ ...editLeadForm, exactLocation: e.target.value })} 
                                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium" 
                                    />
                                  </div>
                                  <div className="sm:col-span-2">
                                    <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">Description / Notes</label>
                                    <textarea 
                                      rows="2" 
                                      value={editLeadForm.notes} 
                                      onChange={(e) => setEditLeadForm({ ...editLeadForm, notes: e.target.value })} 
                                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium" 
                                    />
                                  </div>
                                </div>
                                <div className="flex justify-end gap-2 pt-1">
                                  <button type="button" onClick={() => setEditingLeadId(null)} className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer">Cancel</button>
                                  <button type="submit" className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">Save Changes</button>
                                </div>
                              </form>
                            )}

                            {/* Action Row */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                              <div className="flex items-center gap-2">
                                <a
                                  href={`https://wa.me/${cleanLeadPhone}?text=${encodeURIComponent(`Hello ${lead.name}, I am contacting you from Gurdaspur Property Consultants regarding your ${lead.size || ''} ${lead.category || 'property'} on ${lead.locality}.`)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 fill-white text-emerald-600" />
                                  <span>WhatsApp Owner ({lead.phone})</span>
                                </a>

                                <a
                                  href={`tel:${lead.phone}`}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs"
                                >
                                  <Phone className="w-3.5 h-3.5 text-slate-600" />
                                  <span>Call</span>
                                </a>
                              </div>

                              <div className="flex flex-wrap items-center gap-2">
                                {!isApproved && (
                                  <button
                                    type="button"
                                    onClick={() => handleApproveCustomerSubmission(lead)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md transition-all hover:scale-105 cursor-pointer"
                                    title="Approve and immediately publish this listing live to www.gurdaspurproperty.in"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>✅ 1-Click Approve &amp; Publish Live</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleStartEditLead(lead)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 font-bold text-xs transition-colors cursor-pointer"
                                  title="Edit lead details"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Edit</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleConvertLeadToProperty(lead)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 text-[#005ca8] hover:bg-blue-100 border border-blue-200 font-bold text-xs transition-colors cursor-pointer"
                                  title="Open in Property Form for review"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Review in Form</span>
                                </button>

                                {!isApproved && (
                                  <button
                                    type="button"
                                    onClick={() => handleMarkLeadApprovedOnly(lead)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-800 border border-slate-200 font-bold text-xs transition-colors cursor-pointer"
                                    title="Hide from Pending without posting on website"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Hide (Don't Post)</span>
                                  </button>
                                )}
                                {isApproved && !publishedLeadIdsSet.has(lead.id) && (
                                  <button
                                    type="button"
                                    onClick={() => handleApproveCustomerSubmission(lead)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs shadow-md cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>🚀 Publish to Website Live</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => handleDeleteLead(lead.id)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 font-bold text-xs transition-colors cursor-pointer"
                                  title="Permanently delete this lead"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  <span>Delete Lead</span>
                                </button>
                              </div>
                            </div>

                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* TAB: STAFF ID BADGE & VISITING CARDS */}
              {activeTab === 'id_cards' && (
                <div>
                  <ExecutiveIdCardKit settings={settings} />
                </div>
              )}

              {/* TAB 3: PORTAL SETTINGS */}
              {activeTab === 'settings' && (
                <div className="max-w-xl">
                  <h3 className="font-bold text-sm text-slate-800 mb-1">Consultant & Contact Information</h3>
                  <p className="text-xs text-slate-400 mb-4">Update WhatsApp number and agency contact details</p>

                  <form onSubmit={handleSaveSettings} className="space-y-3">
                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                        Agency / Consultant Name
                      </label>
                      <input
                        type="text"
                        value={settingsForm.consultantName}
                        onChange={(e) => setSettingsForm({ ...settingsForm, consultantName: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                          WhatsApp Number (with country code, e.g. 919888812345)
                        </label>
                        <input
                          type="text"
                          value={settingsForm.whatsappNumber}
                          onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                          Calling Phone Number (Display)
                        </label>
                        <input
                          type="text"
                          value={settingsForm.primaryPhone}
                          onChange={(e) => setSettingsForm({ ...settingsForm, primaryPhone: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                        Gurdaspur Office Address
                      </label>
                      <input
                        type="text"
                        value={settingsForm.officeAddress}
                        onChange={(e) => setSettingsForm({ ...settingsForm, officeAddress: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                          Email Address
                        </label>
                        <input
                          type="email"
                          value={settingsForm.email}
                          onChange={(e) => setSettingsForm({ ...settingsForm, email: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-bold uppercase text-slate-500 mb-1">
                          Master Admin PIN Code
                        </label>
                        <input
                          type="text"
                          value={settingsForm.adminPin}
                          onChange={(e) => setSettingsForm({ ...settingsForm, adminPin: e.target.value })}
                          className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800"
                        />
                        <span className="text-[10px] text-slate-400 block mt-1">Default: 4051# (Owner master control)</span>
                      </div>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
                      <label className="block text-xs font-bold uppercase text-emerald-800 mb-1 flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Field Surveyor PIN Code (Door-to-Door Staff)</span>
                      </label>
                      <input
                        type="text"
                        value={settingsForm.surveyorPin || '2026#'}
                        onChange={(e) => setSettingsForm({ ...settingsForm, surveyorPin: e.target.value })}
                        className="w-full max-w-xs bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800"
                      />
                      <p className="text-[11px] text-slate-500 mt-1.5">
                        Give this PIN to your field executive. It unlocks only the mobile survey form with GPS proof and camera uploads, keeping your financial settings and live website listings protected.
                      </p>
                    </div>

                    {/* Auto-Publish Executive Surveys Toggle */}
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5 cursor-pointer">
                          <span>Auto-Publish Field Executive Surveys</span>
                          <span className="text-[10px] bg-emerald-200 text-emerald-900 font-extrabold px-1.5 py-0.5 rounded">Instant Live</span>
                        </label>
                        <input
                          type="checkbox"
                          checked={!!settingsForm.autoPublishSurveys}
                          onChange={(e) => setSettingsForm({ ...settingsForm, autoPublishSurveys: e.target.checked })}
                          className="w-5 h-5 accent-emerald-600 rounded cursor-pointer"
                        />
                      </div>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        When enabled, any property surveyed by your executive on mobile will publish directly to www.gurdaspurproperty.in immediately without waiting for manual approval.
                      </p>
                    </div>

                    {/* Fast2SMS Gateway Configuration */}
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-bold uppercase text-slate-800 flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Fast2SMS API Key (Real Cellular SMS OTP)</span>
                        </label>
                        <a 
                          href="https://www.fast2sms.com" 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-[10px] font-bold text-emerald-700 hover:underline flex items-center gap-0.5"
                        >
                          <span>Get Free Fast2SMS Key ↗</span>
                        </a>
                      </div>
                      <input
                        type="password"
                        placeholder="Paste your Fast2SMS authorization API key here..."
                        value={settingsForm.fast2smsApiKey || ''}
                        onChange={(e) => setSettingsForm({ ...settingsForm, fast2smsApiKey: e.target.value })}
                        className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-800"
                      />
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        To deliver real physical 4-digit SMS OTPs directly to Indian mobile phone numbers (+91), register free on <strong>fast2sms.com</strong>, copy your API Key, and paste it here. If left empty, customers verify via 1-click WhatsApp or demo OTP.
                      </p>
                    </div>

                    {/* Database Backup & Disaster Recovery Control */}
                    <div className="bg-slate-900 text-white rounded-2xl p-4 border border-slate-800 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Shield className="w-4 h-4 text-emerald-400" />
                          <h4 className="text-xs font-black uppercase tracking-wider text-white">
                            Data Protection & Disaster Recovery
                          </h4>
                        </div>
                        <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full font-bold">
                          Cloud + Email Protected
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Every post, survey & inquiry is auto-emailed to <strong>{settings.email || 'navkiransharma@gmail.com'}</strong> and synced to the cloud bin. You can also download an offline backup file anytime.
                      </p>

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleDownloadAllExcel}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer hover:scale-[1.02]"
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          <span>Download All Data (Excel .CSV)</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleDownloadBackup}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer hover:scale-[1.02]"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download Offline Backup (.JSON)</span>
                        </button>

                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white border border-slate-700 font-bold text-xs rounded-xl transition-all cursor-pointer">
                          <Upload className="w-3.5 h-3.5 text-blue-400" />
                          <span>Restore From Backup File</span>
                          <input
                            type="file"
                            accept=".json"
                            onChange={handleRestoreBackup}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between">
                      <button
                        type="submit"
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-600/30 cursor-pointer"
                      >
                        <Save className="w-4 h-4" />
                        Save Settings
                      </button>

                      {settingsSaved && (
                        <span className="text-xs text-emerald-600 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4" />
                          Saved successfully!
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={handleResetData}
                        className="text-xs text-red-500 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCcw className="w-3.5 h-3.5" />
                        Reset All Demo Data
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
