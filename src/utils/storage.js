import { initialProperties } from "../data/initialProperties";
import { saveMediaItem, getMediaItem } from "./mediaDb";
import { upload as uploadToVercelBlob } from "@vercel/blob/client";

export { getMediaItem };

const PROPERTIES_KEY = "gp_properties_v2";
const LEADS_KEY = "gp_seller_leads_v1";
const SETTINGS_KEY = "gp_settings_v1";
const DELETED_LEADS_KEY = "gp_deleted_leads_v2";
const DELETED_PROPERTIES_KEY = "gp_deleted_properties_v1";
const CLOUD_SYNC_BIN = "https://extendsclass.com/api/json-storage/bin/fbcbeeb";
const API_SYNC_ENDPOINT = "/api/sync";

export function formatPropertyArea(size, unit, dimensions = '') {
  const s = String(size ?? '').trim();
  if (!s || s === '0') return dimensions || 'Standard Unit';
  if (/\bmrle\b|\bmarle\b|\bmarlay\b/i.test(s)) {
    return s.replace(/\bmrle\b|\bmarle\b|\bmarlay\b/gi, 'Marla').trim();
  }
  if (/marla|kanal|gaj|acre|sq|room|bhk|yard|ft|shop/i.test(s)) return s;
  return `${s} ${unit || ''}`.trim();
}

function parseDimProduct(dimensions, frontWidth, depth) {
  if (frontWidth && depth) {
    const f = parseFloat(String(frontWidth).replace(/[^0-9.]/g, ''));
    const d = parseFloat(String(depth).replace(/[^0-9.]/g, ''));
    if (f > 0 && d > 0) return Math.round(f * d);
  }
  if (dimensions) {
    const nums = String(dimensions).match(/(\d+(?:\.\d+)?)\D*[x×*]\D*(\d+(?:\.\d+)?)/i);
    if (nums && parseFloat(nums[1]) > 0 && parseFloat(nums[2]) > 0) {
      return Math.round(parseFloat(nums[1]) * parseFloat(nums[2]));
    }
  }
  return 0;
}

export function formatPropertyAreaInfo(property) {
  if (!property) return { areaText: 'Standard Unit', sqftText: '—' };
  const cat = (property.category || '').toLowerCase();
  const title = (property.title || '').toLowerCase();
  const rawSize = String(property.size ?? '').trim();
  const rawUnit = String(property.unit ?? '').trim();

  const isNonRoomType =
    cat === 'plot' ||
    cat === 'commercial' ||
    cat === 'kothi' ||
    cat === 'land' ||
    title.includes('shop') ||
    title.includes('plot') ||
    title.includes('kothi') ||
    title.includes('sco');

  const hasStaleRoomText = /room\s*set/i.test(rawSize) || /room\s*set/i.test(rawUnit);
  const dimSqft = parseDimProduct(property.dimensions, property.frontWidth, property.depth);
  const coveredSqft = parseFloat(String(property.coveredArea || '').replace(/[^0-9.]/g, '')) || 0;

  let areaText = formatPropertyArea(rawSize, rawUnit, property.dimensions);
  let sqftVal = Number(property.sqft) || 0;
  const computedFromSize = computeSqftFromArea(rawSize, rawUnit, property.frontWidth, property.depth);

  if (isNonRoomType && hasStaleRoomText) {
    const realSqft = dimSqft || coveredSqft;
    if (realSqft > 0) {
      areaText = `${realSqft.toLocaleString('en-IN')} Sq. Ft.`;
      sqftVal = realSqft;
    } else if (property.dimensions) {
      areaText = property.dimensions;
    } else {
      areaText = cat === 'commercial' ? 'Commercial Space' : 'Standard Plot';
    }
  } else if (sqftVal === 2250 && computedFromSize > 0 && computedFromSize !== 2250) {
    sqftVal = computedFromSize;
  } else if (sqftVal === 2250 && dimSqft > 0 && dimSqft !== 2250 && /room\s*set|sq/i.test(`${rawSize} ${rawUnit}`)) {
    sqftVal = dimSqft;
  } else if (!sqftVal && (computedFromSize || dimSqft || coveredSqft)) {
    sqftVal = computedFromSize || dimSqft || coveredSqft;
  }

  return {
    areaText,
    sqftText: sqftVal > 0 ? `${sqftVal.toLocaleString('en-IN')} ft²` : '—',
    sqftValue: sqftVal
  };
}

export function computeSqftFromArea(sizeVal, unitVal, frontWidth = '', depth = '') {
  const dimProduct = parseDimProduct('', frontWidth, depth);
  const num = parseFloat(String(sizeVal ?? '').replace(/[^0-9.]/g, '')) || 0;
  const sLower = String(sizeVal || '').toLowerCase();
  const u = String(unitVal || '').toLowerCase();
  if (u.includes('kanal') || sLower.includes('kanal')) return num > 0 ? Math.round(num * 5445) : dimProduct;
  if (u.includes('marla') || /\bmrle\b|\bmarle\b|\bmarlay\b|\bmarla\b/.test(sLower)) return num > 0 ? Math.round(num * 225) : dimProduct;
  if (u.includes('gaj') || u.includes('yard') || /\bgaj\b|\byard\b/.test(sLower)) return num > 0 ? Math.round(num * 9) : dimProduct;
  if (u.includes('acre') || sLower.includes('acre')) return num > 0 ? Math.round(num * 43560) : dimProduct;
  if (u.includes('sq') || /\bsq\b/.test(sLower)) return num > 0 ? Math.round(num) : dimProduct;
  if (dimProduct > 0) return dimProduct;
  return num > 0 ? Math.round(num * 225) : 0;
}

