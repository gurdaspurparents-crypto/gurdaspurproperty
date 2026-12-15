import React, { useState, useEffect } from 'react';
import { 
  MapPin, 
  Camera, 
  Upload, 
  CheckCircle2, 
  Phone, 
  User, 
  Home, 
  Building2, 
  IndianRupee, 
  Loader2, 
  ShieldCheck, 
  ExternalLink, 
  LogOut, 
  PlusCircle, 
  Trash2, 
  Sparkles,
  Zap,
  Car,
  Droplets,
  Users,
  Video,
  Play,
  Film,
  Compass,
  FileVideo,
  Layers,
  AlertCircle,
  MessageCircle,
  RefreshCcw,
  Download,
  FileSpreadsheet,
  Edit3,
  X
} from 'lucide-react';
import { GURDASPUR_LOCALITIES } from '../data/initialProperties';
import { addLead, updateLead, getLeads, getProperties, saveProperties, pushCloudData, syncCloudData, formatIndianPriceLabel, computeSqftFromArea, formatCitySuffix, hasNonGurdaspurCityName } from '../utils/storage';
import { exportAllDataToExcel } from '../utils/excelExport';
import { sendFieldSurveyNotification } from '../utils/notificationService';
import PropertyParametersSection from './PropertyParametersSection';
import PropertyDocumentsSection from './PropertyDocumentsSection';
import PropertyMediaSection from './PropertyMediaSection';
import LocalitySelectInput from './LocalitySelectInput';

