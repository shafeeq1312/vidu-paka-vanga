import fs from 'fs';
import path from 'path';
import { env, isLiveAiConfigured } from '../config/env.js';
import { DEMO_ROOM_IMAGES, DEMO_STYLE_IMAGES } from './mockData.js';

function buildInteriorPrompt({
  roomType,
  designStyle,
  furniture,
  wallColor,
  lighting,
  occupancyMode,
  customPrompt,
}) {
  const isRental = occupancyMode === 'rent';
  const parts = [
    `Edit the exact ${roomType} shown in the provided input photo (image 0) into a ${designStyle} interior design style.`,
    'Strictly preserve the original room architecture and geometry: keep the exact same walls, ceiling, floor perspective, window frames, doors, pillars, and camera angle in their exact positions without changing the structure of the house.',
  ];

  if (isRental) {
    parts.push(
      'RENTAL-FRIENDLY MODE (NO PERMANENT CHANGES): Do NOT add permanent wall paint, wall drilling, built-in carpentry, false ceilings, or structural remodeling. Use ONLY reversible, damage-free updates: freestanding movable furniture, area rugs, no-drill curtains, leaning mirrors/art, and plug-in floor or table lamps.'
    );
  } else {
    parts.push(
      'OWNED / BUYING HOME (FULL MAKEOVER): You may include custom wall paint finishes, built-in cabinetry, and architectural lighting fixtures while keeping the room layout intact.'
    );
  }

  if (furniture && furniture.length > 0) {
    parts.push(
      isRental
        ? `Place freestanding, movable ${designStyle} pieces only: ${furniture.join(', ')}.`
        : `Only restyle or place tasteful ${designStyle} furnishings: ${furniture.join(', ')}.`
    );
  }

  if (wallColor) {
    parts.push(
      isRental
        ? `Apply a removable peel-and-stick wallpaper or temporary wall panel finish in ${wallColor} tones without damaging the original walls.`
        : `Finish the existing walls in ${wallColor} tones with natural realistic materials.`
    );
  }

  if (lighting) {
    parts.push(
      isRental
        ? `Apply ${lighting.toLowerCase()} ambient lighting using plug-in floor lamps, table lamps, and natural window light (no ceiling rewiring).`
        : `Apply ${lighting.toLowerCase()} ambient lighting with realistic shadows matching the original windows.`
    );
  }

  if (customPrompt && customPrompt.trim()) {
    parts.push(`Additional user preferences: ${customPrompt.trim()}`);
  }

  parts.push(
    'Render a photorealistic architectural interior photograph. Do not add extra rooms, move windows, or alter the building layout. No text, no watermarks.'
  );

  return parts.join(' ');
}

function normalizeTargetDimension(value, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return fallback;
  const clamped = Math.max(512, Math.min(1024, Math.round(num)));
  return Math.round(clamped / 16) * 16;
}