export function formatIndianPriceLabel(price, purpose = 'buy') {
  const p = Number(price) || 0;
  if (p <= 0) return '';
  if (purpose === 'rent') {
    return `₹${p.toLocaleString('en-IN')}/month`;
  }
  if (p >= 10000000) {
    return `₹${(p / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (p >= 100000) {
    return `₹${(p / 100000).toFixed(2).replace(/\.00$/, '')} Lakh`;
  }
  return `₹${p.toLocaleString('en-IN')}`;
}

function parseCloudJson(rawText) {
  if (!rawText || typeof rawText !== 'string') return null;
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch (_) {
    const htmlIdx = trimmed.search(/<!doctype|<html/i);
    if (htmlIdx > 0) {
      try {
        return JSON.parse(trimmed.slice(0, htmlIdx).trim());
      } catch (_) {}
    }
    return null;
  }
}

export const getDeletedPropertyIds = () => {
  try {
    const data = localStorage.getItem(DELETED_PROPERTIES_KEY);
    return data ? JSON.parse(data) : [];
  } catch (e) {
    return [];
  }
};

export const markPropertyDeleted = (propId) => {
  try {
    const list = getDeletedPropertyIds();
    if (!list.includes(propId)) {
      list.push(propId);
      localStorage.setItem(DELETED_PROPERTIES_KEY, JSON.stringify(list));
    }
  } catch (e) {}
};

export function compressDataUrlForCloud(dataUrl, maxLength = 22000) {
  return new Promise((resolve) => {
    if (!dataUrl || typeof dataUrl !== 'string') return resolve(null);
    if (!dataUrl.startsWith('data:image/')) return resolve(dataUrl);
    if (dataUrl.length <= maxLength) return resolve(dataUrl);
    if (typeof document === 'undefined') return resolve(null);

    const img = new Image();
    img.onload = () => {
      try {
        const steps = [
          { dim: 720, q: 0.56 },
          { dim: 580, q: 0.45 },
          { dim: 460, q: 0.36 },
          { dim: 360, q: 0.28 },
          { dim: 280, q: 0.22 }
        ];
        let best = null;
        for (const step of steps) {
          const canvas = document.createElement('canvas');
          let w = img.width;
          let h = img.height;
          if (w > h && w > step.dim) {
            h = Math.round((h * step.dim) / w);
            w = step.dim;
          } else if (h > step.dim) {
            w = Math.round((w * step.dim) / h);
            h = step.dim;
          }
          canvas.width = Math.max(1, w);
          canvas.height = Math.max(1, h);
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const out = canvas.toDataURL('image/jpeg', step.q);
          best = out;
          if (out.length <= maxLength) {
            return resolve(out);
          }
        }
        resolve(best && best.length <= 36000 ? best : null);
      } catch (_) {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function readFileAsDataUrlFallback(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => resolve(typeof event.target?.result === 'string' ? event.target.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(file);
  });
}

export async function compressImageFileForWeb(file, maxLength = 20000) {
  if (!file) return null;

  // Prefer lightweight ObjectURL decode on mobile phones to avoid multi-MB base64 memory spikes
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function' && typeof document !== 'undefined') {
    const objectUrl = URL.createObjectURL(file);
    const compressedViaUrl = await new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        try {
          URL.revokeObjectURL(objectUrl);
          const steps = [
            { dim: 720, q: 0.56 },
            { dim: 580, q: 0.45 },
            { dim: 460, q: 0.36 },
            { dim: 360, q: 0.28 },
            { dim: 280, q: 0.22 }
          ];
          let best = null;
          for (const step of steps) {
            const canvas = document.createElement('canvas');
            let w = img.width;
            let h = img.height;
            if (w > h && w > step.dim) {
              h = Math.round((h * step.dim) / w);
              w = step.dim;
            } else if (h > step.dim) {
              w = Math.round((w * step.dim) / h);
              h = step.dim;
            }
            canvas.width = Math.max(1, w);
            canvas.height = Math.max(1, h);
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const out = canvas.toDataURL('image/jpeg', step.q);
            best = out;
            if (out.length <= maxLength) {
              return resolve(out);
            }
          }
          resolve(best && best.length <= 36000 ? best : null);
        } catch (_) {
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        resolve(null);
      };
      img.src = objectUrl;
    });

    if (compressedViaUrl) return compressedViaUrl;
  }

  const raw = await readFileAsDataUrlFallback(file);
  if (raw) {
    const compressed = await compressDataUrlForCloud(raw, maxLength);
    if (compressed) return compressed;
  }

  if (file.name && /\.(dng|raw|nef|cr2|arw|heic|heif)$/i.test(file.name)) {
    alert(`"${file.name}" format is not supported directly by web browsers. Please select a JPG/PNG photo, change camera format to "Most Compatible", or take a screenshot.`);
  }
  return null;
}

function sanitizeUploadFilename(name, fallbackExt = 'jpg') {
  const clean = String(name || `media.${fallbackExt}`)
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/^_+/, '');
  return `media/${Date.now()}-${clean || `file.${fallbackExt}`}`;
}

function dataUrlToBlob(dataUrl) {
  try {
    const [header, b64] = dataUrl.split(',');
    const mimeMatch = header.match(/data:([^;]+)/);
    const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
    const bin = atob(b64);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  } catch (_) {
    return null;
  }
}

async function compressImageToJpegBlob(file, maxDim = 1280, quality = 0.80) {
  if (!file || typeof URL === 'undefined' || typeof document === 'undefined') return null;
  const objectUrl = URL.createObjectURL(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        URL.revokeObjectURL(objectUrl);
        let w = img.width;
        let h = img.height;
        if (w > h && w > maxDim) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else if (h > maxDim) {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, w);
        canvas.height = Math.max(1, h);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => resolve(blob || null), 'image/jpeg', quality);
      } catch (_) {
        resolve(null);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(null);
    };
    img.src = objectUrl;
  });
}

async function uploadBlobToCloud(blobOrFile, filename, contentType, onProgress) {
  try {
    const res = await uploadToVercelBlob(sanitizeUploadFilename(filename), blobOrFile, {
      access: 'public',
      handleUploadUrl: '/api/upload',
      contentType: contentType || blobOrFile.type || 'application/octet-stream',
      multipart: blobOrFile.size > 4 * 1024 * 1024,
      onUploadProgress: onProgress
    });
    return res?.url || null;
  } catch (err) {
    console.warn('Cloud blob upload unavailable, using local fallback:', err?.message || err);
    return null;
  }
}

export async function uploadImageToCloudOrDataUrl(file) {
  if (!file) return null;

  // 1. If already a web-compatible HD image <= 3.5MB, upload original full-resolution bytes untouched to Vercel Blob CDN
  const isDirectWebImage = /^image\/(jpeg|jpg|png|webp|gif)$/i.test(file.type || '') ||
    /\.(jpe?g|png|webp|gif)$/i.test(file.name || '');
  if (isDirectWebImage && file.size > 0 && file.size <= 3.5 * 1024 * 1024) {
    const originalUrl = await uploadBlobToCloud(
      file,
      file.name || 'property-hd.jpg',
      file.type || 'image/jpeg'
    );
    if (originalUrl) return originalUrl;
  }

  // 2. For oversized >3.5MB camera photos, resize cleanly to crisp 2K Full HD (2048px @ 93% JPEG) and upload to Vercel Blob CDN
  const hdBlob = await compressImageToJpegBlob(file, 2048, 0.93);
  if (hdBlob) {
    const baseName = (file.name || 'photo').replace(/\.[^.]+$/, '') + '.jpg';
    const cloudUrl = await uploadBlobToCloud(hdBlob, baseName, 'image/jpeg');
    if (cloudUrl) return cloudUrl;
  }

  // 3. Offline / local dev fallback
  return await compressImageFileForWeb(file, 22000);
}

export async function uploadVideoToCloud(file, onProgress) {
  if (!file) return null;
  return await uploadBlobToCloud(
    file,
    file.name || 'walkthrough.mp4',
    file.type || 'video/mp4',
    onProgress
  );
}

async function promoteDataUrlToCloud(rawUrl, fallbackMaxLen = 14000) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  if (!rawUrl.startsWith('data:image/')) return rawUrl;
  const blob = dataUrlToBlob(rawUrl);
  if (blob) {
    const cloudUrl = await uploadBlobToCloud(blob, `migrated-${Date.now()}.jpg`, blob.type || 'image/jpeg');
    if (cloudUrl) return cloudUrl;
  }
  return await compressDataUrlForCloud(rawUrl, fallbackMaxLen);
}

export const getDeletedLeadIds = () => {
  try {
    const data = localStorage.getItem(DELETED_LEADS_KEY);
    const parsed = data ? JSON.parse(data) : [];
    // Ensure test/demo lead IDs are permanently blacklisted
    const hardcoded = ["LEAD-123456", "DEMO-SURVEY-01", "SURVEY-DEMO"];
    return Array.from(new Set([...parsed, ...hardcoded]));
  } catch (e) {
    return ["LEAD-123456", "DEMO-SURVEY-01", "SURVEY-DEMO"];
  }
};

export const markLeadDeleted = (leadId) => {
  try {
    const list = getDeletedLeadIds();
    if (!list.includes(leadId)) {
      list.push(leadId);
      localStorage.setItem(DELETED_LEADS_KEY, JSON.stringify(list));
    }
  } catch (e) {}
};

export const defaultSettings = {
  consultantName: "Gurdaspur Property Consultants",
  primaryPhone: "+91 81465 26257",
  whatsappNumber: "918146526257",
  officeAddress: "Travelx, Batala Road, Gurdaspur (Near Vishal Mega Mart), Punjab 143521",
  email: "navkiransharma@gmail.com",
  workingHours: "9:00 AM - 8:00 PM (Monday - Sunday)",
  adminPin: "4051#",
  surveyorPin: "2026#",
  autoPublishSurveys: false
};

// Safe storage wrapper to prevent quota exceeded crashes
function safeSetLocalStorage(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (e) {
    console.warn(`localStorage quota exceeded for ${key}. Mitigating...`, e);
    if (key === LEADS_KEY) {
      try {
        const parsed = JSON.parse(value);
        if (Array.isArray(parsed)) {
          // Strip multi-MB inline video dataUrls (already stored in IndexedDB) and keep lightweight photos
          const lightLeads = parsed.slice(0, 15).map(l => ({
            ...l,
            videoFile: l.videoFile
              ? { name: l.videoFile.name, size: l.videoFile.size, hasVideo: true, mediaId: l.videoFile.mediaId || `${l.id}_video` }
              : null,
            images: (l.images || []).slice(0, 3)
          }));
          localStorage.setItem(key, JSON.stringify(lightLeads));
          return true;
        }
      } catch (err2) {
        console.error("Secondary storage error:", err2);
      }
    }
    return false;
  }
}

export const getProperties = () => {
  try {
    const data = localStorage.getItem(PROPERTIES_KEY);
    if (!data) {
      const oldData = localStorage.getItem("gp_properties_v1");
      let customProps = [];
      if (oldData) {
        try {
          const parsedOld = JSON.parse(oldData);
          customProps = parsedOld.filter(p => !initialProperties.some(ip => ip.id === p.id));
        } catch (err) {
          console.error(err);
        }
      }
      const merged = [...customProps, ...initialProperties];
      safeSetLocalStorage(PROPERTIES_KEY, JSON.stringify(merged));
      return merged;
    }
    const parsed = JSON.parse(data);
    const updated = parsed.map(p => {
      const initMatch = initialProperties.find(ip => ip.id === p.id);
      if (initMatch) {
        return { ...p, images: initMatch.images };
      }
      return p;
    });
    return updated;
  } catch (e) {
    console.error("Error reading properties from storage", e);
    return initialProperties;
  }
};

export const saveProperties = (properties, skipCloudPush = false) => {
  try {
    safeSetLocalStorage(PROPERTIES_KEY, JSON.stringify(properties));
    if (skipCloudPush) {
      return Promise.resolve({ success: true });
    }
    // Asynchronously sync custom properties to cloud and return promise
    return pushCloudData(null, properties);
  } catch (e) {
    console.error("Error saving properties", e);
    return Promise.resolve({ success: false });
  }
};

export const getSettings = () => {
  try {
    const data = localStorage.getItem(SETTINGS_KEY);
    if (!data) return defaultSettings;
    const parsed = JSON.parse(data);
    if (
      parsed.primaryPhone?.includes("98888") || 
      parsed.whatsappNumber?.includes("98888") ||
      !parsed.officeAddress?.includes("Travelx") ||
      parsed.adminPin === "1234" ||
      parsed.adminPin === "4051" ||
      !parsed.email || parsed.email.includes("contact@gurdaspurproperty.in")
    ) {
      parsed.primaryPhone = defaultSettings.primaryPhone;
      parsed.whatsappNumber = defaultSettings.whatsappNumber;
      parsed.officeAddress = defaultSettings.officeAddress;
      parsed.email = "navkiransharma@gmail.com";
      if (parsed.adminPin === "1234" || parsed.adminPin === "4051") {
        parsed.adminPin = "4051#";
      }
      if (!parsed.surveyorPin) {
        parsed.surveyorPin = "2026#";
      }
      safeSetLocalStorage(SETTINGS_KEY, JSON.stringify(parsed));
    }
    return { ...defaultSettings, ...parsed, surveyorPin: parsed.surveyorPin || "2026#" };
  } catch (e) {
    return defaultSettings;
  }
};

export const saveSettings = (newSettings) => {
  try {
    safeSetLocalStorage(SETTINGS_KEY, JSON.stringify(newSettings));
  } catch (e) {
    console.error("Error saving settings", e);
  }
};

export const getLeads = () => {
  try {
    const data = localStorage.getItem(LEADS_KEY);
    if (!data) return [];
    const parsed = JSON.parse(data);
    const deletedIds = getDeletedLeadIds();
    // Filter out deleted IDs and test/demo entries
    const cleaned = (Array.isArray(parsed) ? parsed : []).filter(l => 
      l && 
      !deletedIds.includes(l.id) && 
      l.id !== "LEAD-123456" && 
      !l.name?.toLowerCase().includes("manjit singh")
    );
    if (cleaned.length !== parsed.length) {
      safeSetLocalStorage(LEADS_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch (e) {
    return [];
  }
};

export function reconcileApprovedLeads(leadsList, propertiesList) {
  if (!Array.isArray(leadsList) || !Array.isArray(propertiesList)) {
    return { leads: leadsList || [], changed: false };
  }
  const initialIds = new Set(initialProperties.map(ip => ip.id));
  const customProps = propertiesList.filter(p => p && p.id && !initialIds.has(p.id));
  if (customProps.length === 0) {
    return { leads: leadsList, changed: false };
  }

  let changed = false;
  const nowIso = new Date().toISOString();
  const nextLeads = leadsList.map((lead) => {
    if (!lead || lead.surveyStatus === 'approved' || lead.status === 'approved') {
      return lead;
    }
    const leadPrice = Number(lead.price) || 0;
    const leadLoc = (lead.locality || '').trim().toLowerCase();
    const leadCat = (lead.category || '').trim().toLowerCase();
    const leadCreatedMs = new Date(lead.createdAt || 0).getTime();

    const matchedProp = customProps.find((p) => {
      if (p.sourceLeadId) return p.sourceLeadId === lead.id;
      if (leadPrice <= 0 || Number(p.price) !== leadPrice) return false;
      if (!leadLoc || (p.location || '').trim().toLowerCase() !== leadLoc) return false;
      if (leadCat && (p.category || '').trim().toLowerCase() !== leadCat) return false;
      if (lead.frontWidth && p.frontWidth && p.frontWidth !== lead.frontWidth) return false;
      if (lead.depth && p.depth && p.depth !== lead.depth) return false;
      const propTimeMs = new Date(p.updatedAt || p.dateAdded || 0).getTime();
      return propTimeMs >= leadCreatedMs - 86400000;
    });

    if (matchedProp) {
      changed = true;
      return {
        ...lead,
        surveyStatus: 'approved',
        status: 'approved',
        publishedPropertyId: matchedProp.id,
        updatedAt: nowIso
      };
    }
    return lead;
  });

  if (changed) {
    safeSetLocalStorage(LEADS_KEY, JSON.stringify(nextLeads));
  }
  return { leads: nextLeads, changed };
}

function fitCloudPayloadToLimit(payload, maxBytes = 62000) {
  let str = JSON.stringify(payload);
  if (str.length <= maxBytes) return str;

  // 1. Strip photos on already-approved leads first (their live property holds photos)
  payload.leads.forEach((l) => {
    if (l.surveyStatus === 'approved' || l.status === 'approved') {
      l.images = [];
    }
  });
  str = JSON.stringify(payload);
  if (str.length <= maxBytes) return str;

  // 2. Keep only 1 cover photo per custom property while keeping pending survey photos intact
  payload.properties = payload.properties.map((p) => {
    const cover = p.images?.[0] || p.imageUrl || '/images/properties/gurdaspur_plotted_colony.jpg';
    return { ...p, images: cover ? [cover] : [], imageUrl: cover };
  });
  str = JSON.stringify(payload);
  if (str.length <= maxBytes) return str;

  // 3. Progressively trim pending lead extra photos (keep photo #1 for newest pending leads first)
  for (let cap = 2; cap >= 1; cap--) {
    payload.leads.forEach((l) => {
      if (Array.isArray(l.images) && l.images.length > cap) {
        l.images = l.images.slice(0, cap);
      }
    });
    str = JSON.stringify(payload);
    if (str.length <= maxBytes) return str;
  }

  // 4. Trim oldest pending lead photos, then oldest property cover photos without ever deleting properties/leads metadata
  for (let i = payload.leads.length - 1; i >= 0; i--) {
    if (payload.leads[i].images?.length) {
      payload.leads[i].images = [];
      str = JSON.stringify(payload);
      if (str.length <= maxBytes) return str;
    }
  }
  for (let i = payload.properties.length - 1; i >= 0; i--) {
    if (payload.properties[i].images?.length || (payload.properties[i].imageUrl || '').startsWith('data:')) {
      payload.properties[i].images = [];
      payload.properties[i].imageUrl = '/images/properties/gurdaspur_plotted_colony.jpg';
      str = JSON.stringify(payload);
      if (str.length <= maxBytes) return str;
    }
  }
  return str;
}

// Push leads & custom properties to cloud storage bin for cross-device sync
export async function pushCloudData(leadsToPush, propertiesToPush) {
  try {
    const rawLeads = leadsToPush || getLeads();
    const deletedIds = getDeletedLeadIds();
    
    // Sanitize leads and upload/preserve up to 15 photos + video URLs (up to 200 records cleanly)
    const sanitizedLeads = await Promise.all(
      rawLeads
        .filter(l => l && !deletedIds.includes(l.id) && l.id !== 'LEAD-123456' && !l.name?.toLowerCase().includes('manjit singh'))
        .slice(0, 200)
        .map(async (l) => {
          const copy = { ...l };
          if (copy.videoFile) {
            copy.videoFile = {
              name: copy.videoFile.name,
              size: copy.videoFile.size,
              url: copy.videoFile.url || '',
              hasVideo: true,
              mediaId: copy.videoFile.mediaId || (copy.id + '_video')
            };
          }
          if (!copy.videoUrl && copy.videoFile?.url) {
            copy.videoUrl = copy.videoFile.url;
          }
          if (copy.images && Array.isArray(copy.images)) {
            const compressedLeadImgs = await Promise.all(
              copy.images.slice(0, 15).map(async (img) => {
                if (typeof img === 'string') {
                  return await promoteDataUrlToCloud(img, 14000);
                } else if (img && typeof img === 'object') {
                  const rawUrl = img.url || img.dataUrl || '';
                  if (!rawUrl) return null;
                  const compactUrl = await promoteDataUrlToCloud(rawUrl, 14000);
                  if (!compactUrl) return null;
                  return { tag: img.tag || 'Property View', url: compactUrl, name: img.name || '' };
                }
                return null;
              })
            );
            copy.images = compressedLeadImgs.filter(Boolean);
          }
          return copy;
        })
    );

    const allProps = propertiesToPush || getProperties();
    const rawCustomProps = allProps.filter(
      p => p && p.id && !initialProperties.some(ip => ip.id === p.id)
    ).slice(0, 200);

    const propImgBudget = rawCustomProps.length > 3 ? 10500 : 15000;
    const customProps = await Promise.all(rawCustomProps.map(async (p) => {
      const copy = { ...p };
      if (copy.videoUrl && copy.videoUrl.startsWith('data:')) {
        copy.videoUrl = '';
      }
      if (copy.images && Array.isArray(copy.images)) {
        const compressedImgs = await Promise.all(
          copy.images.slice(0, 15).map(async (img) => {
            const rawUrl = typeof img === 'string' ? img : (img?.url || img?.dataUrl || '');
            if (!rawUrl) return null;
            return await promoteDataUrlToCloud(rawUrl, propImgBudget);
          })
        );
        copy.images = compressedImgs.filter(Boolean);
      }
      if (copy.imageUrl && typeof copy.imageUrl === 'object') {
        copy.imageUrl = copy.imageUrl.url || copy.imageUrl.dataUrl || '';
      }
      if (copy.imageUrl && copy.imageUrl.startsWith('data:image/')) {
        copy.imageUrl = await promoteDataUrlToCloud(copy.imageUrl, propImgBudget);
      }
      if (!copy.imageUrl || (copy.imageUrl.startsWith('data:') && copy.imageUrl.length > 22000)) {
        copy.imageUrl = copy.images?.[0] || '/images/properties/gurdaspur_plotted_colony.jpg';
      }
      return copy;
    }));

    let payload = {
      leads: sanitizedLeads,
      properties: customProps,
      deletedIds: deletedIds,
      deletedPropertyIds: getDeletedPropertyIds(),
      updatedAt: new Date().toISOString()
    };

    const fullPayloadStr = JSON.stringify(payload);

    // 1. Primary Sync: Same-origin Vercel API endpoint (backed by full-capacity Vercel Blob DB)
    let pushed = false;
    try {
      const apiRes = await fetch(API_SYNC_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: fullPayloadStr
      });
      if (apiRes.ok) {
        const json = await apiRes.json();
        if (json.success) pushed = true;
      }
    } catch (e) {
      // Fallback to direct bin only if same-origin API is unavailable (e.g. local Vite dev)
    }

    // 2. Direct Bin Fallback (only if API endpoint unreachable) — NEVER wipe properties or strip metadata!
    if (!pushed) {
      let mergedFallback = JSON.parse(fullPayloadStr);
      try {
        const curRes = await fetch(`${CLOUD_SYNC_BIN}?t=${Date.now()}`);
        if (curRes.ok) {
          const curParsed = parseCloudJson(await curRes.text());
          if (curParsed && Array.isArray(curParsed.leads)) {
            const delSet = new Set([...deletedIds, ...(curParsed.deletedIds || [])]);
            const delPropSet = new Set([...getDeletedPropertyIds(), ...(curParsed.deletedPropertyIds || [])]);
            const leadMap = new Map();
            curParsed.leads.filter(l => l && l.id && !delSet.has(l.id)).forEach(l => leadMap.set(l.id, l));
            sanitizedLeads.filter(l => l && l.id && !delSet.has(l.id)).forEach(l => leadMap.set(l.id, l));
            const propMap = new Map();
            (curParsed.properties || []).filter(p => p && p.id && !delPropSet.has(p.id)).forEach(p => propMap.set(p.id, p));
            customProps.filter(p => p && p.id && !delPropSet.has(p.id)).forEach(p => propMap.set(p.id, p));
            mergedFallback = {
              leads: Array.from(leadMap.values()).slice(0, 25),
              properties: Array.from(propMap.values()).slice(0, 15),
              deletedIds: Array.from(delSet),
              deletedPropertyIds: Array.from(delPropSet),
              updatedAt: new Date().toISOString()
            };
          }
        }
      } catch (_) {}

      const safeFallbackStr = fitCloudPayloadToLimit(mergedFallback, 55000);
      const res = await fetch(CLOUD_SYNC_BIN, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: safeFallbackStr
      });

      if (res.ok) {
        pushed = true;
      } else {
        console.warn("Direct bin push status:", res.status);
      }
    }
    return { success: pushed };
  } catch (err) {
    console.warn("Failed pushing cloud update:", err);
    return { success: false, error: err.message };
  }
}

// Sync latest leads & properties from cloud bin across all devices
export async function syncCloudData() {
  try {
    let cloudData = null;

    // 1. Primary Sync: Same-origin Vercel API (CORS-free, strips upstream HTML & cache-busted)
    try {
      const apiRes = await fetch(`${API_SYNC_ENDPOINT}?t=${Date.now()}`, { cache: 'no-store' });
      if (apiRes.ok) {
        const parsed = await apiRes.json();
        if (parsed && parsed.syncOk !== false && !parsed._error) {
          cloudData = parsed;
        }
      }
    } catch (e) {
      // Fallback
    }

    // 2. Fallback: Direct bin with safe HTML-stripping parser
    if (!cloudData || !Array.isArray(cloudData.leads)) {
      try {
        const res = await fetch(`${CLOUD_SYNC_BIN}?t=${Date.now()}`);
        if (res.ok) {
          const parsed = parseCloudJson(await res.text());
          if (parsed && Array.isArray(parsed.leads)) {
            cloudData = parsed;
          }
        }
      } catch (e) {
        // Offline or network error
      }
    }

    // CRITICAL: If cloud read failed, DO NOT overwrite cloud with local data!
    if (!cloudData || !Array.isArray(cloudData.leads)) {
      return { leads: getLeads(), properties: getProperties(), syncOk: false };
    }

    // 1. Merge Cloud Leads with Local Leads, filtering out all deleted/blacklisted IDs
    const deletedIds = new Set([
      ...getDeletedLeadIds(),
      ...(Array.isArray(cloudData.deletedIds) ? cloudData.deletedIds : [])
    ]);
    localStorage.setItem(DELETED_LEADS_KEY, JSON.stringify(Array.from(deletedIds)));

    const deletedPropIds = new Set([
      ...getDeletedPropertyIds(),
      ...(Array.isArray(cloudData.deletedPropertyIds) ? cloudData.deletedPropertyIds : [])
    ]);
    localStorage.setItem(DELETED_PROPERTIES_KEY, JSON.stringify(Array.from(deletedPropIds)));

    const localLeads = getLeads().filter(l => l && !deletedIds.has(l.id));
    const cloudLeads = cloudData.leads.filter(
      cl => cl && !deletedIds.has(cl.id) && cl.id !== 'LEAD-123456' && !cl.name?.toLowerCase().includes('manjit singh')
    );

    const cloudLeadIds = new Set(cloudLeads.map(c => c.id));
    const mergedLeadsMap = new Map();
    localLeads.forEach(l => mergedLeadsMap.set(l.id, l));
    cloudLeads.forEach(cl => {
      if (!mergedLeadsMap.has(cl.id)) {
        mergedLeadsMap.set(cl.id, cl);
      } else {
        const existing = mergedLeadsMap.get(cl.id);
        const existingTime = new Date(existing.updatedAt || existing.createdAt || 0).getTime();
        const cloudTime = new Date(cl.updatedAt || cl.createdAt || 0).getTime();
        const combined = cloudTime >= existingTime ? { ...existing, ...cl } : { ...cl, ...existing };
        // Preserve higher-res local photos/video if cloud copy stripped them
        if (existing.images && existing.images.length > 0 && (!cl.images || cl.images.length === 0)) {
          combined.images = existing.images;
        }
        if (existing.videoFile && existing.videoFile.dataUrl && (!cl.videoFile || !cl.videoFile.dataUrl)) {
          combined.videoFile = existing.videoFile;
        }
        mergedLeadsMap.set(cl.id, combined);
      }
    });

    const mergedLeads = Array.from(mergedLeadsMap.values())
      .filter(l => l && !deletedIds.has(l.id) && l.id !== 'LEAD-123456' && !l.name?.toLowerCase().includes('manjit singh'))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    safeSetLocalStorage(LEADS_KEY, JSON.stringify(mergedLeads));

    // 2. Merge Cloud Properties with Local Properties (custom/new listings ALWAYS appear FIRST on all devices)
    const localProps = getProperties().filter(p => p && p.id && !deletedPropIds.has(p.id));
    const initialIds = new Set(initialProperties.map(ip => ip.id));

    const customMap = new Map();
    // Add local custom properties first
    localProps.filter(p => !initialIds.has(p.id)).forEach(p => customMap.set(p.id, p));
    // Merge cloud properties (allowing updates to title, price, photos, etc.)
    const cloudProps = Array.isArray(cloudData.properties) ? cloudData.properties : [];
    const cloudPropMap = new Map();
    cloudProps.forEach(cp => {
      if (!cp || !cp.id || deletedPropIds.has(cp.id)) return;
      cloudPropMap.set(cp.id, cp);
      const existing = customMap.get(cp.id);
      if (!existing) {
        customMap.set(cp.id, cp);
      } else {
        const exTime = new Date(existing.updatedAt || existing.dateAdded || 0).getTime();
        const clTime = new Date(cp.updatedAt || cp.dateAdded || 0).getTime();
        const merged = clTime >= exTime ? { ...existing, ...cp } : { ...cp, ...existing };
        const existingRealImgs = (existing.images || []).filter(i => i && (typeof i === 'string' ? i : (i.url || i.dataUrl)));
        const cloudHasRealImgs = Array.isArray(cp.images) && cp.images.some(i => i && (typeof i === 'string' ? i : (i.url || i.dataUrl)));
        // Never overwrite real local photos with empty cloud images or default stock placeholder
        if (!cloudHasRealImgs && (existingRealImgs.length > 0 || (existing.imageUrl && existing.imageUrl.startsWith('data:image/')))) {
          merged.images = existingRealImgs.length > 0 ? existingRealImgs : [existing.imageUrl];
          merged.imageUrl = (existing.imageUrl && existing.imageUrl.startsWith('data:image/'))
            ? existing.imageUrl
            : merged.images[0];
        }
        customMap.set(cp.id, merged);
      }
    });

    const mergedCustomProps = Array.from(customMap.values())
      .sort((a, b) => new Date(b.updatedAt || b.dateAdded || 0) - new Date(a.updatedAt || a.dateAdded || 0));
    const defaultProps = localProps.filter(p => initialIds.has(p.id));
    const currentProps = [...mergedCustomProps, ...defaultProps];
    safeSetLocalStorage(PROPERTIES_KEY, JSON.stringify(currentProps));

    const { leads: reconciledLeads, changed: hasReconciledLeads } = reconcileApprovedLeads(mergedLeads, currentProps);

    const cloudLeadMap = new Map(cloudLeads.map(c => [c.id, c]));
    // Push if local had leads/properties missing from cloud or unsynced pending lead photos or reconciled pending leads
    const hasUnsyncedLocalLeads = localLeads.some(l => {
      if (!l || !l.id) return false;
      const cl = cloudLeadMap.get(l.id);
      if (!cl) return true;
      const localHasPhoto = Array.isArray(l.images) && l.images.length > 0;
      const cloudMissingPhoto = !Array.isArray(cl.images) || cl.images.length === 0;
      return localHasPhoto && cloudMissingPhoto && l.surveyStatus !== 'approved';
    });
    const hasUnsyncedLocalProps = localProps.some(p => {
      if (!p || !p.id || initialIds.has(p.id)) return false;
      const cp = cloudPropMap.get(p.id);
      if (!cp) return true;
      const localHasPhoto = (Array.isArray(p.images) && p.images.length > 0) || (typeof p.imageUrl === 'string' && p.imageUrl.startsWith('data:image/'));
      const cloudMissingPhoto = (!Array.isArray(cp.images) || cp.images.length === 0) && !(typeof cp.imageUrl === 'string' && cp.imageUrl.startsWith('data:image/'));
      return localHasPhoto && cloudMissingPhoto;
    });
    if (hasUnsyncedLocalLeads || hasUnsyncedLocalProps || hasReconciledLeads) {
      pushCloudData(reconciledLeads, currentProps);
    }

    return { leads: reconciledLeads, properties: currentProps, syncOk: true };
  } catch (err) {
    console.warn("Cloud sync failed or offline:", err);
    return { leads: getLeads(), properties: getProperties(), syncOk: false };
  }
}

// Helper to auto-publish a survey lead as a live property
export function autoPublishSurvey(survey) {
  try {
    const priceNum = parseFloat(survey.price) || 0;
    const isRent = survey.purpose === 'rent';
    const sizeStr = survey.size || (survey.category === 'room' ? '1 Room Set' : '10 Marla');
    const newId = `GP-${Math.floor(100 + Math.random() * 900)}`;

    const defaultCover = survey.category === 'room'
      ? '/images/properties/gurdaspur_real_kothi.jpg'
      : survey.category === 'kothi'
      ? '/images/properties/gurdaspur_real_kothi.jpg'
      : survey.category === 'commercial'
      ? '/images/properties/gurdaspur_commercial_sco.jpg'
      : survey.category === 'land'
      ? '/images/properties/punjab_tubewell_farm.jpg'
      : '/images/properties/gurdaspur_plotted_colony.jpg';

    const images = (survey.images && survey.images.length > 0) ? survey.images : [defaultCover];

    const newProp = {
      id: newId,
      title: `${sizeStr} for ${isRent ? 'Rent' : 'Sale'} in ${survey.locality}`,
      category: survey.category || (isRent ? 'rent' : 'kothi'),
      purpose: survey.purpose || 'rent',
      price: priceNum,
      pricePerUnit: isRent 
        ? `₹${priceNum.toLocaleString('en-IN')}/mo` 
        : (priceNum >= 10000000 ? `₹${(priceNum / 10000000).toFixed(2)} Cr` : `₹${(priceNum / 100000).toFixed(2)} Lakh`),
      size: survey.size || '10 Marla',
      unit: survey.category === 'land' ? 'Kanal' : 'Marla',
      sqft: (parseFloat(survey.size) || 10) * 225,
      location: survey.locality || 'Gurdaspur',
      cityArea: survey.subArea ? `${survey.subArea}, ${survey.locality}` : survey.locality,
      description: `${sizeStr} available in ${survey.locality}. Road width: ${survey.roadWidth || '30 Ft'}. ${survey.notes || ''} Direct owner verified by Gurdaspur Property field team.`,
      amenities: [
        survey.parking || 'Parking Available',
        survey.waterSupply || 'Water Supply',
        'Physical GPS Verified',
        'Direct Landlord Deal'
      ],
      imageUrl: images[0],
      images: images,
      videoUrl: survey.videoUrl || '',
      badge: 'Verified Field Survey',
      verified: true,
      facing: survey.facing || 'East',
      status: 'available',
      dateAdded: new Date().toISOString().split('T')[0]
    };

    const currentProps = getProperties();
    const updatedProps = [newProp, ...currentProps];
    saveProperties(updatedProps);
    return newProp;
  } catch (err) {
    console.error("Auto publish error:", err);
    return null;
  }
}

export const addLead = async (lead) => {
  try {
    // Sync existing cloud leads first so we never drop entries from other staff/devices
    try {
      await syncCloudData();
    } catch (_) {}

    const leads = getLeads();
    const newId = "LEAD-" + Date.now().toString().slice(-6);

    // Save video in IndexedDB ONLY (never store multi-MB video dataUrl in localStorage)
    let sanitizedVideoFile = null;
    if (lead.videoFile) {
      if (lead.videoFile.dataUrl) {
        await saveMediaItem(newId + '_video', lead.videoFile.dataUrl, {
          name: lead.videoFile.name,
          size: lead.videoFile.size
        });
      }
      sanitizedVideoFile = {
        name: lead.videoFile.name,
        size: lead.videoFile.size,
        url: lead.videoFile.url || lead.videoUrl || '',
        hasVideo: true,
        mediaId: newId + '_video'
      };
    }

    const nowIso = new Date().toISOString();
    const newLead = {
      ...lead,
      id: newId,
      videoFile: sanitizedVideoFile,
      createdAt: lead.createdAt || nowIso,
      updatedAt: nowIso,
      status: "new"
    };

    const currentSettings = getSettings();
    if (currentSettings.autoPublishSurveys && (newLead.isSurvey || newLead.type === 'field_survey')) {
      autoPublishSurvey(newLead);
      newLead.surveyStatus = 'approved';
    }

    leads.unshift(newLead);
    safeSetLocalStorage(LEADS_KEY, JSON.stringify(leads));

    // Await cloud push for cross-device visibility
    const pushRes = await pushCloudData(leads);

    return { ...newLead, cloudSynced: !!pushRes?.success };
  } catch (e) {
    console.error("Error adding lead", e);
    return { ...lead, cloudSynced: false };
  }
};

export const saveLeads = (leads) => {
  try {
    safeSetLocalStorage(LEADS_KEY, JSON.stringify(leads));
    pushCloudData(leads);
  } catch (e) {
    console.error("Error saving leads", e);
  }
};

export const updateLead = (leadId, updatedFields, skipCloudPush = false) => {
  try {
    const nowIso = new Date().toISOString();
    const leads = getLeads().map((l) => {
      if (l.id === leadId) {
        return { ...l, ...updatedFields, updatedAt: nowIso };
      }
      return l;
    });
    safeSetLocalStorage(LEADS_KEY, JSON.stringify(leads));
    if (!skipCloudPush) {
      pushCloudData(leads);
    }
    return leads;
  } catch (e) {
    console.error("Error updating lead", e);
    return getLeads();
  }
};

export const deleteLead = (leadId) => {
  try {
    markLeadDeleted(leadId);
    const leads = getLeads().filter((l) => l.id !== leadId);
    safeSetLocalStorage(LEADS_KEY, JSON.stringify(leads));
    pushCloudData(leads);
  } catch (e) {
    console.error("Error deleting lead", e);
  }
};

export const resetToDefault = () => {
  safeSetLocalStorage(PROPERTIES_KEY, JSON.stringify(initialProperties));
  safeSetLocalStorage(SETTINGS_KEY, JSON.stringify(defaultSettings));
};

const CUSTOMER_USER_KEY = "gp_customer_user_v1";

export const getCustomerUser = () => {
  try {
    const data = localStorage.getItem(CUSTOMER_USER_KEY);
    return data ? JSON.parse(data) : null;
  } catch (e) {
    return null;
  }
};

export const setCustomerUser = (user) => {
  try {
    if (user) {
      localStorage.setItem(CUSTOMER_USER_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(CUSTOMER_USER_KEY);
    }
  } catch (e) {
    console.error("Error saving customer session", e);
  }
};

export const clearCustomerUser = () => {
  try {
    localStorage.removeItem(CUSTOMER_USER_KEY);
  } catch (e) {
    console.error(e);
  }
};

const ADMIN_SESSION_KEY = "gp_admin_session_v1";

export const getAdminSession = () => {
  try {
    const raw = localStorage.getItem(ADMIN_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.authenticated && (parsed.role === 'admin' || parsed.role === 'surveyor')) {
      return parsed;
    }
    return null;
  } catch (e) {
    return null;
  }
};

export const setAdminSession = (role) => {
  try {
    localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify({
      authenticated: true,
      role,
      loggedInAt: new Date().toISOString()
    }));
  } catch (e) {
    console.error("Error saving admin session", e);
  }
};

export const clearAdminSession = () => {
  try {
    localStorage.removeItem(ADMIN_SESSION_KEY);
  } catch (e) {
    console.error("Error clearing admin session", e);
  }
};

const EXTERNAL_CITY_NAMES = [
  'jalandhar', 'pathankot', 'amritsar', 'batala', 'hoshiarpur',
  'kalanaur', 'dhariwal', 'qadian', 'sujjanpur', 'mukerian',
  'dasuya', 'tarn taran', 'kapurthala', 'ludhiana', 'chandigarh', 'mohali', 'dinanagar'
];

const GURDASPUR_ROAD_PRESETS = [
  'tibri road', 'jail road', 'trimmu road', 'hardochhani road',
  'hanuman chowk', 'dinanagar bypass', 'batala road', 'behrampur road',
  'kahnuwan road', 'sadar bazar & city center', 'all localities'
];

export function hasNonGurdaspurCityName(text) {
  const t = String(text || '').toLowerCase();
  return EXTERNAL_CITY_NAMES.some((city) => new RegExp(`\\b${city}\\b`, 'i').test(t));
}

export function formatCitySuffix(areaText) {
  const clean = String(areaText || '').trim();
  if (!clean) return 'Gurdaspur';
  if (/gurdaspur/i.test(clean) || hasNonGurdaspurCityName(clean)) return clean;
  return `${clean}, Gurdaspur`;
}

export function formatPropertyLocationDisplay(property) {
  if (!property) {
    return {
      landmark: '',
      sideArea: 'Gurdaspur',
      showSideArea: false,
      primaryBadgeText: 'Gurdaspur',
      fullLocationLine: 'Gurdaspur',
      formattedDescription: ''
    };
  }

  const rawSideArea = String(property.location || '').trim();
  const rawCityArea = String(property.cityArea || '').trim();
  const rawDesc = String(property.description || '').trim();

  // Extract explicit landmark from property.subArea, description, or cityArea
  let landmark = String(property.subArea || '').trim();
  if (!landmark && rawDesc) {
    const descMatch = rawDesc.match(/Location\s*\/\s*Landmark:\s*([^.\n•]+)/i);
    if (descMatch?.[1]) {
      landmark = descMatch[1].trim();
    }
  }
  if (!landmark && rawCityArea) {
    const firstPart = rawCityArea.split(/[•,]/)[0]?.trim() || '';
    const cleanedFirst = firstPart.replace(/^Near\s+/i, '').trim();
    if (
      cleanedFirst &&
      cleanedFirst.toLowerCase() !== rawSideArea.toLowerCase() &&
      cleanedFirst.toLowerCase() !== 'gurdaspur' &&
      cleanedFirst.toLowerCase() !== 'all localities'
    ) {
      landmark = firstPart;
    }
  }

  const hasDistinctLandmark = Boolean(
    landmark &&
    landmark.toLowerCase() !== rawSideArea.toLowerCase() &&
    landmark.toLowerCase() !== 'gurdaspur'
  );

  // If landmark explicitly names another city (e.g. Jalandhar / Pathankot) while sideArea was a Gurdaspur road default, suppress mismatched road
  const landmarkHasExternalCity = hasNonGurdaspurCityName(landmark);
  const sideLower = rawSideArea.toLowerCase();
  const sideIsGurdaspurPreset = GURDASPUR_ROAD_PRESETS.includes(sideLower);
  const landmarkMatchesSide = sideLower && landmark.toLowerCase().includes(sideLower.replace(/\s+(road|bypass|area)$/i, '').trim());
  const suppressMismatchedSideArea = Boolean(
    hasDistinctLandmark && landmarkHasExternalCity && sideIsGurdaspurPreset && !landmarkMatchesSide
  );

  const sideAreaLabel = (!rawSideArea || rawSideArea === 'All Localities' || suppressMismatchedSideArea)
    ? ''
    : rawSideArea;

  const showSideArea = Boolean(sideAreaLabel && (!hasDistinctLandmark || sideAreaLabel.toLowerCase() !== landmark.toLowerCase()));
  const sideAreaWithCity = sideAreaLabel ? formatCitySuffix(sideAreaLabel) : '';

  const primaryBadgeText = hasDistinctLandmark
    ? (showSideArea ? `${landmark} • ${sideAreaLabel}` : landmark)
    : (sideAreaLabel || 'Gurdaspur');

  const fullLocationLine = hasDistinctLandmark
    ? (showSideArea ? `${landmark} • ${sideAreaWithCity}` : landmark)
    : (sideAreaWithCity || rawCityArea || 'Gurdaspur');

  // Ensure Location / Landmark comes first in auto-generated descriptions without wrong city/side area
  let formattedDescription = rawDesc;
  if (rawDesc && hasDistinctLandmark) {
    const oldPattern = /^(.+?)\s+available for\s+(immediate rent|direct sale)\s+in\s+([^.]+)\.\s*Location\s*\/\s*Landmark:\s*([^.]+)\.\s*(.*)$/i;
    const newPattern = /^Location\s*\/\s*Landmark:\s*([^.•]+)\s*•\s*Side Area:\s*([^.]+)\.\s*(.*)$/i;
    const oldMatch = rawDesc.match(oldPattern);
    const newMatch = rawDesc.match(newPattern);
    if (oldMatch) {
      const [, titlePart, dealType, oldSideArea, oldLandmark, tail] = oldMatch;
      const cleanTail = tail ? ` ${tail.trim()}` : '';
      const cleanOldLandmark = oldLandmark.trim();
      const sideText = suppressMismatchedSideArea ? '' : ` • Side Area: ${formatCitySuffix(oldSideArea.replace(/,\s*Gurdaspur$/i, '').trim())}`;
      formattedDescription = `Location / Landmark: ${cleanOldLandmark}${sideText}. ${titlePart.trim()} available for ${dealType}.${cleanTail}`;
    } else if (newMatch) {
      const [, curLandmark, curSideArea, rest] = newMatch;
      const sideText = suppressMismatchedSideArea ? '' : ` • Side Area: ${formatCitySuffix(curSideArea.replace(/,\s*Gurdaspur$/i, '').trim())}`;
      formattedDescription = `Location / Landmark: ${curLandmark.trim()}${sideText}. ${rest.trim()}`;
    } else if (/available for (sale|rent) in [^.]+\.\s*Near\s+/i.test(rawDesc)) {
      const shortMatch = rawDesc.match(/^(.+?)\s+available for\s+(sale|rent)\s+in\s+([^.]+)\.\s*Near\s+([^.]+)\.\s*(.*)$/i);
      if (shortMatch) {
        const [, sizePart, dealType, oldSideArea, oldLandmark, tail] = shortMatch;
        const cleanTail = tail ? ` ${tail.trim()}` : '';
        const sideText = suppressMismatchedSideArea ? '' : ` • Side Area: ${formatCitySuffix(oldSideArea.replace(/,\s*Gurdaspur$/i, '').trim())}`;
        formattedDescription = `Location / Landmark: ${oldLandmark.trim()}${sideText}. ${sizePart.trim()} available for ${dealType}.${cleanTail}`;
      }
    }
  }

  return {
    landmark: hasDistinctLandmark ? landmark : '',
    sideArea: sideAreaLabel,
    showSideArea,
    primaryBadgeText,
    fullLocationLine,
    formattedDescription
  };
}

export function getPropertyShareUrl(propertyId) {
  const origin = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : 'https://www.gurdaspurproperty.in';
  return `${origin}/?property=${encodeURIComponent(propertyId || '')}`;
}

export function getPropertyShareText(property) {
  if (!property) return '';
  const areaInfo = formatPropertyAreaInfo(property);
  const locInfo = formatPropertyLocationDisplay(property);
  const priceLabel = formatIndianPriceLabel(property.price, property.purpose) || property.pricePerUnit || '';
  const url = getPropertyShareUrl(property.id);
  const lines = [
    `*${property.title || 'Property in Gurdaspur'}*`,
    property.purpose === 'rent' ? '🏠 For Rent' : '🏡 For Sale',
    areaInfo?.areaText ? `📐 Area: ${areaInfo.areaText}` : '',
    locInfo?.fullLocationLine ? `📍 Location: ${locInfo.fullLocationLine}` : '',
    priceLabel ? `💰 Price: ${priceLabel}` : '',
    `🔗 Direct Link: ${url}`
  ].filter(Boolean);
  return lines.join('\n');
}

export function sharePropertyOnWhatsApp(property) {
  const text = getPropertyShareText(property);
  window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
}

export async function copyPropertyShareLink(property) {
  const url = getPropertyShareUrl(property?.id);
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(url);
      return url;
    }
  } catch (_) {}
  try {
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return url;
  } catch (_) {
    return url;
  }
}