export default function FieldSurveyPortal({ settings, onSurveySubmitted, onLogout }) {
  // Executive Identity
  const [surveyorName, setSurveyorName] = useState(
    localStorage.getItem('gp_surveyor_name') || 'Field Executive 1'
  );
  const [surveyorPhone, setSurveyorPhone] = useState(
    localStorage.getItem('gp_surveyor_phone') || ''
  );
  const [isSyncingPhone, setIsSyncingPhone] = useState(false);
  const [isExportingExcel, setIsExportingExcel] = useState(false);
  const [phoneSurveysCount, setPhoneSurveysCount] = useState(0);
  const [surveysList, setSurveysList] = useState([]);
  const [showSurveyList, setShowSurveyList] = useState(false);
  const [editingSurveyId, setEditingSurveyId] = useState(null);

  const handleDownloadExcel = async () => {
    setIsExportingExcel(true);
    try {
      const { leads: syncedLeads, properties: syncedProps } = await syncCloudData();
      const allLeads = syncedLeads || getLeads();
      const allProps = syncedProps || getProperties();
      const { totalRows } = exportAllDataToExcel({
        leads: allLeads,
        properties: allProps,
        fileNamePrefix: 'GurdaspurProperty_Agent_AllData'
      });
      alert(`✅ Excel File Downloaded!\n\nTotal Records Exported: ${totalRows}\n(All Field Surveys, Website Leads & Live Properties included)`);
    } catch (err) {
      const { totalRows } = exportAllDataToExcel({
        leads: getLeads(),
        properties: getProperties(),
        fileNamePrefix: 'GurdaspurProperty_Agent_AllData'
      });
      alert(`✅ Excel File Downloaded (${totalRows} records)!`);
    } finally {
      setIsExportingExcel(false);
    }
  };

  // Sync existing surveys safely with cloud on executive portal load
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const localAll = getLeads();
        if (active) {
          const myLocalSurveys = localAll.filter(l => l.isSurvey || l.type === 'field_survey');
          setPhoneSurveysCount(myLocalSurveys.length);
          setSurveysList(myLocalSurveys);
        }
        const { leads: merged } = await syncCloudData();
        if (active && Array.isArray(merged)) {
          const mySurveys = merged.filter(l => l.isSurvey || l.type === 'field_survey');
          setPhoneSurveysCount(mySurveys.length);
          setSurveysList(mySurveys);
        }
      } catch (e) {
        console.warn("Auto-sync error on executive portal load:", e);
      }
    })();
    return () => { active = false; };
  }, []);

  // GPS Geotag
  const [gpsLocation, setGpsLocation] = useState(null);
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [isLocating, setIsLocating] = useState(false);

  // Property Details
  const [purpose, setPurpose] = useState('rent'); // 'rent' | 'sell'
  const [category, setCategory] = useState('room'); // 'room' | 'kothi' | 'plot' | 'commercial' | 'land'
  const [locality, setLocality] = useState('');
  const [subArea, setSubArea] = useState(''); // Landmark / Street / Colony
  const [exactLocation, setExactLocation] = useState(''); // House No. / Shop No. (Confidential)
  
  // Landlord Contact
  const [ownerName, setOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [alternatePhone, setAlternatePhone] = useState('');
  const [ownerRole, setOwnerRole] = useState('Direct Landlord / Owner');

  // Specs & Dimensions State
  const [size, setSize] = useState('1 Room Set');
  const [dimensions, setDimensions] = useState('');
  const [roadWidth, setRoadWidth] = useState('30 Feet Wide Road');
  const [facing, setFacing] = useState('East');

  const getCategoryDefaults = (cat) => {
    if (cat === 'plot') {
      return { size: '10', unit: 'Marla', frontWidth: '30 Ft', depth: '75 Ft', coveredArea: '' };
    }
    if (cat === 'kothi') {
      return { size: '10', unit: 'Marla', frontWidth: '30 Ft', depth: '75 Ft', coveredArea: '' };
    }
    if (cat === 'commercial') {
      return { size: '250', unit: 'Sq. Ft.', frontWidth: '12 Ft', depth: '25 Ft', coveredArea: '300' };
    }
    if (cat === 'land') {
      return { size: '2', unit: 'Kanal', frontWidth: '', depth: '', coveredArea: '' };
    }
    return { size: '1 Room Set', unit: 'Room Set', frontWidth: '15 Ft', depth: '25 Ft', coveredArea: '375' };
  };

  const applyCategoryDefaults = (cat, nextPurpose) => {
    setCategory(cat);
    const defs = getCategoryDefaults(cat);
    setSize(defs.size);
    setPropertyParams(prev => ({
      ...prev,
      size: defs.size,
      unit: defs.unit,
      frontWidth: defs.frontWidth,
      depth: defs.depth,
      coveredArea: defs.coveredArea
    }));
    if (nextPurpose) setPurpose(nextPurpose);
  };

  // Comprehensive Property Parameters
  const [propertyParams, setPropertyParams] = useState({
    title: '',
    size: '1 Room Set',
    unit: 'Room Set',
    frontWidth: '15 Ft',
    depth: '25 Ft',
    coveredArea: '375',
    openArea: '',
    facing: 'East',
    roadWidth: '30 Feet Wide Road',
    isCorner: false,
    bedrooms: '1',
    bathrooms: '1',
    kitchen: 'Attached Kitchen',
    drawingRoom: 'None',
    diningRoom: 'None',
    floors: 'Single Story (Ground)',
    floorNumber: 'Ground Floor',
    parking: '2-Wheeler Covered',
    furnishingStatus: 'Semi-Furnished',
    balcony: 'None',
    terrace: 'Shared Terrace',
    lift: 'Not Available',
    propertyCondition: 'Well Maintained (1-5 Years)',
    waterSupply: '24x7 Submersible / Borewell',
    electricity: 'Domestic 24x7 Connection',
    sewerage: 'Underground Municipal Sewerage',
    boundaryWall: 'Four-Wall Constructed',
    gatedSociety: false,
    nearbyFacilities: ['Main Bus Stand', 'Local Market / Chowk']
  });

  // Property Documents Verification Checklist
  const [documents, setDocuments] = useState({
    registry: 'Available',
    ownershipProof: 'Available',
    approvedMap: 'Not Checked',
    noc: 'Not Checked',
    propertyTax: 'Not Checked',
    electricityConnection: 'Available',
    bankLoan: 'Available',
    legalDispute: 'Available'
  });
  const [expectedPrice, setExpectedPrice] = useState('');
  const [isNegotiable, setIsNegotiable] = useState(true);

  // Rental Specifics
  const [securityDeposit, setSecurityDeposit] = useState('1 Month Advance');
  const [electricityMeter, setElectricityMeter] = useState('Separate Sub-Meter');
  const [waterSupply, setWaterSupply] = useState('24x7 Submersible');
  const [parking, setParking] = useState('2-Wheeler Inside');
  const [tenantPreference, setTenantPreference] = useState('Family or Working Professional');
  const [kitchenWashroom, setKitchenWashroom] = useState('Attached Washroom & Kitchen');
  const [availableFrom, setAvailableFrom] = useState('Immediately Available');
  const [notes, setNotes] = useState('');

  // Photos (up to 15) & Video Walkthrough
  const [uploadedImages, setUploadedImages] = useState([]);
  const [videoFile, setVideoFile] = useState(null); // { name, size, previewUrl, dataUrl }
  const [videoUrl, setVideoUrl] = useState(''); // YouTube / Drive / Reel link

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [lastSurveyId, setLastSurveyId] = useState('');
  const [cloudSynced, setCloudSynced] = useState(true);

  useEffect(() => {
    localStorage.setItem('gp_surveyor_name', surveyorName);
    if (surveyorPhone) localStorage.setItem('gp_surveyor_phone', surveyorPhone);
  }, [surveyorName, surveyorPhone]);

  // Capture Live GPS Coordinates
  const handleCaptureGPS = () => {
    if (!navigator.geolocation) {
      alert("GPS Geolocation is not supported by this device or browser.");
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        const acc = Math.round(pos.coords.accuracy);
        const url = `https://www.google.com/maps?q=${lat},${lng}`;

        setGpsLocation({ latitude: lat, longitude: lng, accuracy: acc });
        setGoogleMapsUrl(url);
        setIsLocating(false);
      },
      (err) => {
        setIsLocating(false);
        console.warn("GPS error:", err);
        alert("Unable to acquire GPS location. Please ensure location/GPS access is enabled in your phone's browser settings.");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  };

  // Submit Survey
  const handleSubmitSurvey = async (e) => {
    e.preventDefault();

    if (!ownerName.trim()) {
      alert("Please enter the Landlord / Owner Name.");
      return;
    }
    if (!ownerPhone.trim() || ownerPhone.replace(/[^0-9]/g, '').length < 10) {
      alert("Please enter a valid 10-digit mobile number for the landlord.");
      return;
    }
    if (!expectedPrice) {
      alert("Please enter the expected Rent or Sale Price.");
      return;
    }

    setIsSubmitting(true);

    const catDefaults = getCategoryDefaults(category);
    const rawUnit = propertyParams.unit && (category === 'room' || propertyParams.unit !== 'Room Set')
      ? propertyParams.unit
      : catDefaults.unit;
    const rawSize = (size && size.trim() && (category === 'room' || !/room set/i.test(size)))
      ? size.trim()
      : (propertyParams.size && (category === 'room' || !/room set/i.test(propertyParams.size))
        ? propertyParams.size
        : `${catDefaults.size} ${catDefaults.unit}`);
    const catLabel = category === 'commercial' ? 'Shop / Commercial' : category === 'plot' ? 'Plot' : category === 'kothi' ? 'Kothi / House' : category === 'land' ? 'Land' : 'Room Set';
    const cleanLocality = String(locality || '').trim();
    const cleanSubArea = subArea.trim();
    const primaryLocText = cleanSubArea || cleanLocality || 'Gurdaspur';
    const finalTitle = propertyParams.title?.trim() || `${rawSize} ${catLabel} for ${purpose === 'rent' ? 'Rent' : 'Sale'} at ${primaryLocText}`;
    const finalDimensions = propertyParams.frontWidth && propertyParams.depth 
      ? `${propertyParams.frontWidth} Front × ${propertyParams.depth} Depth` 
      : dimensions.trim();

    const rawCovered = parseFloat(propertyParams.coveredArea) || 0;
    const areaDerivedSqft = computeSqftFromArea(rawSize, rawUnit, propertyParams.frontWidth, propertyParams.depth);
    const effectiveCovered = (rawCovered === 2250 && areaDerivedSqft > 0 && areaDerivedSqft !== 2250)
      ? ''
      : (propertyParams.coveredArea || '');

    const surveyData = {
      name: ownerName.trim(),
      phone: ownerPhone.trim(),
      alternatePhone: alternatePhone.trim(),
      ownerRole,
      type: 'field_survey',
      isSurvey: true,
      surveyStatus: 'pending_approval',
      surveyorName: surveyorName.trim(),
      surveyorPhone: surveyorPhone.trim(),
      purpose, // 'rent' or 'sell'
      category,
      locality: cleanLocality,
      subArea: cleanSubArea,
      exactLocation: exactLocation.trim() || cleanSubArea || cleanLocality,
      title: finalTitle,
      size: rawSize,
      unit: rawUnit,
      frontWidth: propertyParams.frontWidth || '',
      depth: propertyParams.depth || '',
      dimensions: finalDimensions,
      coveredArea: effectiveCovered,
      openArea: propertyParams.openArea || '',
      bedrooms: propertyParams.bedrooms || '',
      bathrooms: propertyParams.bathrooms || '',
      kitchen: propertyParams.kitchen || kitchenWashroom || '',
      drawingRoom: propertyParams.drawingRoom || '',
      diningRoom: propertyParams.diningRoom || '',
      floors: propertyParams.floors || '',
      floorNumber: propertyParams.floorNumber || '',
      parking: propertyParams.parking || parking || '',
      furnishingStatus: propertyParams.furnishingStatus || '',
      balcony: propertyParams.balcony || '',
      terrace: propertyParams.terrace || '',
      lift: propertyParams.lift || '',
      propertyCondition: propertyParams.propertyCondition || '',
      waterSupply: propertyParams.waterSupply || waterSupply || '',
      electricity: propertyParams.electricity || electricityMeter || '',
      sewerage: propertyParams.sewerage || '',
      boundaryWall: propertyParams.boundaryWall || '',
      gatedSociety: !!propertyParams.gatedSociety,
      isCorner: !!propertyParams.isCorner,
      nearbyFacilities: propertyParams.nearbyFacilities || [],
      documents: documents,
      roadWidth: propertyParams.roadWidth || roadWidth,
      facing: propertyParams.facing || facing,
      price: expectedPrice,
      isNegotiable,
      securityDeposit: purpose === 'rent' ? securityDeposit : null,
      electricityMeter: purpose === 'rent' ? electricityMeter : null,
      tenantPreference: purpose === 'rent' ? tenantPreference : null,
      kitchenWashroom: purpose === 'rent' ? kitchenWashroom : null,
      availableFrom,
      notes: notes.trim(),
      images: uploadedImages,
      videoFile: videoFile
        ? { name: videoFile.name, size: videoFile.size, url: videoFile.url || '', dataUrl: videoFile.dataUrl || '' }
        : null,
      videoUrl: videoUrl.trim() || videoFile?.url || '',
      gpsCoordinates: gpsLocation,
      googleMapsUrl,
      createdAt: new Date().toISOString()
    };

    if (editingSurveyId) {
      const existingLead = getLeads().find(l => l.id === editingSurveyId);
      const editUpdates = {
        ...surveyData,
        surveyStatus: existingLead?.surveyStatus || 'pending_approval',
        status: existingLead?.status || 'pending_approval',
        createdAt: existingLead?.createdAt || new Date().toISOString()
      };
      const updatedLeads = updateLead(editingSurveyId, editUpdates, true);
      const allProps = getProperties();
      const targetProp = allProps.find(
        p => p.id === existingLead?.publishedPropertyId || p.sourceLeadId === editingSurveyId
      );
      let nextProps = allProps;
      if (targetProp) {
        const cleanImgs = (uploadedImages || [])
          .map(img => (typeof img === 'string' ? img : (img?.url || img?.dataUrl || '')))
          .filter(Boolean);
        const sideLabel = cleanLocality
          ? formatCitySuffix(cleanLocality)
          : (hasNonGurdaspurCityName(cleanSubArea) ? '' : 'Gurdaspur');
        const nextCityArea = cleanSubArea
          ? (sideLabel ? `${cleanSubArea} • ${sideLabel}` : cleanSubArea)
          : (sideLabel || 'Gurdaspur');
        const nextSqft = parseFloat(effectiveCovered) || areaDerivedSqft || targetProp.sqft || 0;
        const priceNum = parseFloat(expectedPrice) || targetProp.price || 0;
        nextProps = allProps.map(p => {
          if (p.id !== targetProp.id) return p;
          return {
            ...p,
            title: finalTitle,
            category,
            purpose: purpose === 'rent' ? 'rent' : 'buy',
            price: priceNum,
            pricePerUnit: formatIndianPriceLabel(priceNum, purpose === 'rent' ? 'rent' : 'buy') || p.pricePerUnit,
            size: rawSize,
            unit: rawUnit,
            sqft: nextSqft,
            frontWidth: propertyParams.frontWidth || '',
            depth: propertyParams.depth || '',
            dimensions: finalDimensions,
            roadWidth: propertyParams.roadWidth || roadWidth,
            facing: propertyParams.facing || facing,
            subArea: cleanSubArea,
            location: cleanLocality || (hasNonGurdaspurCityName(cleanSubArea) ? '' : p.location),
            cityArea: nextCityArea,
            ownerName: ownerName.trim(),
            ownerPhone: ownerPhone.trim(),
            privateAddress: exactLocation.trim() || cleanSubArea,
            description: `Location / Landmark: ${cleanSubArea || primaryLocText}${sideLabel ? ` • Side Area: ${sideLabel}` : ''}. ${finalTitle} available for ${purpose === 'rent' ? 'immediate rent' : 'direct sale'}.`,
            images: cleanImgs.length > 0 ? cleanImgs : p.images,
            imageUrl: cleanImgs[0] || p.imageUrl,
            videoUrl: videoUrl.trim() || videoFile?.url || p.videoUrl || '',
            updatedAt: new Date().toISOString()
          };
        });
        await saveProperties(nextProps, true);
      }
      const syncRes = await pushCloudData(updatedLeads, nextProps);
      const updatedSurveys = updatedLeads.filter(l => l.isSurvey || l.type === 'field_survey');
      setSurveysList(updatedSurveys);
      setPhoneSurveysCount(updatedSurveys.length);
      setLastSurveyId(editingSurveyId);
      setCloudSynced(!!syncRes?.success);
      setEditingSurveyId(null);
      if (onSurveySubmitted) onSurveySubmitted(updatedLeads.find(l => l.id === editingSurveyId));
      setIsSubmitting(false);
      setSubmitted(true);
      return;
    }

    // Save into storage leads & sync to cloud
    const saved = await addLead(surveyData);
    setLastSurveyId(saved?.id || 'SURVEY-' + Date.now().toString().slice(-4));
    setCloudSynced(!!saved?.cloudSynced);
    const updatedSurveys = getLeads().filter(l => l.isSurvey || l.type === 'field_survey');
    setSurveysList(updatedSurveys);
    setPhoneSurveysCount(updatedSurveys.length);

    // Send instant email notification to owner (navkiransharma@gmail.com)
    await sendFieldSurveyNotification(surveyData, settings?.email || 'navkiransharma@gmail.com');

    if (onSurveySubmitted) onSurveySubmitted(saved);

    setIsSubmitting(false);
    setSubmitted(true);
  };

  const handleLoadSurveyForEdit = (survey) => {
    if (!survey) return;
    setEditingSurveyId(survey.id);
    setShowSurveyList(false);
    setSubmitted(false);
    setPurpose(survey.purpose === 'rent' ? 'rent' : 'sell');
    setCategory(survey.category || 'kothi');
    setLocality(survey.locality || '');
    setSubArea(survey.subArea || '');
    setExactLocation(survey.exactLocation || '');
    setOwnerName(survey.name || '');
    setOwnerPhone(survey.phone || '');
    setAlternatePhone(survey.alternatePhone || '');
    setOwnerRole(survey.ownerRole || 'Direct Landlord / Owner');
    setSize(survey.size || '');
    setDimensions(survey.dimensions || '');
    setRoadWidth(survey.roadWidth || '30 Feet Wide Road');
    setFacing(survey.facing || 'East');
    setPropertyParams(prev => ({
      ...prev,
      title: survey.title || '',
      size: survey.size || prev.size,
      unit: survey.unit || prev.unit,
      frontWidth: survey.frontWidth || '',
      depth: survey.depth || '',
      coveredArea: survey.coveredArea || '',
      openArea: survey.openArea || '',
      facing: survey.facing || 'East',
      roadWidth: survey.roadWidth || '30 Feet Wide Road',
      isCorner: !!survey.isCorner,
      bedrooms: survey.bedrooms || prev.bedrooms,
      bathrooms: survey.bathrooms || prev.bathrooms,
      kitchen: survey.kitchen || prev.kitchen,
      drawingRoom: survey.drawingRoom || prev.drawingRoom,
      diningRoom: survey.diningRoom || prev.diningRoom,
      floors: survey.floors || prev.floors,
      floorNumber: survey.floorNumber || prev.floorNumber,
      parking: survey.parking || prev.parking,
      furnishingStatus: survey.furnishingStatus || prev.furnishingStatus,
      balcony: survey.balcony || prev.balcony,
      terrace: survey.terrace || prev.terrace,
      lift: survey.lift || prev.lift,
      propertyCondition: survey.propertyCondition || prev.propertyCondition,
      waterSupply: survey.waterSupply || prev.waterSupply,
      electricity: survey.electricity || prev.electricity,
      sewerage: survey.sewerage || prev.sewerage,
      boundaryWall: survey.boundaryWall || prev.boundaryWall,
      gatedSociety: !!survey.gatedSociety,
      nearbyFacilities: survey.nearbyFacilities || prev.nearbyFacilities
    }));
    if (survey.documents) setDocuments(survey.documents);
    setExpectedPrice(survey.price ? String(survey.price) : '');
    setIsNegotiable(survey.isNegotiable !== false);
    if (survey.securityDeposit) setSecurityDeposit(survey.securityDeposit);
    if (survey.electricityMeter) setElectricityMeter(survey.electricityMeter);
    if (survey.waterSupply) setWaterSupply(survey.waterSupply);
    if (survey.parking) setParking(survey.parking);
    if (survey.tenantPreference) setTenantPreference(survey.tenantPreference);
    if (survey.kitchenWashroom) setKitchenWashroom(survey.kitchenWashroom);
    if (survey.availableFrom) setAvailableFrom(survey.availableFrom);
    setNotes(survey.notes || '');
    setUploadedImages(Array.isArray(survey.images) ? survey.images : []);
    setVideoUrl(survey.videoUrl || survey.videoFile?.url || '');
    setGpsLocation(survey.gpsCoordinates || null);
    setGoogleMapsUrl(survey.googleMapsUrl || '');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetForNext = () => {
    setSubmitted(false);
    setEditingSurveyId(null);
    setOwnerName('');
    setOwnerPhone('');
    setAlternatePhone('');
    setLocality('');
    setSubArea('');
    setExactLocation('');
    setExpectedPrice('');
    setDimensions('');
    setNotes('');
    setUploadedImages([]);
    setVideoFile(null);
    setVideoUrl('');
    setGpsLocation(null);
    setGoogleMapsUrl('');
  };

  return (
    <div className="bg-slate-50 text-slate-900 font-sans max-w-xl mx-auto pb-4">
      
      {/* Surveyor Top Header */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white p-4 sm:p-5 rounded-2xl shadow-md mb-5 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 rounded-full">
              Marketing Field Executive
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-black font-['Outfit'] mt-1 text-white">
            Door-to-Door Property Intake
          </h2>
          <p className="text-xs text-slate-300">
            Log on-site rooms, kothis & plots with live GPS proof & video
          </p>
        </div>

        <button
          onClick={onLogout}
          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white text-xs font-bold transition-colors flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Exit</span>
        </button>
      </div>

      {/* Agent Excel Export & Cloud Sync Actions Bar */}
      <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-3 mb-4 text-white flex flex-wrap items-center justify-between gap-2.5 text-xs shadow-md">
        <div>
          <div className="font-extrabold text-emerald-300 flex items-center gap-1.5">
            <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            <span>Agent Data Export &amp; Sync {phoneSurveysCount > 0 ? `(${phoneSurveysCount} Surveys)` : ''}</span>
          </div>
          <div className="text-[11px] text-slate-300 mt-0.5">
            Download all surveys, leads &amp; properties in Excel (.CSV) or sync to Owner.
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowSurveyList((prev) => !prev)}
            className={`px-3.5 py-1.5 font-extrabold rounded-xl cursor-pointer text-xs flex items-center gap-1.5 shadow-sm transition-all ${
              showSurveyList
                ? 'bg-amber-400 text-slate-950'
                : 'bg-amber-500 hover:bg-amber-400 text-slate-950'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Surveys ({surveysList.length})</span>
          </button>

          <button
            type="button"
            disabled={isExportingExcel}
            onClick={handleDownloadExcel}
            className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 active:scale-95 text-white font-extrabold rounded-xl cursor-pointer text-xs flex items-center gap-1.5 shadow-sm transition-all disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExportingExcel ? 'Preparing...' : 'Download in Excel'}</span>
          </button>

          {phoneSurveysCount > 0 && (
            <button
              type="button"
              disabled={isSyncingPhone}
              onClick={async () => {
                setIsSyncingPhone(true);
                const { leads: syncedLeads } = await syncCloudData();
                if (Array.isArray(syncedLeads)) {
                  const sList = syncedLeads.filter(l => l.isSurvey || l.type === 'field_survey');
                  setSurveysList(sList);
                  setPhoneSurveysCount(sList.length);
                }
                const res = await pushCloudData();
                setIsSyncingPhone(false);
                if (res?.success) {
                  setCloudSynced(true);
                  alert("✅ Synced! All surveys on this phone are now transmitted to the Owner Admin Panel.");
                } else {
                  alert("⚠️ Network issue while syncing to cloud. Please check internet connection and tap Sync again.");
                }
              }}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-white font-extrabold rounded-xl cursor-pointer text-xs flex items-center gap-1.5 shadow-sm transition-all"
            >
              <RefreshCcw className={`w-3.5 h-3.5 ${isSyncingPhone ? 'animate-spin' : ''}`} />
              <span>{isSyncingPhone ? 'Syncing...' : 'Sync to Owner'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Submitted Surveys List for Executive Editing */}
      {showSurveyList && (
        <div className="bg-white border border-amber-300 rounded-2xl p-4 mb-4 shadow-md space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <div>
              <h3 className="text-xs font-black uppercase text-slate-900 flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5 text-amber-600" />
                <span>Submitted Surveys — Tap Edit to Update Location / Area / Photos</span>
              </h3>
              <p className="text-[11px] text-slate-500">Kisi bhi survey ko edit karke Location / Landmark, Side Area ya Size update karein</p>
            </div>
            <button
              type="button"
              onClick={() => setShowSurveyList(false)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          {surveysList.length === 0 ? (
            <div className="text-xs text-slate-500 py-4 text-center">Abhi tak koi survey saved nahi hai.</div>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {surveysList.map((sv) => {
                const isLive = sv.surveyStatus === 'approved' || sv.status === 'approved';
                return (
                  <div
                    key={sv.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-extrabold text-slate-900 truncate">
                        {sv.subArea || sv.locality || sv.title || sv.id}
                        {sv.subArea && sv.locality ? ` • ${sv.locality}` : ''}
                      </div>
                      <div className="text-[11px] text-slate-600 truncate">
                        {sv.title} • {sv.size} • {sv.name} ({sv.phone})
                      </div>
                      <div className="flex items-center gap-1.5 mt-0.5 text-[10px]">
                        <span className="font-mono text-slate-500">{sv.id}</span>
                        <span className={`font-bold px-1.5 py-0.5 rounded ${isLive ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}`}>
                          {isLive ? 'Approved' : 'Pending'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLoadSurveyForEdit(sv)}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-[11px] flex items-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {editingSurveyId && !submitted && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl px-4 py-2.5 mb-4 flex items-center justify-between gap-2 text-xs">
          <div className="font-bold text-amber-950">
            ✏️ Editing Survey <span className="font-mono">{editingSurveyId}</span> — changes save karne par website &amp; Admin queue dono update honge
          </div>
          <button
            type="button"
            onClick={handleResetForNext}
            className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-900 font-bold hover:bg-amber-100 cursor-pointer shrink-0"
          >
            Cancel
          </button>
        </div>
      )}

      {submitted ? (
        /* Success Confirmation Screen */
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-xl text-center space-y-4 animate-in fade-in duration-200">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full">
              Survey Reference: {lastSurveyId}
            </span>
            <h3 className="text-xl font-black text-slate-900 font-['Outfit'] mt-2">
              Survey Successfully Recorded!
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 max-w-sm mx-auto mt-1 leading-relaxed">
              Great work, <strong>{surveyorName}</strong>! The property details for <strong>{ownerName}</strong> at <strong>{subArea || locality}</strong>{subArea && locality ? ` (${locality})` : ''} have been logged with GPS proof and photos.
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs text-slate-700 text-left space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Queue Status:</span>
              <span className="font-bold text-amber-700 bg-amber-100/70 border border-amber-300 px-2 py-0.5 rounded-md">
                Pending Owner Review & Publish
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Owner Cloud Sync:</span>
              {cloudSynced ? (
                <span className="font-bold text-emerald-700">Synced to Admin Panel ✅</span>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await pushCloudData();
                    setCloudSynced(!!res?.success);
                    if (res?.success) alert("✅ Synced to Owner Admin Panel!");
                  }}
                  className="font-bold text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md underline cursor-pointer"
                >
                  Sync Pending — Tap to Retry
                </button>
              )}
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Email Alert:</span>
              <span className="font-semibold text-emerald-700">Dispatched to navkiransharma@gmail.com</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Media Attached:</span>
              <span className="font-semibold text-slate-800">
                {uploadedImages.length} Photos {videoFile ? '+ Walkthrough Video' : videoUrl ? '+ Video Link' : ''}
              </span>
            </div>
            {googleMapsUrl && (
              <div className="flex justify-between items-center pt-1 border-t border-slate-200">
                <span className="text-slate-500">GPS On-Site Proof:</span>
                <a 
                  href={googleMapsUrl} 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="text-emerald-700 font-bold flex items-center gap-1 hover:underline"
                >
                  <span>Verify Google Maps Pin</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
            <a
              href={`https://wa.me/918146526257?text=${encodeURIComponent(
                `📋 *FIELD PROPERTY SURVEY LOGGED*\n\n` +
                `👤 *Surveyor:* ${surveyorName} (${surveyorPhone || 'Field Team'})\n` +
                `📍 *Location / Landmark:* ${subArea || 'Gurdaspur'}\n` +
                `🛣️ *Side Area:* ${locality}\n` +
                `🏠 *Exact Location:* ${exactLocation || 'Recorded on-site'}\n` +
                `👤 *Landlord:* ${ownerName} (📞 ${ownerPhone})\n` +
                `📐 *Specs:* ${propertyParams.size || ''} ${category.toUpperCase()} (${purpose === 'rent' ? 'For Rent' : 'For Sale'})\n` +
                `💰 *Demand:* ₹${expectedPrice}\n` +
                (googleMapsUrl ? `📍 *GPS Google Maps:* ${googleMapsUrl}\n` : '') +
                `📸 *Photos:* ${uploadedImages.length} attached\n\n` +
                `_Check Door Surveys tab in Admin Panel (PIN: 4051#) to 1-Click Approve & Publish Live._`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 fill-white text-[#25D366]" />
              <span>Send Summary to Owner WhatsApp</span>
            </a>

            <button
              onClick={handleResetForNext}
              className="w-full py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Survey Next House / Room</span>
            </button>
          </div>
        </div>
      ) : (
        /* Active Field Survey Form */
        <form onSubmit={handleSubmitSurvey} className="space-y-4">
          
          {/* Section 1: Executive Identity & GPS Physical Proof */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-emerald-600" />
                Step 1: Executive ID & On-Site GPS Proof
              </span>
              <span className="text-[10px] text-slate-400">1 of 7</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Marketing Executive Name *
                </label>
                <input
                  type="text"
                  required
                  value={surveyorName}
                  onChange={(e) => setSurveyorName(e.target.value)}
                  placeholder="e.g. Raman Kumar"
                  className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Executive Mobile Number
                </label>
                <input
                  type="tel"
                  value={surveyorPhone}
                  onChange={(e) => setSurveyorPhone(e.target.value)}
                  placeholder="e.g. 98140XXXXX"
                  className="w-full bg-slate-50 border border-slate-300 focus:border-emerald-600 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-900"
                />
              </div>
            </div>

            {/* 1-Click Live GPS Satellite Tagging */}
            <div className="pt-1">
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                <span>Proof of Physical Visit (GPS Geotag)</span>
                <span className="text-[10px] text-emerald-700 font-semibold">Proves you visited on-site</span>
              </label>

              <button
                type="button"
                onClick={handleCaptureGPS}
                disabled={isLocating}
                className={`w-full py-3 px-3.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  gpsLocation
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-900 text-white shadow-md'
                }`}
              >
                {isLocating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                    <span>Acquiring GPS Satellite Coordinates...</span>
                  </>
                ) : gpsLocation ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>📍 GPS Tagged: {gpsLocation.latitude}, {gpsLocation.longitude} (±{gpsLocation.accuracy}m)</span>
                  </>
                ) : (
                  <>
                    <MapPin className="w-4 h-4 text-emerald-400" />
                    <span>📍 Capture Exact GPS Location (Proof of Visit)</span>
                  </>
                )}
              </button>

              {gpsLocation && (
                <div className="mt-2 text-[11px] bg-emerald-50/80 border border-emerald-200 text-emerald-800 p-2.5 rounded-xl flex items-center justify-between">
                  <span>Coordinates saved. Owner can open this exact location pin on Google Maps.</span>
                  <a href={googleMapsUrl} target="_blank" rel="noopener noreferrer" className="font-bold underline flex items-center gap-1 shrink-0 ml-2">
                    Test Pin <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Property Purpose, Category & Pricing */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-blue-600" />
                Step 2: Listing Purpose, Category & Price
              </span>
              <span className="text-[10px] text-slate-400">2 of 7</span>
            </div>

            {/* Purpose: Rent vs Sell */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1.5">
                Property Deal Type *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => applyCategoryDefaults('room', 'rent')}
                  className={`py-2.5 rounded-xl font-black text-xs border transition-all cursor-pointer ${
                    purpose === 'rent'
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  🔑 FOR RENT (Rooms / Shop / Kothi)
                </button>

                <button
                  type="button"
                  onClick={() => applyCategoryDefaults('kothi', 'sell')}
                  className={`py-2.5 rounded-xl font-black text-xs border transition-all cursor-pointer ${
                    purpose === 'sell'
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  🏡 FOR SALE
                </button>
              </div>
            </div>

            {/* Category Selectable Chips */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1.5">
                Property Category
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'room', label: 'Room Set / Floor' },
                  { id: 'kothi', label: 'Kothi / House' },
                  { id: 'plot', label: 'Plot / Land' },
                  { id: 'commercial', label: 'Shop / Commercial SCO' }
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => applyCategoryDefaults(item.id)}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer truncate ${
                      category === item.id
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Size, Unit & Demand */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Area / Size *
                </label>
                <input
                  type="text"
                  required
                  value={size}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSize(val);
                    setPropertyParams(prev => ({ ...prev, size: val }));
                  }}
                  placeholder={category === 'commercial' ? 'e.g. 250' : category === 'plot' || category === 'kothi' ? 'e.g. 10' : 'e.g. 1 Room Set'}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Area Unit *
                </label>
                <select
                  value={propertyParams.unit || 'Marla'}
                  onChange={(e) => {
                    const nextUnit = e.target.value;
                    setPropertyParams(prev => ({ ...prev, unit: nextUnit }));
                  }}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                >
                  <option value="Marla">Marla</option>
                  <option value="Kanal">Kanal</option>
                  <option value="Gaj">Gaj (Sq. Yard)</option>
                  <option value="Sq. Ft.">Sq. Ft.</option>
                  <option value="Acre">Acre</option>
                  {category === 'room' && <option value="Room Set">Room Set</option>}
                  <option value="BHK">BHK</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {purpose === 'rent' ? 'Monthly Rent (₹)' : 'Total Price (₹)'} *
                </label>
                <input
                  type="number"
                  required
                  value={expectedPrice}
                  onChange={(e) => setExpectedPrice(e.target.value)}
                  placeholder={purpose === 'rent' ? 'e.g. 20000' : 'e.g. 800000'}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-black text-slate-900"
                />
              </div>
            </div>

            {/* Live Clean Format Preview */}
            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="text-emerald-950 font-bold">
                Preview: <span className="text-emerald-700">{size || '—'} {!/marla|kanal|gaj|acre|sq|room|bhk/i.test(String(size)) ? (propertyParams.unit || '') : ''}</span>
                {(() => {
                  const sq = computeSqftFromArea(size, propertyParams.unit, propertyParams.frontWidth, propertyParams.depth);
                  return sq > 0 ? ` (${sq.toLocaleString('en-IN')} Sq. Ft.)` : '';
                })()}
              </span>
              {expectedPrice && (
                <span className="font-black text-emerald-800">
                  Price: {formatIndianPriceLabel(expectedPrice, purpose)}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Front Road Width
                </label>
                {(() => {
                  const presets = [
                    '15 Feet Street',
                    '20 Feet Road',
                    '25 Feet Road',
                    '30 Feet Wide Road',
                    '35 Feet Wide Road',
                    '40 Feet Wide Road',
                    'Main GT / Highway Road'
                  ];
                  const isPreset = presets.includes(roadWidth);
                  return (
                    <div className="space-y-1.5">
                      <select
                        value={isPreset ? roadWidth : '__custom__'}
                        onChange={(e) => {
                          const val = e.target.value;
                          const nextVal = val === '__custom__' ? (isPreset ? '' : roadWidth) : val;
                          setRoadWidth(nextVal);
                          setPropertyParams(prev => ({ ...prev, roadWidth: nextVal }));
                        }}
                        className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900"
                      >
                        {presets.map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                        <option value="__custom__">✏️ Enter Manually (Custom Road Size)...</option>
                      </select>
                      {!isPreset && (
                        <input
                          type="text"
                          value={roadWidth}
                          onChange={(e) => {
                            const val = e.target.value;
                            setRoadWidth(val);
                            setPropertyParams(prev => ({ ...prev, roadWidth: val }));
                          }}
                          placeholder="e.g. 18 Feet Road, 22 Ft Street, 12 Ft Gali"
                          className="w-full bg-emerald-50/50 border border-emerald-400 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
                          autoFocus
                        />
                      )}
                    </div>
                  );
                })()}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Facing Direction
                </label>
                <select
                  value={facing}
                  onChange={(e) => setFacing(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900"
                >
                  <option value="East">East (Sunrise)</option>
                  <option value="North">North</option>
                  <option value="North-East">North-East</option>
                  <option value="South">South</option>
                  <option value="West">West</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="isNegotiableSurvey"
                checked={isNegotiable}
                onChange={(e) => setIsNegotiable(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded"
              />
              <label htmlFor="isNegotiableSurvey" className="text-xs text-slate-700 font-semibold cursor-pointer">
                Landlord is open to minor negotiation with serious parties
              </label>
            </div>

            {/* Rental Extras if Rent */}
            {purpose === 'rent' && (
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200 space-y-2.5 text-xs">
                <span className="font-bold text-slate-800 uppercase text-[10px] block tracking-wider">
                  Rental Specific Checklist
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Security Deposit
                    </label>
                    <input
                      type="text"
                      value={securityDeposit}
                      onChange={(e) => setSecurityDeposit(e.target.value)}
                      placeholder="e.g. 1 Month Advance / ₹10,000"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                      <Zap className="w-3 h-3 text-amber-500" />
                      Electricity Meter
                    </label>
                    <select
                      value={electricityMeter}
                      onChange={(e) => setElectricityMeter(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
                    >
                      <option value="Separate Sub-Meter">Separate Sub-Meter (Pay per unit)</option>
                      <option value="Shared Meter with Owner">Shared with Owner (50-50)</option>
                      <option value="Electricity Included in Rent">Included in Rent</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                      <Users className="w-3 h-3 text-blue-500" />
                      Tenant Preference
                    </label>
                    <select
                      value={tenantPreference}
                      onChange={(e) => setTenantPreference(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
                    >
                      <option value="Family Only">Family Only</option>
                      <option value="Working Professionals / Bank Employees">Working Professionals Only</option>
                      <option value="Students / Bachelors Allowed">Bachelors / Students Allowed</option>
                      <option value="Females / Working Girls Only">Females / Girls Only</option>
                      <option value="Anyone Decent">Anyone Decent</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                      <Car className="w-3 h-3 text-emerald-600" />
                      Parking Facility
                    </label>
                    <select
                      value={parking}
                      onChange={(e) => setParking(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
                    >
                      <option value="Car & 2-Wheeler Inside">Car & 2-Wheeler Inside Gate</option>
                      <option value="2-Wheeler Inside Gate">2-Wheeler Inside Only</option>
                      <option value="Street / Open Parking">Open Street Parking</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Kitchen & Washroom
                    </label>
                    <select
                      value={kitchenWashroom}
                      onChange={(e) => setKitchenWashroom(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800"
                    >
                      <option value="Attached Washroom & Kitchen">Attached Private Washroom & Kitchen</option>
                      <option value="Shared Washroom">Shared Washroom</option>
                      <option value="Room Only (No Kitchen)">Room Only (No Kitchen)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Available From
                    </label>
                    <input
                      type="text"
                      value={availableFrom}
                      onChange={(e) => setAvailableFrom(e.target.value)}
                      placeholder="e.g. Immediately or 1st of month"
                      className="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-800"
                    />
                  </div>
                </div>

              </div>
            )}
          </div>

          {/* Section 3: Detailed Property Parameters (Smart Category Filtered) */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                Step 3: Property Specifications & Amenities
              </span>
              <span className="text-[10px] text-slate-400">3 of 7</span>
            </div>

            <PropertyParametersSection 
              formData={propertyParams} 
              onChange={(updated) => {
                setPropertyParams(updated);
                if (updated.size !== undefined && updated.size !== propertyParams.size) {
                  setSize(updated.size);
                }
                if (updated.roadWidth !== undefined && updated.roadWidth !== propertyParams.roadWidth) {
                  setRoadWidth(updated.roadWidth);
                }
              }} 
              category={category} 
            />
          </div>

          {/* Section 4: Property Document Verification Parameters */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Step 4: Legal Documents & Title Verification
              </span>
              <span className="text-[10px] text-slate-400">4 of 7</span>
            </div>

            <PropertyDocumentsSection 
              documents={documents} 
              onChange={setDocuments} 
            />
          </div>

          {/* Section 5: MEDIA CAPTURE — CATEGORIZED PHOTOS & WALKTHROUGH VIDEO */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-rose-500" />
                Step 5: Categorized Photos & Walkthrough Video
              </span>
              <span className="text-[10px] text-slate-400">5 of 7</span>
            </div>

            <PropertyMediaSection
              images={uploadedImages}
              onImagesChange={setUploadedImages}
              videoFile={videoFile}
              onVideoFileChange={setVideoFile}
              videoUrl={videoUrl}
              onVideoUrlChange={setVideoUrl}
              category={category}
              maxImages={15}
            />
          </div>

          {/* Section 6: Landlord / Owner Contact & Exact Address */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-600" />
                Step 6: Landlord Contact & Location
              </span>
              <span className="text-[10px] text-slate-400">6 of 7</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Landlord / Owner Name *
                </label>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Sardar Balwinder Singh"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Owner Primary Mobile *
                </label>
                <input
                  type="tel"
                  required
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="e.g. 98140XXXXX (10 Digits)"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold text-slate-900"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  WhatsApp / Alternate Number
                </label>
                <input
                  type="tel"
                  value={alternatePhone}
                  onChange={(e) => setAlternatePhone(e.target.value)}
                  placeholder="e.g. 98765XXXXX"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Contact Person Role
                </label>
                <select
                  value={ownerRole}
                  onChange={(e) => setOwnerRole(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-medium text-slate-900"
                >
                  <option value="Direct Landlord / Owner">Direct Landlord / Owner</option>
                  <option value="Family Member (Son/Wife)">Family Member</option>
                  <option value="Caretaker / Tenant vacating">Caretaker / Vacating Tenant</option>
                  <option value="Local Property Dealer">Local Property Dealer</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Location / Landmark (Street / Colony) *
                </label>
                <input
                  type="text"
                  required
                  value={subArea}
                  onChange={(e) => setSubArea(e.target.value)}
                  placeholder="e.g. Kalanaur Road, Near Raj Palace"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 font-medium"
                />
              </div>

              <div>
                <LocalitySelectInput
                  value={locality}
                  onChange={setLocality}
                  label="Side Area / City (Optional / Editable)"
                  placeholder="Type City or Road (e.g. Pathankot, Jalandhar, Kalanaur Road)"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between">
                <span>Exact House / Shop No. (Confidential)</span>
                <span className="text-[10px] text-slate-400">Kept private for office records</span>
              </label>
              <input
                type="text"
                value={exactLocation}
                onChange={(e) => setExactLocation(e.target.value)}
                placeholder="e.g. House #142-B, First Floor"
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900"
              />
            </div>
          </div>

          {/* Section 7: Visit Notes & Handover Terms */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <span className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Compass className="w-3.5 h-3.5 text-teal-600" />
                Step 7: Visit Notes & Agreement Conditions
              </span>
              <span className="text-[10px] text-slate-400">7 of 7</span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Landlord Demands, Keys Availability & Terms
              </label>
              <textarea
                rows="2"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Keys with owner on ground floor, 11-month agreement required, vegetarian only, clean airy rooms."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800"
              />
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 text-white font-black text-sm tracking-wide shadow-lg shadow-emerald-700/25 transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 hover:scale-[1.01]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Logging Survey & Dispatching to Office...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>{editingSurveyId ? 'SAVE & UPDATE SURVEY' : 'SUBMIT PROPERTY SURVEY (FOR APPROVAL)'}</span>
                </>
              )}
            </button>
            <p className="text-[11px] text-center text-slate-500 mt-2">
              🔒 Sent to Owner Verification Queue for 1-click approval & published on www.gurdaspurproperty.in.
            </p>
          </div>

        </form>
      )}

    </div>
  );
}
