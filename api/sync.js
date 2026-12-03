const PRIMARY_BIN = "https://extendsclass.com/api/json-storage/bin/fbcbeeb";

function parseExtendsClassJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('Empty upstream response');
  }
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch (_) {
    // ExtendsClass appends <!doctypehtml>... after the JSON payload
    const htmlIdx = trimmed.search(/<!doctype|<html/i);
    if (htmlIdx > 0) {
      const jsonPart = trimmed.slice(0, htmlIdx).trim();
      return JSON.parse(jsonPart);
    }
    // Fallback: extract top-level balanced JSON object
    const start = trimmed.indexOf('{');
    if (start >= 0) {
      let depth = 0;
      let inStr = false;
      let esc = false;
      for (let i = start; i < trimmed.length; i++) {
        const ch = trimmed[i];
        if (esc) { esc = false; continue; }
        if (ch === '\\' && inStr) { esc = true; continue; }
        if (ch === '"') { inStr = !inStr; continue; }
        if (!inStr) {
          if (ch === '{') depth++;
          else if (ch === '}') {
            depth--;
            if (depth === 0) {
              return JSON.parse(trimmed.slice(start, i + 1));
            }
          }
        }
      }
    }
    throw new Error('Could not extract valid JSON from upstream');
  }
}

async function fetchCurrentCloudState() {
  const response = await fetch(`${PRIMARY_BIN}?t=${Date.now()}`, {
    headers: {
      'Accept': 'application/json',
      'Cache-Control': 'no-cache, no-store',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
    }
  });
  if (!response.ok) {
    throw new Error(`Upstream GET status ${response.status}`);
  }
  const rawText = await response.text();
  return parseExtendsClassJson(rawText);
}

function mergeLeads(existingLeads = [], incomingLeads = [], deletedIdsSet = new Set()) {
  const map = new Map();

  const isBlacklisted = (l) => {
    if (!l || !l.id) return true;
    if (deletedIdsSet.has(l.id)) return true;
    if (l.id === 'LEAD-123456') return true;
    if (l.name && l.name.toLowerCase().includes('manjit singh')) return true;
    return false;
  };

  for (const item of existingLeads) {
    if (!isBlacklisted(item)) {
      map.set(item.id, item);
    }
  }

  for (const item of incomingLeads) {
    if (isBlacklisted(item)) continue;
    const prev = map.get(item.id);
    if (!prev) {
      map.set(item.id, item);
    } else {
      const prevTime = new Date(prev.updatedAt || prev.createdAt || 0).getTime();
      const incTime = new Date(item.updatedAt || item.createdAt || 0).getTime();
      // Merge while letting newer update win, and preserve non-empty media & detailed fields
      const newer = incTime >= prevTime ? { ...prev, ...item } : { ...item, ...prev };
      const older = incTime >= prevTime ? prev : item;
      if ((!newer.images || newer.images.length === 0) && older.images && older.images.length > 0) {
        newer.images = older.images;
      }
      if (!newer.videoFile && older.videoFile) {
        newer.videoFile = older.videoFile;
      }
      if (!newer.videoUrl && older.videoUrl) {
        newer.videoUrl = older.videoUrl;
      }
      map.set(item.id, newer);
    }
  }

  return Array.from(map.values())
    .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))
    .slice(0, 40);
}

