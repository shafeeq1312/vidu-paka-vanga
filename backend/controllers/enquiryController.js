import Enquiry from '../models/Enquiry.js';
import Notification from '../models/Notification.js';
import {
  isValidStatus,
  validateEnquiryPayload,
} from '../middleware/validators.js';
import { findMockPropertyById } from '../services/mockData.js';

export async function createEnquiry(req, res, next) {
  try {
    // Only Customers (seekers) can send enquiries to property owners
    if (req.user.role === 'owner' || req.user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Owners and Admins cannot send property enquiries. Only Customer accounts can submit enquiries and visit requests.',
      });
    }

    const propertyId = String(req.params.id || '').trim();
    if (!propertyId) {
      return res.status(400).json({
        success: false,
        message: 'Property ID is required.',
      });
    }

    // Prevent duplicate active enquiries from the same user for the same property
    const duplicate = await Enquiry.findOne({
      propertyId,
      senderId: req.user.id,
      status: { $nin: ['Rejected', 'Cancelled', 'Completed'] },
    });
    if (duplicate) {
      return res.status(409).json({
        success: false,
        message: `You have already sent an enquiry for this property (Status: ${duplicate.status}). Check "My Sent Enquiries" to track replies.`,
        existingEnquiryId: duplicate._id,
        status: duplicate.status,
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
    const recipientId =
      (req.body.recipientId && String(req.body.recipientId).trim()) ||
      mockProperty?.ownerId ||
      'owner-demo-1';
    const propertyName =
      (req.body.propertyName && String(req.body.propertyName).trim()) ||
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

    const enriched = enquiries.map((doc) => {
      const obj = doc.toObject();
      const prop = findMockPropertyById(obj.propertyId);
      const canSeeOwnerContact = [
        'Responded',
        'Accepted',
        'Visit Scheduled',
        'Completed',
      ].includes(obj.status);

      return {
        ...obj,
        propertyLocation: prop?.location || '',
        propertyImage: prop?.image || '',
        ownerInfo: {
          name: prop?.ownerName || 'Property Owner',
          email: canSeeOwnerContact ? prop?.ownerEmail || '' : null,
          phone: canSeeOwnerContact ? prop?.ownerPhone || '' : null,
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
    if (req.user.role !== 'owner' && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only Property Owners and Admins can view received enquiries.',
      });
    }

    let query = { recipientId: req.user.id };
    if (req.user.role === 'admin') {
      // Admin monitors all customer enquiries across the platform
      query = {};
    } else if (req.user.role === 'owner') {
      // Owners see enquiries for their own properties AND demo showcase properties
      query = {
        recipientId: { $in: [String(req.user.id), 'owner-demo-1', 'owner-demo-2'] },
      };
    }

    const enquiries = await Enquiry.find(query).sort({
      createdAt: -1,
    });

    const enriched = enquiries.map((doc) => {
      const obj = doc.toObject();
      const prop = findMockPropertyById(obj.propertyId);
      return {
        ...obj,
        propertyLocation: prop?.location || '',
        propertyImage: prop?.image || '',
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

function canActAsRecipient(user, enquiry) {
  if (!user || !enquiry) return false;
  if (user.role === 'admin') return true;
  if (String(enquiry.recipientId) === String(user.id)) return true;
  if (
    user.role === 'owner' &&
    ['owner-demo-1', 'owner-demo-2'].includes(String(enquiry.recipientId))
  ) {
    return true;
  }
  return false;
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
      String(enquiry.senderId) !== String(req.user.id) &&
      !canActAsRecipient(req.user, enquiry)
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

    const isRecipient = canActAsRecipient(req.user, enquiry);
    const isSender = String(enquiry.senderId) === String(req.user.id);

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