async function generateWithCloudflare({ filePath, mimeType, prompt, imageWidth, imageHeight }) {
  const fileBuffer = fs.readFileSync(filePath);
  const blob = new Blob([fileBuffer], { type: mimeType });
  const targetWidth = normalizeTargetDimension(imageWidth, 1024);
  const targetHeight = normalizeTargetDimension(imageHeight, 768);

  const formData = new FormData();
  formData.append('prompt', prompt);
  formData.append('input_image_0', blob, path.basename(filePath));
  formData.append('width', String(targetWidth));
  formData.append('height', String(targetHeight));

  const endpoint = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(
    env.cloudflareAccountId
  )}/ai/run/${env.cloudflareImageModel}`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.cloudflareApiToken}`,
    },
    body: formData,
  });

  if (!response.ok) {
    let errorDetail = `Cloudflare Workers AI returned status ${response.status}`;
    try {
      const errJson = await response.json();
      const firstErr = errJson?.errors?.[0];
      if (firstErr?.message) {
        errorDetail = firstErr.message;
      }
    } catch {
      const text = await response.text().catch(() => '');
      if (text) errorDetail = text.slice(0, 200);
    }
    const err = new Error(`Cloudflare AI error: ${errorDetail}`);
    err.statusCode =
      response.status === 429
        ? 429
        : response.status === 401 || response.status === 403
        ? 502
        : 503;
    throw err;
  }

  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    const data = await response.json();
    const base64Image = data?.result?.image;
    if (!base64Image) {
      const err = new Error(
        data?.errors?.[0]?.message ||
          'Cloudflare Workers AI responded without an image.'
      );
      err.statusCode = 502;
      throw err;
    }
    const cleanB64 = base64Image.replace(/^data:image\/\w+;base64,/, '');
    const outName = `generated-${Date.now()}-${Math.round(Math.random() * 1e6)}.jpg`;
    const outPath = path.join(env.uploadsDir, outName);
    fs.writeFileSync(outPath, Buffer.from(cleanB64, 'base64'));
    return {
      generatedImageUrl: `/uploads/${outName}`,
      provider: 'cloudflare',
      isDemo: false,
    };
  }

  const arrayBuffer = await response.arrayBuffer();
  const ext = contentType.includes('png')
    ? '.png'
    : contentType.includes('webp')
    ? '.webp'
    : '.jpg';
  const outName = `generated-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
  const outPath = path.join(env.uploadsDir, outName);
  fs.writeFileSync(outPath, Buffer.from(arrayBuffer));

  return {
    generatedImageUrl: `/uploads/${outName}`,
    provider: 'cloudflare',
    isDemo: false,
  };
}

async function generateWithGemini({ filePath, mimeType, prompt }) {
  const fileBuffer = fs.readFileSync(filePath);
  const base64Image = fileBuffer.toString('base64');

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    env.geminiImageModel
  )}:generateContent`;

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'x-goog-api-key': env.geminiApiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: mimeType,
                data: base64Image,
              },
            },
          ],
        },
      ],
      generationConfig: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    }),
  });

  if (!response.ok) {
    let errorDetail = `Gemini API returned status ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson?.error?.message) {
        errorDetail = errJson.error.message;
      }
    } catch {
      // keep fallback message
    }
    const err = new Error(`Gemini AI error: ${errorDetail}`);
    err.statusCode = response.status === 429 ? 429 : response.status === 401 || response.status === 403 ? 502 : 503;
    throw err;
  }

  const data = await response.json();
  const candidates = data?.candidates || [];
  for (const candidate of candidates) {
    const parts = candidate?.content?.parts || [];
    for (const part of parts) {
      const inline = part.inlineData || part.inline_data;
      if (inline?.data) {
        const outMime = inline.mimeType || inline.mime_type || 'image/png';
        const ext = outMime.includes('jpeg')
          ? '.jpg'
          : outMime.includes('webp')
          ? '.webp'
          : '.png';
        const outName = `generated-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`;
        const outPath = path.join(env.uploadsDir, outName);
        fs.writeFileSync(outPath, Buffer.from(inline.data, 'base64'));
        return {
          generatedImageUrl: `/uploads/${outName}`,
          provider: 'gemini',
          isDemo: false,
        };
      }
    }
  }

  const err = new Error(
    'Gemini responded without an edited image. Check that your GEMINI_IMAGE_MODEL supports image output (e.g., gemini-2.5-flash-image).'
  );
  err.statusCode = 502;
  throw err;
}

async function generateWithOpenAI({ filePath, mimeType, prompt }) {
  const fileBuffer = fs.readFileSync(filePath);
  const blob = new Blob([fileBuffer], { type: mimeType });
  const formData = new FormData();
  formData.append('model', env.openaiImageModel);
  formData.append('image', blob, path.basename(filePath));
  formData.append('prompt', prompt);
  formData.append('size', '1024x1024');

  const response = await fetch('https://api.openai.com/v1/images/edits', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.openaiApiKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    let errorDetail = `OpenAI API returned status ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson?.error?.message) {
        errorDetail = errJson.error.message;
      }
    } catch {
      // keep fallback message
    }
    const err = new Error(`AI provider error: ${errorDetail}`);
    err.statusCode = response.status === 401 ? 502 : 503;
    throw err;
  }

  const data = await response.json();
  const first = data?.data?.[0];

  if (first?.b64_json) {
    const outName = `generated-${Date.now()}-${Math.round(Math.random() * 1e6)}.png`;
    const outPath = path.join(env.uploadsDir, outName);
    fs.writeFileSync(outPath, Buffer.from(first.b64_json, 'base64'));
    return {
      generatedImageUrl: `/uploads/${outName}`,
      provider: 'openai',
      isDemo: false,
    };
  }

  if (first?.url) {
    return {
      generatedImageUrl: first.url,
      provider: 'openai',
      isDemo: false,
    };
  }

  const err = new Error('OpenAI API responded without an image result.');
  err.statusCode = 502;
  throw err;
}

