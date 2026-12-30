import { createRequire } from 'node:module';
import mongoose from 'mongoose';
import Enquiry from '../models/Enquiry.js';
import Notification from '../models/Notification.js';
import {
  isValidStatus,
  validateEnquiryPayload,
} from '../middleware/validators.js';
import { findMockPropertyById } from '../services/mockData.js';

const require = createRequire(import.meta.url);
const RealProperty = require('../../Models/Property.js');
const CoreNotification = require('../../Models/Notification.js');

export async function createEnquiry(req, res, next) {
  try {
    const propertyId = String(req.params.id || '').trim();
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required.',
      });
    }

    const errors = validateEnquiryPayload(req.body);
    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: errors[0],
        errors,
      });
    }

    const mockProperty = findMockPropertyById(propertyId);
    const realProperty = mongoose.isValidObjectId(propertyId)
      ? await RealProperty.findById(propertyId).select('title ownerId').lean()
      : null;

    // Derive owner strictly from the real Property doc when it exists (prevents recipient spoofing)
    const recipientId = realProperty?.ownerId
      ? String(realProperty.ownerId)
      : (req.body.recipientId && String(req.body.recipientId).trim()) ||
        mockProperty?.ownerId ||
        'owner-demo-1';
    const propertyName = realProperty?.title
      ? realProperty.title
      : (req.body.propertyName && String(req.body.propertyName).trim()) ||
        mockProperty?.name ||
        `Property ${propertyId}`;

    const visitDate = req.body.visitDate ? String(req.body.visitDate).trim() : '';
    const visitTime = req.body.visitTime ? String(req.body.visitTime).trim() : '';

    const enquiry = await Enquiry.create({
      propertyId,
      propertyName,
      senderId: req.user.id,
      recipientId,
      name: req.body.name.trim(),
      email: req.body.email.trim().toLowerCase(),
      phone: req.body.phone.trim(),
      enquiryType: req.body.enquiryType.trim(),
      message: req.body.message.trim(),
      visitDate,
      visitTime,
      status: 'Pending',
    });

    const isVisitRequest =
      enquiry.enquiryType === 'I want to visit the property.' ||
      Boolean(visitDate && visitTime);

    await Notification.create({
      userId: recipientId,
      title: isVisitRequest
        ? 'New visit request received'
        : 'New property enquiry received',
      message: `${enquiry.name} sent an enquiry for ${propertyName}${
        visitDate ? ` (Visit: ${visitDate}${visitTime ? ` at ${visitTime}` : ''})` : ''
      }.`,
      type: 'enquiry_received',
      enquiryId: enquiry._id,
    });

    // Also notify the real Member 1 owner account so the global header badge updates
    if (realProperty?.ownerId && mongoose.isValidObjectId(realProperty.ownerId)) {
      await CoreNotification.create({
        userId: realProperty.ownerId,
        title: isVisitRequest ? 'New visit request' : 'New property enquiry',
        message: `${enquiry.name} enquired about "${propertyName}".`,
        type: 'info',
        relatedPropertyId: realProperty._id,
      }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      message: isVisitRequest
        ? 'Your visit request has been sent to the property owner.'
        : 'Your enquiry has been sent to the property owner.',
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
}

export async function getSentEnquiries(req, res, next) {
  try {
    const enquiries = await Enquiry.find({ senderId: req.user.id }).sort({
      createdAt: -1,
    });

    const realIds = [...new Set(enquiries.map((e) => e.propertyId).filter((id) => mongoose.isValidObjectId(id)))];
    const realProps = realIds.length
      ? await RealProperty.find({ _id: { $in: realIds } })
          .select('title area city images ownerId')
          .populate('ownerId', 'name email phone')
          .lean()
      : [];
    const realPropMap = new Map(realProps.map((p) => [String(p._id), p]));

    const enriched = enquiries.map((doc) => {
      const obj = doc.toObject();
      const mockProp = findMockPropertyById(obj.propertyId);
      const realProp = realPropMap.get(String(obj.propertyId));
      const canSeeOwnerContact = [
        'Responded',
        'Accepted',
        'Visit Scheduled',
        'Completed',
      ].includes(obj.status);

      const ownerSource = realProp?.ownerId;
      return {
        ...obj,
        propertyLocation: realProp ? `${realProp.area}, ${realProp.city}` : mockProp?.location || '',
        propertyImage: realProp?.images?.[0] || mockProp?.image || '',
        ownerInfo: {
          name: ownerSource?.name || mockProp?.ownerName || 'Property Owner',
          email: canSeeOwnerContact ? ownerSource?.email || mockProp?.ownerEmail || '' : null,
          phone: canSeeOwnerContact ? ownerSource?.phone || mockProp?.ownerPhone || '' : null,
          contactShared: canSeeOwnerContact,
        },
      };
    });

    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
}

export async function getReceivedEnquiries(req, res, next) {
  try {
    const enquiries = await Enquiry.find({ recipientId: req.user.id }).sort({
      createdAt: -1,
    });

    const realIds = [...new Set(enquiries.map((e) => e.propertyId).filter((id) => mongoose.isValidObjectId(id)))];
    const realProps = realIds.length
      ? await RealProperty.find({ _id: { $in: realIds } }).select('title area city images').lean()
      : [];
    const realPropMap = new Map(realProps.map((p) => [String(p._id), p]));

    const enriched = enquiries.map((doc) => {
      const obj = doc.toObject();
      const mockProp = findMockPropertyById(obj.propertyId);
      const realProp = realPropMap.get(String(obj.propertyId));
      return {
        ...obj,
        propertyLocation: realProp ? `${realProp.area}, ${realProp.city}` : mockProp?.location || '',
        propertyImage: realProp?.images?.[0] || mockProp?.image || '',
      };
    });

    return res.status(200).json({
      success: true,
      count: enriched.length,
      data: enriched,
    });
  } catch (error) {
    next(error);
  }
}

export async function getEnquiryById(req, res, next) {
  try {
    const enquiry = await Enquiry.findById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found.',
      });
    }

    if (
      enquiry.senderId !== req.user.id &&
      enquiry.recipientId !== req.user.id
    ) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this enquiry.',
      });
    }

    return res.status(200).json({
      success: true,
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
}

export async function updateEnquiryStatus(req, res, next) {
  try {
    const { status, ownerResponse } = req.body;

    if (!status || !isValidStatus(status)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid enquiry status.',
      });
    }

    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found.',
      });
    }

    const isRecipient = enquiry.recipientId === req.user.id;
    const isSender = enquiry.senderId === req.user.id;

    if (!isRecipient && !isSender) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this enquiry.',
      });
    }

    if (isSender && !isRecipient && status !== 'Cancelled') {
      return res.status(403).json({
        success: false,
        message: 'Senders can only cancel their own enquiries.',
      });
    }

    enquiry.status = status;
    if (isRecipient && typeof ownerResponse === 'string') {
      enquiry.ownerResponse = ownerResponse.trim();
    }
    await enquiry.save();

    if (isRecipient) {
      let type = 'enquiry_response';
      let title = 'Enquiry status updated';
      let message = `Your enquiry for ${enquiry.propertyName} is now marked as ${status}.`;

      if (status === 'Accepted' || status === 'Visit Scheduled') {
        type = 'visit_accepted';
        title =
          status === 'Visit Scheduled'
            ? 'Visit request scheduled'
            : 'Visit request accepted';
        message = `Good news! Your request for ${enquiry.propertyName} has been ${
          status === 'Visit Scheduled' ? 'scheduled' : 'accepted'
        }${
          enquiry.visitDate
            ? ` for ${enquiry.visitDate}${
                enquiry.visitTime ? ` at ${enquiry.visitTime}` : ''
              }`
            : ''
        }.`;
      } else if (status === 'Rejected') {
        type = 'visit_rejected';
        title = 'Enquiry / visit request rejected';
        message = `Your request for ${enquiry.propertyName} could not be accepted at this time.`;
      }

      if (enquiry.ownerResponse) {
        message += ` Owner note: "${enquiry.ownerResponse}"`;
      }

      await Notification.create({
        userId: enquiry.senderId,
        title,
        message,
        type,
        enquiryId: enquiry._id,
      });

      // Mirror update to Member 1's global notification bell for real JWT users
      if (mongoose.isValidObjectId(enquiry.senderId)) {
        await CoreNotification.create({
          userId: enquiry.senderId,
          title,
          message,
          type: status === 'Rejected' ? 'error' : status === 'Accepted' || status === 'Visit Scheduled' ? 'success' : 'info',
          relatedPropertyId: mongoose.isValidObjectId(enquiry.propertyId) ? enquiry.propertyId : null,
        }).catch(() => {});
      }
    }

    return res.status(200).json({
      success: true,
      message: `Enquiry updated to "${status}".`,
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
}

function buildFeedbackIntelligenceSummary({
  propertyName,
  rating,
  likes,
  dislikes,
  concerns,
  unansweredQuestions,
}) {
  const sentiment =
    rating >= 4
      ? 'Positive visit impression'
      : rating === 3
      ? 'Mixed / neutral visit impression'
      : 'Low satisfaction — follow-up recommended';

  const parts = [`${sentiment} (${rating}/5) for ${propertyName}.`];
  if (likes) parts.push(`Liked: ${likes}`);
  if (dislikes) parts.push(`Disliked: ${dislikes}`);
  if (concerns) parts.push(`Key concerns: ${concerns}`);
  if (unansweredQuestions) {
    parts.push(`Needs owner reply on: ${unansweredQuestions}`);
  }
  return parts.join(' ');
}

export async function submitPostVisitFeedback(req, res, next) {
  try {
    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found.',
      });
    }

    if (enquiry.senderId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Only the seeker who sent this enquiry can submit visit feedback.',
      });
    }

    if (!['Accepted', 'Visit Scheduled', 'Completed'].includes(enquiry.status)) {
      return res.status(400).json({
        success: false,
        message: 'Post-visit feedback is available after a visit is accepted or scheduled.',
      });
    }

    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Please select an overall visit rating from 1 to 5.',
      });
    }

    const likes = typeof req.body.likes === 'string' ? req.body.likes.trim() : '';
    const dislikes =
      typeof req.body.dislikes === 'string' ? req.body.dislikes.trim() : '';
    const concerns =
      typeof req.body.concerns === 'string' ? req.body.concerns.trim() : '';
    const unansweredQuestions =
      typeof req.body.unansweredQuestions === 'string'
        ? req.body.unansweredQuestions.trim()
        : '';

    if (!likes && !dislikes && !concerns && !unansweredQuestions) {
      return res.status(400).json({
        success: false,
        message: 'Please share at least one like, dislike, concern, or question.',
      });
    }

    const summary = buildFeedbackIntelligenceSummary({
      propertyName: enquiry.propertyName,
      rating,
      likes,
      dislikes,
      concerns,
      unansweredQuestions,
    });

    enquiry.postVisitFeedback = {
      rating,
      likes,
      dislikes,
      concerns,
      unansweredQuestions,
      summary,
      submittedAt: new Date(),
    };
    enquiry.status = 'Completed';
    await enquiry.save();

    await Notification.create({
      userId: enquiry.recipientId,
      title: 'Post-visit feedback received',
      message: `${enquiry.name} rated their visit to ${enquiry.propertyName} ${rating}/5.${
        unansweredQuestions ? ' They still have unanswered questions.' : ''
      }`,
      type: 'post_visit_feedback',
      enquiryId: enquiry._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Thank you! Your post-visit feedback has been saved.',
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
}
