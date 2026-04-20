const { z } = require('zod');

const INDIAN_VEHICLE_REGEX = /^[A-Z]{2}[0-9]{2}[A-Z]{1,3}[0-9]{4}$/;
const INDIAN_PHONE_REGEX = /^[6-9][0-9]{9}$/;

const registerSchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(INDIAN_PHONE_REGEX, 'Invalid Indian mobile number (10 digits, starting with 6-9)'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one digit'),
});

const verifyOtpSchema = z.object({
  phone: z.string().trim().regex(INDIAN_PHONE_REGEX),
  otp: z.string().length(6, 'OTP must be 6 digits').regex(/^[0-9]+$/),
});

const loginSchema = z.object({
  phone: z.string().trim().regex(INDIAN_PHONE_REGEX, 'Invalid phone number'),
  password: z.string().min(1, 'Password required'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token required'),
});

const addVehicleSchema = z.object({
  vehicleNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(INDIAN_VEHICLE_REGEX, 'Invalid Indian vehicle number (e.g., MH12AB1234)'),
  ownerName: z.string().trim().max(100).optional(),
});

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

module.exports = {
  registerSchema,
  verifyOtpSchema,
  loginSchema,
  refreshSchema,
  addVehicleSchema,
  paginationSchema,
};