function mergeProperties(existingProps = [], incomingProps = [], deletedPropIdsSet = new Set()) {
  const map = new Map();
  for (const p of existingProps) {
    if (p && p.id && !deletedPropIdsSet.has(p.id)) {
      map.set(p.id, p);
    }
  }
  for (const p of incomingProps) {
    if (p && p.id && !deletedPropIdsSet.has(p.id)) {
      const prev = map.get(p.id);
      if (!prev) {
        map.set(p.id, p);
      } else {
        const prevTime = new Date(prev.updatedAt || prev.dateAdded || 0).getTime();
        const incTime = new Date(p.updatedAt || p.dateAdded || 0).getTime();
        const merged = incTime >= prevTime ? { ...prev, ...p } : { ...p, ...prev };
        if ((!merged.images || merged.images.length === 0) && prev.images && prev.images.length > 0) {
          merged.images = prev.images;
          if (!merged.imageUrl || merged.imageUrl.startsWith('/images/properties/')) {
            merged.imageUrl = prev.imageUrl || prev.images[0];
          }
        }
        map.set(p.id, merged);
      }
    }
  }
  return Array.from(map.values())
    .sort((a, b) => new Date(b.updatedAt || b.dateAdded || 0) - new Date(a.updatedAt || a.dateAdded || 0))
    .slice(0, 25);
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    try {
      const data = await fetchCurrentCloudState();
      return res.status(200).json({
        leads: Array.isArray(data.leads) ? data.leads : [],
        properties: Array.isArray(data.properties) ? data.properties : [],
        deletedIds: Array.isArray(data.deletedIds) ? data.deletedIds : [],
        deletedPropertyIds: Array.isArray(data.deletedPropertyIds) ? data.deletedPropertyIds : [],
        updatedAt: data.updatedAt || null,
        syncOk: true
      });
    } catch (err) {
      console.error("API Sync GET Error:", err);
      return res.status(502).json({
        leads: [],
        properties: [],
        syncOk: false,
        _error: err.message
      });
    }
  }

  if (req.method === 'POST' || req.method === 'PUT') {
    try {
      let bodyData = req.body;
      if (typeof bodyData === 'string') {
        try { bodyData = JSON.parse(bodyData); } catch (e) {}
      }
      if (!bodyData || typeof bodyData !== 'object') {
        return res.status(400).json({ success: false, error: 'Invalid JSON body' });
      }

      // Fetch current cloud state first so devices never overwrite each other
      let existing = { leads: [], properties: [], deletedIds: [], deletedPropertyIds: [] };
      try {
        existing = await fetchCurrentCloudState();
      } catch (readErr) {
        console.warn("Could not read existing cloud state before merge:", readErr.message);
      }

      const deletedIdsSet = new Set([
        ...(Array.isArray(existing.deletedIds) ? existing.deletedIds : []),
        ...(Array.isArray(bodyData.deletedIds) ? bodyData.deletedIds : [])
      ]);

      const deletedPropIdsSet = new Set([
        ...(Array.isArray(existing.deletedPropertyIds) ? existing.deletedPropertyIds : []),
        ...(Array.isArray(bodyData.deletedPropertyIds) ? bodyData.deletedPropertyIds : [])
      ]);

      const mergedLeads = mergeLeads(
        Array.isArray(existing.leads) ? existing.leads : [],
        Array.isArray(bodyData.leads) ? bodyData.leads : [],
        deletedIdsSet
      );

      const mergedProps = mergeProperties(
        Array.isArray(existing.properties) ? existing.properties : [],
        Array.isArray(bodyData.properties) ? bodyData.properties : [],
        deletedPropIdsSet
      );

      let mergedPayload = {
        leads: mergedLeads,
        properties: mergedProps,
        deletedIds: Array.from(deletedIdsSet).slice(-100),
        deletedPropertyIds: Array.from(deletedPropIdsSet).slice(-100),
        updatedAt: new Date().toISOString()
      };

      // Strip any oversized inline video dataUrl before persisting
      mergedPayload.leads = mergedPayload.leads.map(l => {
        if (l?.videoFile?.dataUrl) {
          return {
            ...l,
            videoFile: {
              name: l.videoFile.name,
              size: l.videoFile.size,
              hasVideo: true,
              mediaId: l.videoFile.mediaId || `${l.id}_video`
            }
          };
        }
        return l;
      });

      // Enforce safe ExtendsClass bin budget progressively, prioritizing pending survey photos and property covers
      const fitPayload = (pObj, maxBytes = 62000) => {
        let s = JSON.stringify(pObj);
        if (s.length <= maxBytes) return s;

        pObj.leads.forEach(l => {
          if (l.surveyStatus === 'approved' || l.status === 'approved') {
            l.images = [];
          }
        });
        s = JSON.stringify(pObj);
        if (s.length <= maxBytes) return s;

        pObj.properties = pObj.properties.map(p => {
          const cover = p.images?.[0] || p.imageUrl || '/images/properties/gurdaspur_plotted_colony.jpg';
          return { ...p, images: cover ? [cover] : [], imageUrl: cover };
        });
        s = JSON.stringify(pObj);
        if (s.length <= maxBytes) return s;

        for (let cap = 2; cap >= 1; cap--) {
          pObj.leads.forEach(l => {
            if (Array.isArray(l.images) && l.images.length > cap) {
              l.images = l.images.slice(0, cap);
            }
          });
          s = JSON.stringify(pObj);
          if (s.length <= maxBytes) return s;
        }

        for (let i = pObj.leads.length - 1; i >= 0; i--) {
          if (pObj.leads[i].images?.length) {
            pObj.leads[i].images = [];
            s = JSON.stringify(pObj);
            if (s.length <= maxBytes) return s;
          }
        }
        for (let i = pObj.properties.length - 1; i >= 0; i--) {
          if (pObj.properties[i].images?.length || (pObj.properties[i].imageUrl || '').startsWith('data:')) {
            pObj.properties[i].images = [];
            pObj.properties[i].imageUrl = '/images/properties/gurdaspur_plotted_colony.jpg';
            s = JSON.stringify(pObj);
            if (s.length <= maxBytes) return s;
          }
        }
        return s;
      };

      const payloadStr = fitPayload(mergedPayload, 62000);

      const response = await fetch(PRIMARY_BIN, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'
        },
        body: payloadStr
      });

      const responseText = await response.text();

      if (!response.ok) {
        return res.status(502).json({
          success: false,
          status: response.status,
          upstreamError: responseText.slice(0, 300)
        });
      }

      return res.status(200).json({
        success: true,
        leadsCount: mergedPayload.leads.length,
        propertiesCount: mergedPayload.properties.length,
        timestamp: mergedPayload.updatedAt
      });
    } catch (err) {
      console.error("API Sync POST Error:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  }

  return res.status(405).json({ error: 'Method Not Allowed' });
}
