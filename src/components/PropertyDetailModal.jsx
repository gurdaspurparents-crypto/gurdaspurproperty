import React, { useState } from 'react';
import { 
  X, 
  MapPin, 
  IndianRupee, 
  Maximize2, 
  ShieldCheck, 
  MessageCircle, 
  Phone, 
  Calendar, 
  Compass, 
  CheckCircle2, 
  Share2, 
  FileCheck, 
  Check, 
  Play, 
  Video, 
  Calculator, 
  Navigation, 
  Clock, 
  Sparkles, 
  FileText, 
  FileCheck2,
  Bed,
  Bath,
  UtensilsCrossed,
  Sofa,
  Tv,
  Layers,
  Car,
  Zap,
  Droplets,
  Warehouse,
  AlertCircle,
  HelpCircle,
  MinusCircle,
  Building2,
  Scale,
  Landmark,
  Ruler,
  Trees,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ZoomIn
} from 'lucide-react';
import { addLead } from '../utils/storage';
import { sendCustomerInquiryNotification } from '../utils/notificationService';
import { DOCUMENT_KEYS, STATUS_OPTIONS } from './PropertyDocumentsSection';

export default function PropertyDetailModal({ 
  property, 
  settings, 
  onClose,
  onOpenCalculator
}) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('All');
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryPhone, setInquiryPhone] = useState('');
  const [inquirySubmitted, setInquirySubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  if (!property) return null;

  const cleanPhone = settings.whatsappNumber.replace(/[^0-9]/g, '');

  const formatPrice = (price, purpose) => {
    if (purpose === 'rent') return `₹${price.toLocaleString('en-IN')} / month`;
    if (price >= 10000000) return `₹${(price / 10000000).toFixed(2).replace(/\.00$/, '')} Crore`;
    if (price >= 100000) return `₹${(price / 100000).toFixed(2).replace(/\.00$/, '')} Lakh`;
    return `₹${price.toLocaleString('en-IN')}`;
  };

  const handleInquirySubmit = (e) => {
    e.preventDefault();
    if (!inquiryPhone) return;

    const leadData = {
      name: inquiryName || 'Website Inquirer',
      phone: inquiryPhone,
      type: 'inquiry',
      propertyId: property.id,
      propertyTitle: property.title,
      price: property.price,
      location: property.location,
      notes: `Interested in ${property.id}: ${property.title}`
    };

    addLead(leadData);

    // Also dispatch instant email notification to owner
    sendCustomerInquiryNotification(leadData, settings.email);

    setInquirySubmitted(true);
    setTimeout(() => {
      // Also trigger WhatsApp option
      const waMsg = encodeURIComponent(
        `Hi! I submitted an inquiry on GurdaspurProperty.in:\n\n*Name:* ${inquiryName || 'Buyer'}\n*Phone:* ${inquiryPhone}\n*Property:* ${property.title} (ID: ${property.id})\n\nPlease arrange a site visit or call me back.`
      );
      window.open(`https://wa.me/${cleanPhone}?text=${waMsg}`, '_blank');
    }, 800);
  };

  const handleShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Process & normalize images (supporting both string URLs and { url, tag } objects)
  const rawImages = (property.images && property.images.length > 0) 
    ? property.images 
    : [property.imageUrl || "/images/properties/gurdaspur_real_kothi.jpg"];

  const normalizedImages = rawImages.map(img => {
    if (typeof img === 'string') {
      return { url: img, tag: '' };
    }
    return {
      url: img.url || img.dataUrl || '',
      tag: img.tag || ''
    };
  }).filter(img => Boolean(img.url));

  const images = normalizedImages.length > 0 
    ? normalizedImages 
    : [{ url: "/images/properties/gurdaspur_real_kothi.jpg", tag: "" }];

  // Unique category tags from uploaded photos
  const availableTags = Array.from(new Set(images.map(img => img.tag).filter(Boolean)));

  const filteredImages = selectedCategoryFilter === 'All'
    ? images
    : images.filter(img => img.tag === selectedCategoryFilter);

  const currentDisplayImage = filteredImages[activeImageIndex] || filteredImages[0] || images[0];

  const getNearbyLandmarks = (loc) => {
    switch (loc) {
      case 'Tibri Road':
        return [
          { name: 'Army Cantt Military Station', dist: '800 m', time: '2 mins' },
          { name: 'St. Soldier International School', dist: '650 m', time: '2 mins' },
          { name: 'Gurdaspur Railway Station', dist: '2.5 km', time: '6 mins' },
          { name: 'Main Bus Stand Gurdaspur', dist: '2.8 km', time: '7 mins' },
          { name: 'Civil Hospital & District Courts', dist: '3.1 km', time: '8 mins' },
          { name: 'Amritsar-Pathankot NH-54', dist: '4.2 km', time: '10 mins' }
        ];
      case 'Jail Road':
        return [
          { name: 'DC Office & District Sessions Courts', dist: '900 m', time: '2 mins' },
          { name: 'Civil Hospital Gurdaspur', dist: '1.1 km', time: '3 mins' },
          { name: 'Officers Colony & VIP Club', dist: '400 m', time: '1 min' },
          { name: 'Gurdaspur Railway Station', dist: '1.6 km', time: '4 mins' },
          { name: 'Main City Bus Stand', dist: '1.9 km', time: '5 mins' },
          { name: 'Cambridge International School', dist: '2.2 km', time: '6 mins' }
        ];
      case 'Hanuman Chowk':
        return [
          { name: 'Hanuman Chowk Main Market', dist: '200 m', time: '1 min' },
          { name: 'Old & New Bus Stand', dist: '600 m', time: '2 mins' },
          { name: 'Gurdaspur Railway Station', dist: '1.2 km', time: '3 mins' },
          { name: 'Main Commercial & Banking Street', dist: '300 m', time: '1 min' },
          { name: 'Civil Hospital', dist: '1.8 km', time: '5 mins' },
          { name: 'Vishal Mega Mart Batala Rd', dist: '1.5 km', time: '4 mins' }
        ];
      case 'Dinanagar Bypass':
        return [
          { name: 'National Highway 54 (4-Lane)', dist: '150 m', time: '1 min' },
          { name: 'Dinanagar Commercial Market', dist: '2.0 km', time: '4 mins' },
          { name: 'Pathankot Corridor Access', dist: 'Direct On Road', time: '0 mins' },
          { name: 'Gurdaspur City Center', dist: '4.5 km', time: '8 mins' },
          { name: 'Transport Hub & Warehousing', dist: '1.2 km', time: '3 mins' },
          { name: 'Railway Station', dist: '5.0 km', time: '10 mins' }
        ];
      case 'Trimmu Road':
        return [
          { name: 'Trimmu Historical Gurdwara', dist: '1.1 km', time: '3 mins' },
          { name: 'Perennial Irrigation Canal', dist: '350 m', time: '1 min' },
          { name: 'Trimmu Bypass Link Road', dist: '500 m', time: '2 mins' },
          { name: 'Gurdaspur City & Sadar Bazar', dist: '3.8 km', time: '8 mins' },
          { name: 'Civil Hospital', dist: '4.2 km', time: '9 mins' },
          { name: 'Railway Station', dist: '4.0 km', time: '9 mins' }
        ];
      default:
        return [
          { name: 'Gurdaspur Railway Station', dist: '2.0 km', time: '5 mins' },
          { name: 'Main Bus Stand', dist: '1.8 km', time: '4 mins' },
          { name: 'Civil Hospital', dist: '2.2 km', time: '5 mins' },
          { name: 'District Courts & Tehsil', dist: '2.4 km', time: '6 mins' },
          { name: 'Top English Medium Schools', dist: '1.5 km', time: '4 mins' },
          { name: 'Batala Road Commercial Hub', dist: '2.5 km', time: '6 mins' }
        ];
    }
  };

  const landmarks = getNearbyLandmarks(property.location);

  const calculateLoanBreakdown = (price, purpose) => {
    if (purpose === 'rent' || !price) return null;
    const downPayment = Math.round(price * 0.20);
    const loanAmount = Math.round(price * 0.80);
    const monthlyRate = 0.085 / 12;
    const tenureMonths = 240;
    const emi = Math.round(
      (loanAmount * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) /
      (Math.pow(1 + monthlyRate, tenureMonths) - 1)
    );
    return { downPayment, loanAmount, emi };
  };

  const loanInfo = calculateLoanBreakdown(property.price, property.purpose);

  const whatsappMessage = encodeURIComponent(
    `Hello! I am interested in ${property.title} (ID: ${property.id}) located at ${property.cityArea || property.location}.\nPrice: ${property.pricePerUnit || formatPrice(property.price, property.purpose)}.\nPlease arrange a site visit and share details.`
  );

  const whatsappFardMessage = encodeURIComponent(
    `Hello! I want the Jamabandi Fard & Video Walkthrough for:\n\n*${property.title}*\n• ID: ${property.id}\n• Location: ${property.location} (${property.cityArea})\n• Price: ${property.pricePerUnit || formatPrice(property.price, property.purpose)}\n\nPlease share the revenue mutation papers & video.`
  );

  const isResidential = property.category === 'kothi' || property.category === 'room' || property.category === 'rent' || Boolean(property.bedrooms);
  const isPlotOrLand = property.category === 'plot' || property.category === 'land';
  const isCommercial = property.category === 'commercial';

  // Area & Dimensions formulation
  const displayDimensions = property.frontWidth && property.depth
    ? `${property.frontWidth} Ft Front × ${property.depth} Ft Depth`
    : (property.dimensions || (property.frontWidth ? `${property.frontWidth} Ft Frontage` : 'Standard Demarcation'));

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-100 relative text-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Sticky Header with Close */}
        <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-bold bg-slate-100 text-slate-700 px-2 py-1 rounded">
              {property.id}
            </span>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full uppercase">
              {property.purpose === 'rent' ? 'For Rent' : 'For Sale'}
            </span>
            {property.verified && (
              <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                Verified Title
              </span>
            )}
            {property.isCorner && (
              <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                Corner Property
              </span>
            )}
            {property.gatedSociety && (
              <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">
                Gated Society
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
              title="Share Link"
            >
              {copied ? <Check className="w-5 h-5 text-emerald-600" /> : <Share2 className="w-5 h-5" />}
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="p-6">

          {/* Image Showcase */}
          <div className="mb-6">
            <div className="relative h-80 sm:h-[460px] rounded-2xl overflow-hidden bg-slate-950 shadow-md group">
              {/* Blurred Ambient Backdrop so vertical/portrait photos never leave harsh bars */}
              <img
                src={currentDisplayImage.url}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-45 pointer-events-none select-none"
              />

              {/* Full Uncropped Main Image */}
              <img 
                src={currentDisplayImage.url} 
                alt={property.title}
                onClick={() => setIsLightboxOpen(true)}
                onError={(e) => {
                  e.currentTarget.src = "/images/properties/gurdaspur_real_kothi.jpg";
                }}
                className="relative z-[1] w-full h-full object-contain cursor-zoom-in transition-all duration-300"
              />
              
              {/* Category Tag Badge */}
              {currentDisplayImage.tag && (
                <div className="absolute top-3 left-3 z-10 bg-black/75 backdrop-blur-md text-white text-xs font-bold px-3 py-1 rounded-lg border border-white/20 shadow-xs flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  <span>{currentDisplayImage.tag}</span>
                </div>
              )}

              {/* Prev / Next Navigation Arrows */}
              {filteredImages.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImageIndex(prev => (prev === 0 ? filteredImages.length - 1 : prev - 1));
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center shadow-lg transition-all cursor-pointer"
                    aria-label="Previous photo"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveImageIndex(prev => (prev === filteredImages.length - 1 ? 0 : prev + 1));
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center shadow-lg transition-all cursor-pointer"
                    aria-label="Next photo"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              {/* Zoom Hint Pill */}
              <button
                type="button"
                onClick={() => setIsLightboxOpen(true)}
                className="absolute bottom-3 left-3 z-10 bg-black/70 hover:bg-black/90 backdrop-blur-md text-white text-[11px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5 text-emerald-400" />
                <span>Full Screen</span>
              </button>

              <div className="absolute bottom-3 right-3 z-10 bg-black/70 backdrop-blur-md text-white text-xs px-2.5 py-1 rounded-full font-mono">
                {activeImageIndex + 1} / {filteredImages.length}
              </div>
            </div>

            {/* Fullscreen Lightbox Viewer */}
            {isLightboxOpen && (
              <div
                className="fixed inset-0 z-[70] bg-black/95 flex items-center justify-center p-4"
                onClick={() => setIsLightboxOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setIsLightboxOpen(false)}
                  className="absolute top-4 right-4 z-10 p-2.5 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
                  aria-label="Close fullscreen photo"
                >
                  <X className="w-6 h-6" />
                </button>
                {filteredImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveImageIndex(prev => (prev === 0 ? filteredImages.length - 1 : prev - 1));
                      }}
                      className="absolute left-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setActiveImageIndex(prev => (prev === filteredImages.length - 1 ? 0 : prev + 1));
                      }}
                      className="absolute right-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-6 h-6" />
                    </button>
                  </>
                )}
                <img
                  src={currentDisplayImage.url}
                  alt={property.title}
                  onClick={(e) => e.stopPropagation()}
                  className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl"
                />
              </div>
            )}

            {/* Category Filter Pills (if multiple categories available) */}
            {availableTags.length > 0 && (
              <div className="flex items-center gap-1.5 mt-3 overflow-x-auto pb-1">
                <span className="text-[11px] font-bold uppercase text-slate-400 shrink-0 mr-1">Views:</span>
                <button
                  type="button"
                  onClick={() => { setSelectedCategoryFilter('All'); setActiveImageIndex(0); }}
                  className={`text-xs px-2.5 py-1 rounded-lg font-bold transition-all shrink-0 cursor-pointer ${
                    selectedCategoryFilter === 'All' 
                      ? 'bg-slate-900 text-white shadow-xs' 
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All ({images.length})
                </button>
                {availableTags.map(tag => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => { setSelectedCategoryFilter(tag); setActiveImageIndex(0); }}
                    className={`text-xs px-2.5 py-1 rounded-lg font-bold transition-all shrink-0 cursor-pointer ${
                      selectedCategoryFilter === tag 
                        ? 'bg-emerald-600 text-white shadow-xs' 
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tag} ({images.filter(i => i.tag === tag).length})
                  </button>
                ))}
              </div>
            )}

            {/* Thumbnail list */}
            {filteredImages.length > 1 && (
              <div className="flex gap-2 mt-2.5 overflow-x-auto pb-1">
                {filteredImages.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${
                      activeImageIndex === idx ? 'border-emerald-600 scale-105 shadow-xs' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img src={img.url} alt="thumb" className="w-full h-full object-cover" />
                    {img.tag && (
                      <span className="absolute bottom-0 inset-x-0 bg-black/80 text-[8px] text-white text-center font-semibold truncate px-0.5">
                        {img.tag}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}

            {/* Video Walkthrough Banner */}
            {property.videoUrl && (
              <div className="mt-3 flex items-center justify-between p-3 rounded-xl bg-purple-50 border border-purple-200 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0">
                    <Play className="w-4 h-4 fill-white" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-purple-950">Property Video Walkthrough Available</div>
                    <div className="text-[10px] text-purple-700">Watch full recorded walkthrough virtual tour</div>
                  </div>
                </div>
                <a
                  href={property.videoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-white" />
                  <span>Watch Video Tour</span>
                </a>
              </div>
            )}
          </div>

          {/* Price & Title section */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold mb-1">
                <MapPin className="w-4 h-4 text-emerald-600" />
                <span>{property.cityArea || `${property.location}, Gurdaspur`}</span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold font-['Outfit'] text-slate-900">
                {property.title}
              </h1>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <div className="text-3xl font-black text-emerald-700 font-['Outfit']">
                {formatPrice(property.price, property.purpose)}
              </div>
              {property.pricePerUnit && (
                <div className="text-sm font-semibold text-slate-500">
                  {property.pricePerUnit}
                </div>
              )}
            </div>
          </div>

          {/* Quick Punjab Specs Matrix */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6">
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className="text-xs text-slate-400 font-bold uppercase">Land / Plot Size</div>
              <div className="text-base font-black text-slate-800 mt-0.5">
                {property.size} {property.unit || 'Marla'}
              </div>
              <div className="text-[11px] text-slate-500">
                {property.sqft ? `${Number(property.sqft).toLocaleString()} Sq.Ft` : 'Standard area'}
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className="text-xs text-slate-400 font-bold uppercase">Facing Direction</div>
              <div className="text-base font-bold text-slate-800 mt-0.5">
                {property.facing || 'East Facing'}
              </div>
              <div className="text-[11px] text-emerald-600 font-medium">Vastu Compliant</div>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className="text-xs text-slate-400 font-bold uppercase">Legal Status</div>
              <div className="text-base font-bold text-slate-800 mt-0.5">
                Clear Title
              </div>
              <div className="text-[11px] text-emerald-600 font-medium">Immediate Registry</div>
            </div>

            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3">
              <div className="text-xs text-slate-400 font-bold uppercase">Road Width</div>
              <div className="text-base font-bold text-slate-800 mt-0.5 truncate">
                {property.roadWidth || '30 Feet Road'}
              </div>
              <div className="text-[11px] text-slate-500">Wide Vehicle Access</div>
            </div>
          </div>

          {/* COMPREHENSIVE PROPERTY SPECIFICATIONS */}
          <div className="mb-8 p-5 bg-gradient-to-br from-slate-50 to-blue-50/40 rounded-2xl border border-slate-200/80 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 font-['Outfit'] flex items-center gap-2">
                <Ruler className="w-4 h-4 text-blue-600" />
                <span>Property Parameters & Dimensions</span>
              </h3>
              <span className="text-[10px] font-bold uppercase bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                {property.category} Specifications
              </span>
            </div>

            {/* Dimensions & Area Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Dimensions</span>
                <span className="text-xs font-bold text-slate-800 mt-0.5 block">{displayDimensions}</span>
              </div>

              {(property.coveredArea || property.openArea) ? (
                <>
                  {property.coveredArea && (
                    <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Covered Area</span>
                      <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.coveredArea} Sq.Ft</span>
                    </div>
                  )}
                  {property.openArea && (
                    <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Open Area / Lawn</span>
                      <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.openArea} Sq.Ft</span>
                    </div>
                  )}
                </>
              ) : null}

              {property.frontWidth && (
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Road Frontage</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.frontWidth} Feet</span>
                </div>
              )}

              {property.depth && (
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Plot Depth</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.depth} Feet</span>
                </div>
              )}

              {property.floors && (
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Storeys</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.floors}</span>
                </div>
              )}

              {property.floorNumber && (
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Floor Number</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.floorNumber}</span>
                </div>
              )}

              {property.parking && (
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Parking</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.parking}</span>
                </div>
              )}

              {property.furnishingStatus && (
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Furnishing</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.furnishingStatus}</span>
                </div>
              )}

              {property.propertyCondition && (
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Condition</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.propertyCondition}</span>
                </div>
              )}

              {property.constructionYear && (
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Built Year</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.constructionYear}</span>
                </div>
              )}

              {property.lift && (
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Lift Facility</span>
                  <span className="text-xs font-bold text-slate-800 mt-0.5 block">{property.lift}</span>
                </div>
              )}
            </div>

            {/* Room Layout Row (When residential layout is available) */}
            {(property.bedrooms || property.bathrooms || property.kitchen || property.drawingRoom || property.diningRoom) && (
              <div className="pt-2 border-t border-slate-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 block">
                  Living & Room Configuration
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  {property.bedrooms && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                      <Bed className="w-4 h-4 text-emerald-600 shrink-0" />
                      <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Bedrooms</div>
                        <div className="font-bold text-slate-800">{property.bedrooms}</div>
                      </div>
                    </div>
                  )}

                  {property.bathrooms && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                      <Bath className="w-4 h-4 text-blue-600 shrink-0" />
                      <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Bathrooms</div>
                        <div className="font-bold text-slate-800">{property.bathrooms}</div>
                      </div>
                    </div>
                  )}

                  {property.kitchen && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                      <UtensilsCrossed className="w-4 h-4 text-amber-600 shrink-0" />
                      <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Kitchen</div>
                        <div className="font-bold text-slate-800">{property.kitchen}</div>
                      </div>
                    </div>
                  )}

                  {property.drawingRoom && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                      <Sofa className="w-4 h-4 text-purple-600 shrink-0" />
                      <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Drawing Room</div>
                        <div className="font-bold text-slate-800">{property.drawingRoom}</div>
                      </div>
                    </div>
                  )}

                  {property.diningRoom && (
                    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-white border border-slate-200">
                      <UtensilsCrossed className="w-4 h-4 text-teal-600 shrink-0" />
                      <div>
                        <div className="text-[10px] text-slate-400 font-bold uppercase">Dining Room</div>
                        <div className="font-bold text-slate-800">{property.diningRoom}</div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Utilities & Infrastructure Row */}
            {(property.waterSupply || property.electricity || property.sewerage || property.boundaryWall) && (
              <div className="pt-2 border-t border-slate-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 block">
                  Infrastructure & Utilities
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {property.waterSupply && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1">
                        <Droplets className="w-3 h-3 text-blue-500" />
                        <span>Water Supply</span>
                      </div>
                      <div className="font-bold text-slate-800 mt-0.5">{property.waterSupply}</div>
                    </div>
                  )}
                  {property.electricity && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-400 font-bold uppercase flex items-center gap-1">
                        <Zap className="w-3 h-3 text-amber-500" />
                        <span>Electricity</span>
                      </div>
                      <div className="font-bold text-slate-800 mt-0.5">{property.electricity}</div>
                    </div>
                  )}
                  {property.sewerage && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Sewerage</div>
                      <div className="font-bold text-slate-800 mt-0.5">{property.sewerage}</div>
                    </div>
                  )}
                  {property.boundaryWall && (
                    <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Boundary Wall</div>
                      <div className="font-bold text-slate-800 mt-0.5">{property.boundaryWall}</div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Nearby Facilities Tags */}
            {property.nearbyFacilities && property.nearbyFacilities.length > 0 && (
              <div className="pt-2 border-t border-slate-200/80">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2 block">
                  Nearby Facilities & Conveniences
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {property.nearbyFacilities.map((facility, idx) => (
                    <span 
                      key={idx}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-800 shadow-2xs"
                    >
                      <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{facility}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* PROPERTY LEGAL DOCUMENT PARAMETERS STATUS CHECKLIST */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-600 font-['Outfit'] flex items-center gap-1.5">
                <FileCheck2 className="w-4 h-4 text-emerald-600" />
                <span>Property Document Verification & Legal Status</span>
              </h3>
              <span className="text-[10px] text-emerald-800 bg-emerald-100 font-bold px-2.5 py-0.5 rounded-full">
                8-Point Document Checklist
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {DOCUMENT_KEYS.map((doc) => {
                // Determine document status: read explicit documents object or provide verified defaults
                const status = property.documents?.[doc.id] || (
                  doc.id === 'registry' || doc.id === 'ownershipProof'
                    ? (property.verified ? 'Available' : 'Not Checked')
                    : doc.id === 'legalDispute'
                    ? 'Available'
                    : doc.id === 'bankLoan'
                    ? (property.price ? 'Available' : 'Not Checked')
                    : 'Not Checked'
                );

                const opt = STATUS_OPTIONS.find(o => o.value === status) || STATUS_OPTIONS[2];
                const StatusIcon = status === 'Available' 
                  ? CheckCircle2 
                  : status === 'Not Available' 
                  ? AlertCircle 
                  : status === 'Not Checked' 
                  ? HelpCircle 
                  : MinusCircle;

                return (
                  <div 
                    key={doc.id} 
                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200/90 hover:border-emerald-300 transition-colors flex flex-col justify-between space-y-2 shadow-2xs"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-slate-800 line-clamp-1">{doc.name}</span>
                        <doc.icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </div>
                      <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{doc.punjabiDesc}</p>
                    </div>

                    <div className="pt-1.5 border-t border-slate-200/60 flex items-center justify-between">
                      <span className="text-[10px] text-slate-400 font-bold uppercase">Status:</span>
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md border ${opt.badgeClass}`}>
                        <StatusIcon className="w-3 h-3" />
                        <span>{status}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div className="mb-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-2 font-['Outfit']">
              Property Description & Highlights
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50/50 p-4 rounded-xl border border-slate-100">
              {property.description}
            </p>
          </div>

          {/* Key Amenities */}
          {property.amenities && property.amenities.length > 0 && (
            <div className="mb-8">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 mb-3 font-['Outfit']">
                Features & Amenities
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {property.amenities.map((amenity, idx) => (
                  <div key={idx} className="flex items-center gap-2 p-2.5 rounded-lg bg-emerald-50/60 border border-emerald-100 text-xs font-semibold text-slate-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{amenity}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* MagicBricks & 99acres Signature: Nearby Landmarks & Driving Distances Widget */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 font-['Outfit'] flex items-center gap-1.5">
                <Navigation className="w-4 h-4 text-emerald-600" />
                <span>Nearby Landmarks &amp; Connectivity ({property.location})</span>
              </h3>
              <span className="text-[10px] text-slate-400 font-bold uppercase">Estimated Driving Times</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {landmarks.map((lm, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200/80 hover:border-emerald-300 transition-colors">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="text-xs font-bold text-slate-800 line-clamp-1">{lm.name}</span>
                  </div>
                  <div className="text-right shrink-0 ml-2">
                    <div className="text-xs font-black text-emerald-700">{lm.dist}</div>
                    <div className="text-[10px] text-slate-400">{lm.time}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Housing.com Signature: Estimated EMI & Loan Affordability Widget (Highlighted) */}
          {loanInfo && (
            <div className="mb-8 p-6 rounded-3xl bg-gradient-to-br from-[#071c35] via-slate-900 to-indigo-950 text-white border-2 border-indigo-400/50 shadow-xl shadow-indigo-950/40">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/15 mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-indigo-600 text-white rounded-2xl shadow-md shrink-0">
                    <Calculator className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full">
                        ⚡ Bank Approved
                      </span>
                      <span className="text-[11px] text-indigo-200 font-bold">
                        SBI • HDFC • PNB • ICICI
                      </span>
                    </div>
                    <h4 className="text-base sm:text-lg font-black text-white font-['Outfit'] mt-1">
                      Estimated Monthly EMI &amp; Home Loan
                    </h4>
                  </div>
                </div>

                <div className="text-left sm:text-right bg-white/10 backdrop-blur-xs px-4 py-2.5 rounded-2xl border border-white/15 shrink-0">
                  <div className="text-[10px] text-blue-200 font-bold uppercase tracking-wider">Estimated Monthly EMI</div>
                  <div className="text-2xl sm:text-3xl font-black text-amber-300 font-['Outfit']">
                    ₹{loanInfo.emi.toLocaleString('en-IN')}<span className="text-xs font-bold text-slate-300">/mo</span>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center text-xs">
                <div className="bg-white/10 backdrop-blur-xs p-3.5 rounded-2xl border border-white/10">
                  <div className="text-[10px] font-bold uppercase text-slate-300">Total Property Price</div>
                  <div className="text-sm sm:text-base font-black text-white mt-1">
                    {formatPrice(property.price, property.purpose)}
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs p-3.5 rounded-2xl border border-white/10">
                  <div className="text-[10px] font-bold uppercase text-slate-300">20% Down Payment</div>
                  <div className="text-sm sm:text-base font-black text-amber-300 mt-1">
                    ₹{loanInfo.downPayment.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-xs p-3.5 rounded-2xl border border-white/10">
                  <div className="text-[10px] font-bold uppercase text-slate-300">80% Loan Amount</div>
                  <div className="text-sm sm:text-base font-black text-emerald-300 mt-1">
                    ₹{loanInfo.loanAmount.toLocaleString('en-IN')}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between text-xs text-blue-200 pt-3 border-t border-white/10 gap-2">
                <span>Calculated @ 8.5% p.a. standard bank rate for 20 years tenure</span>
                <a
                  href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(`Hello Gurdaspur Property, I would like home loan assistance and eligibility details for ${property.title} (${property.id}).`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-black text-amber-300 hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                >
                  <MessageCircle className="w-3.5 h-3.5 fill-amber-300 text-slate-900" />
                  <span>Check Loan Eligibility on WhatsApp →</span>
                </a>
              </div>
            </div>
          )}

          {/* Consultant Inquiry Form + WhatsApp Box */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-xl">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              
              {/* Left Info */}
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">Direct Consultant Assistance</span>
                <h4 className="text-xl font-bold font-['Outfit'] text-white mt-1">
                  Interested in this property?
                </h4>
                <p className="text-xs text-slate-300 mt-1 mb-4 leading-relaxed">
                  Book a free site visit or get registry details directly with {settings.consultantName}.
                </p>

                <div className="flex flex-col gap-2">
                  <a
                    href={`https://wa.me/${cleanPhone}?text=${whatsappMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#25D366] hover:bg-[#20ba5a] text-white font-black text-sm shadow-xl shadow-emerald-500/30 transition-transform hover:scale-[1.02] cursor-pointer"
                  >
                    <MessageCircle className="w-5 h-5 fill-white text-[#25D366]" />
                    <span>Chat on WhatsApp Directly for {property.id}</span>
                  </a>

                  {/* WhatsApp Video & Fard Request Button */}
                  <a
                    href={`https://wa.me/${cleanPhone}?text=${whatsappFardMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-emerald-300 border border-emerald-500/40 font-bold text-xs transition-colors cursor-pointer"
                  >
                    <FileCheck2 className="w-4 h-4 text-emerald-400" />
                    <span>Request Jamabandi Fard &amp; Video Walkthrough</span>
                  </a>

                  <a
                    href={`tel:${settings.primaryPhone}`}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-bold text-sm transition-colors"
                  >
                    <Phone className="w-4 h-4 text-emerald-400" />
                    <span>Call Now: {settings.primaryPhone}</span>
                  </a>
                </div>
              </div>

              {/* Right Quick Callback Form */}
              <div className="bg-slate-800/80 p-4 rounded-xl border border-slate-700">
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
                  Or Request a Free Call Back
                </h5>

                {inquirySubmitted ? (
                  <div className="p-4 bg-emerald-950/60 border border-emerald-500/50 rounded-lg text-center">
                    <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                    <p className="text-sm font-bold text-emerald-200">Inquiry Received!</p>
                    <p className="text-xs text-emerald-300 mt-1">We will contact you shortly regarding property {property.id}.</p>
                  </div>
                ) : (
                  <form onSubmit={handleInquirySubmit} className="space-y-3">
                    <input
                      type="text"
                      placeholder="Your Full Name *"
                      value={inquiryName}
                      onChange={(e) => setInquiryName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="Phone / WhatsApp Number *"
                      value={inquiryPhone}
                      onChange={(e) => setInquiryPhone(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition-colors cursor-pointer"
                    >
                      Request Call Back & Site Visit
                    </button>
                  </form>
                )}
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
