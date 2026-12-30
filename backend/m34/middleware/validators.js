import { ENQUIRY_STATUSES, ENQUIRY_TYPES } from '../models/Enquiry.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d][\d\s\-()]{6,20}$/;

export function validateEnquiryPayload(body) {
  const errors = [];
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const enquiryType = typeof body.enquiryType === 'string' ? body.enquiryType.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (name.length < 2) errors.push('Please enter your full name.');
  if (!EMAIL_REGEX.test(email)) errors.push('Please enter a valid email address.');
  if (!PHONE_REGEX.test(phone)) errors.push('Please enter a valid phone number.');
  if (!ENQUIRY_TYPES.includes(enquiryType)) errors.push('Please select a valid enquiry type.');
  if (message.length < 10) errors.push('Please write a message of at least 10 characters.');

  if (enquiryType === 'I want to visit the property.') {
    if (!body.visitDate) errors.push('Please choose a preferred visit date.');
    if (!body.visitTime) errors.push('Please choose a preferred visit time.');
  }

  return errors;
}

export function isValidStatus(status) {
  return ENQUIRY_STATUSES.includes(status);
}
