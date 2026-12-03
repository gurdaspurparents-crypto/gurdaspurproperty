import { handleUpload } from '@vercel/blob/client';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async () => ({
        allowedContentTypes: [
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/webp',
          'image/gif',
          'image/heic',
          'image/heif',
          'video/mp4',
          'video/quicktime',
          'video/webm',
          'video/3gpp',
          'video/x-m4v'
        ],
        addRandomSuffix: true,
        maximumSizeInBytes: 50 * 1024 * 1024 // 50MB
      })
    });

    return res.status(200).json(jsonResponse);
  } catch (error) {
    console.error('Vercel Blob upload error:', error);
    return res.status(400).json({ error: error?.message || 'Upload failed' });
  }
}
