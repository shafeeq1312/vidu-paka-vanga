import fs from 'fs';
import path from 'path';
import InteriorDesign from '../models/InteriorDesign.js';
import { generateInteriorDesign } from '../services/aiImageService.js';
import { env, isLiveAiConfigured } from '../config/env.js';

function safeUnlinkUpload(imageUrl) {
  if (!imageUrl || !imageUrl.startsWith('/uploads/')) return;
  const filename = path.basename(imageUrl);
  const fullPath = path.join(env.uploadsDir, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

export async function createInteriorPreview(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload a room photo (JPG, JPEG, PNG, or WEBP).',
      });
    }

    const roomType = (req.body.roomType || '').trim();
    const designStyle = (req.body.designStyle || '').trim();
    const wallColor = (req.body.wallColor || 'Cream').trim();
    const lighting = (req.body.lighting || 'Warm').trim();
    const occupancyMode = req.body.occupancyMode === 'rent' ? 'rent' : 'buy';
    const customPrompt = (req.body.customPrompt || '').trim();
    const propertyId = req.body.propertyId ? String(req.body.propertyId).trim() : null;

    if (!roomType) {
      safeUnlinkUpload(`/uploads/${req.file.filename}`);
      return res.status(400).json({
        success: false,
        message: 'Please select a room type.',
      });
    }

    if (!designStyle) {
      safeUnlinkUpload(`/uploads/${req.file.filename}`);
      return res.status(400).json({
        success: false,
        message: 'Please select an interior design style.',
      });
    }

    let furniture = [];
    if (req.body.furniture) {
      try {
        const parsed =
          typeof req.body.furniture === 'string'
            ? JSON.parse(req.body.furniture)
            : req.body.furniture;
        if (Array.isArray(parsed)) {
          furniture = parsed.map((item) => String(item).trim()).filter(Boolean);
        }
      } catch {
        furniture = String(req.body.furniture)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);
      }
    }

    // Explicit Demo Mode check: only runs demo mode if the user requested it
    // OR if the server's configured AI_PROVIDER is explicitly set to "demo" and user confirmed.
    const requestedDemo =
      req.body.useDemoMode === 'true' || req.body.useDemoMode === true;

    if (!requestedDemo && !isLiveAiConfigured()) {
      safeUnlinkUpload(`/uploads/${req.file.filename}`);
      return res.status(503).json({
        success: false,
        code: 'AI_PROVIDER_UNAVAILABLE',
        message:
          'No live AI image API key is configured on the server. Add CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN (or GEMINI_API_KEY / OPENAI_API_KEY / STABILITY_API_KEY) to .env, or enable Demo Mode to preview a clearly labelled sample design.',
      });
    }

    const originalImageUrl = `/uploads/${req.file.filename}`;

    const aiResult = await generateInteriorDesign({
      filePath: req.file.path,
      mimeType: req.file.mimetype,
      roomType,
      designStyle,
      furniture,
      wallColor,
      lighting,
      occupancyMode,
      customPrompt,
      imageWidth: req.body.imageWidth,
      imageHeight: req.body.imageHeight,
      useDemoMode: requestedDemo,
    });

    const previewPayload = {
      userId: req.user.id,
      propertyId,
      originalImageUrl,
      generatedImageUrl: aiResult.generatedImageUrl,
      roomType,
      designStyle,
      furniture,
      wallColor,
      lighting,
      occupancyMode,
      customPrompt,
      isDemo: aiResult.isDemo,
      provider: aiResult.provider,
      saved: false,
    };

    return res.status(200).json({
      success: true,
      message: aiResult.isDemo
        ? 'Demo preview generated successfully.'
        : 'AI interior design generated successfully.',
      demoNotice: aiResult.demoNotice,
      disclaimer:
        'AI-generated interior concept. This is a visualization and not the actual property interior.',
      data: previewPayload,
    });
  } catch (error) {
    if (req.file) {
      safeUnlinkUpload(`/uploads/${req.file.filename}`);
    }
    next(error);
  }
}

export async function saveDesign(req, res, next) {
  try {
    const {
      propertyId = null,
      originalImageUrl,
      generatedImageUrl,
      roomType,
      designStyle,
      furniture = [],
      wallColor = 'Cream',
      lighting = 'Warm',
      occupancyMode = 'buy',
      customPrompt = '',
      isDemo = false,
      provider = 'cloudflare',
    } = req.body || {};

    if (!originalImageUrl || !generatedImageUrl || !roomType || !designStyle) {
      return res.status(400).json({
        success: false,
        message: 'originalImageUrl, generatedImageUrl, roomType, and designStyle are required to save.',
      });
    }

    const design = await InteriorDesign.create({
      userId: req.user.id,
      propertyId: propertyId || null,
      originalImageUrl,
      generatedImageUrl,
      roomType,
      designStyle,
      furniture: Array.isArray(furniture) ? furniture : [],
      wallColor,
      lighting,
      occupancyMode: occupancyMode === 'rent' ? 'rent' : 'buy',
      customPrompt,
      isDemo: Boolean(isDemo),
      provider,
    });

    return res.status(201).json({
      success: true,
      message: 'Design saved to My Designs.',
      data: design,
    });
  } catch (error) {
    next(error);
  }
}

export async function getDesigns(req, res, next) {
  try {
    const designs = await InteriorDesign.find({ userId: req.user.id }).sort({
      createdAt: -1,
    });

    return res.status(200).json({
      success: true,
      count: designs.length,
      data: designs,
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteDesign(req, res, next) {
  try {
    const { id } = req.params;
    const design = await InteriorDesign.findById(id);

    if (!design) {
      return res.status(404).json({
        success: false,
        message: 'Design not found.',
      });
    }

    if (design.userId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not allowed to delete this design.',
      });
    }

    safeUnlinkUpload(design.originalImageUrl);
    safeUnlinkUpload(design.generatedImageUrl);

    await design.deleteOne();

    return res.status(200).json({
      success: true,
      message: 'Design deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
}