async function generateWithStability({ filePath, mimeType, prompt }) {
  const fileBuffer = fs.readFileSync(filePath);
  const blob = new Blob([fileBuffer], { type: mimeType });
  const formData = new FormData();
  formData.append('image', blob, path.basename(filePath));
  formData.append('prompt', prompt);
  formData.append('control_strength', '0.7');
  formData.append('output_format', 'webp');

  const response = await fetch(
    'https://api.stability.ai/v2beta/stable-image/control/structure',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.stabilityApiKey}`,
        Accept: 'image/*',
      },
      body: formData,
    }
  );

  if (!response.ok) {
    const text = await response.text();
    const err = new Error(`Stability AI error (${response.status}): ${text.slice(0, 200)}`);
    err.statusCode = 503;
    throw err;
  }

  const arrayBuffer = await response.arrayBuffer();
  const outName = `generated-${Date.now()}-${Math.round(Math.random() * 1e6)}.webp`;
  const outPath = path.join(env.uploadsDir, outName);
  fs.writeFileSync(outPath, Buffer.from(arrayBuffer));

  return {
    generatedImageUrl: `/uploads/${outName}`,
    provider: 'stability',
    isDemo: false,
  };
}

export async function generateInteriorDesign({
  filePath,
  mimeType,
  roomType,
  designStyle,
  furniture,
  wallColor,
  lighting,
  occupancyMode,
  customPrompt,
  imageWidth,
  imageHeight,
  useDemoMode,
}) {
  const prompt = buildInteriorPrompt({
    roomType,
    designStyle,
    furniture,
    wallColor,
    lighting,
    occupancyMode,
    customPrompt,
  });

  // Explicit Demo Mode — clearly labelled sample visualization, never disguised as live AI.
  if (useDemoMode) {
    const demoImage =
      DEMO_STYLE_IMAGES[designStyle] ||
      DEMO_ROOM_IMAGES[roomType] ||
      DEMO_STYLE_IMAGES['Modern Luxury'];

    return {
      generatedImageUrl: demoImage,
      promptUsed: prompt,
      provider: 'demo',
      isDemo: true,
      demoNotice:
        'Demo Mode preview: displaying a curated sample interior design image for demonstration. Configure CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN (or GEMINI_API_KEY / OPENAI_API_KEY / STABILITY_API_KEY) in .env to generate custom AI edits of your exact room photo.',
    };
  }

  // Live AI mode requires a real configured provider and API key.
  if (!isLiveAiConfigured()) {
    const err = new Error(
      'Live AI image generation is not configured on this server. Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (with AI_PROVIDER=cloudflare) to your .env file, or enable Demo Mode to preview sample designs.'
    );
    err.statusCode = 503;
    err.code = 'AI_PROVIDER_UNAVAILABLE';
    throw err;
  }

  if (env.aiProvider === 'cloudflare') {
    const result = await generateWithCloudflare({
      filePath,
      mimeType,
      prompt,
      imageWidth,
      imageHeight,
    });
    return { ...result, promptUsed: prompt, demoNotice: null };
  }

  if (env.aiProvider === 'gemini') {
    const result = await generateWithGemini({ filePath, mimeType, prompt });
    return { ...result, promptUsed: prompt, demoNotice: null };
  }

  if (env.aiProvider === 'openai') {
    const result = await generateWithOpenAI({ filePath, mimeType, prompt });
    return { ...result, promptUsed: prompt, demoNotice: null };
  }

  if (env.aiProvider === 'stability') {
    const result = await generateWithStability({ filePath, mimeType, prompt });
    return { ...result, promptUsed: prompt, demoNotice: null };
  }

  const err = new Error(`Unsupported AI_PROVIDER "${env.aiProvider}".`);
  err.statusCode = 503;
  err.code = 'AI_PROVIDER_UNAVAILABLE';
  throw err;
}
