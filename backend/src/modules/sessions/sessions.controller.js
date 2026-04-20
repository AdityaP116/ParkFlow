const { z } = require('zod');
const prisma = require('../../config/db');
const { decrypt } = require('../../utils/encryption');
const R = require('../../utils/response');

// ─── Mask vehicle number helper ──────────────────────────────────────────────
function maskVehicleNumber(plain) {
  if (plain.length <= 6) return '*'.repeat(plain.length);
  return plain.slice(0, 4) + '**' + plain.slice(-4);
}

// ─── Format a session for API response ───────────────────────────────────────
function formatSession(session) {
  const decrypted = decrypt(session.vehicle.vehicleNumber);
  return {
    id: session.id,
    vehicleId: session.vehicleId,
    vehicleNumberMasked: maskVehicleNumber(decrypted),
    ownerName: session.vehicle.ownerName ?? null,
    entryTime: session.entryTime,
    exitTime: session.exitTime ?? null,
    status: session.status,
    durationSeconds:
      session.exitTime
        ? Math.round((new Date(session.exitTime) - new Date(session.entryTime)) / 1000)
        : null,
  };
}

const VEHICLE_SELECT = {
  id: true,
  vehicleNumber: true,
  ownerName: true,
};

// ─── POST /sessions — Start a parking session ─────────────────────────────────
async function startSession(req, res, next) {
  try {
    const { vehicleId } = req.body;

    // 1. Verify vehicle belongs to this user
    const vehicle = await prisma.vehicle.findFirst({
      where: { id: vehicleId, userId: req.user.id },
    });
    if (!vehicle) return R.notFound(res, 'Vehicle not found');

    // 2. Enforce single-active-session rule
    const activeSession = await prisma.parkingSession.findFirst({
      where: { vehicleId, status: 'ACTIVE' },
    });
    if (activeSession) {
      return R.conflict(res, 'This vehicle already has an active parking session');
    }

    // 3. Create session — entryTime set by DB default (server time, UTC)
    const session = await prisma.parkingSession.create({
      data: {
        userId: req.user.id,
        vehicleId,
        // entryTime defaults to now() in schema — NOT from client
      },
      include: { vehicle: { select: VEHICLE_SELECT } },
    });

    return R.created(res, formatSession(session));
  } catch (err) {
    next(err);
  }
}

// ─── PATCH /sessions/:id/exit — End a parking session ────────────────────────
async function endSession(req, res, next) {
  try {
    const { id } = req.params;

    // 1. Fetch session — must belong to this user
    const session = await prisma.parkingSession.findFirst({
      where: { id, userId: req.user.id },
      include: { vehicle: { select: VEHICLE_SELECT } },
    });
    if (!session) return R.notFound(res, 'Session not found');

    // 2. Guard: session must be ACTIVE
    if (session.status === 'COMPLETED') {
      return R.forbidden(res, 'Session is already completed and cannot be modified');
    }

    // 3. Set exitTime server-side; validate it is strictly after entryTime
    const exitTime = new Date(); // UTC
    if (exitTime <= session.entryTime) {
      // This should not happen in practice but is a safeguard
      return R.error(res, 'Exit time must be after entry time', 400);
    }

    const updated = await prisma.parkingSession.update({
      where: { id },
      data: { exitTime, status: 'COMPLETED' },
      include: { vehicle: { select: VEHICLE_SELECT } },
    });

    return R.success(res, formatSession(updated));
  } catch (err) {
    next(err);
  }
}

// ─── GET /my-sessions/active — Current active sessions ────────────────────────
async function getActiveSessions(req, res, next) {
  try {
    const sessions = await prisma.parkingSession.findMany({
      where: { userId: req.user.id, status: 'ACTIVE' },
      include: { vehicle: { select: VEHICLE_SELECT } },
      orderBy: { entryTime: 'desc' },
    });

    return R.success(res, sessions.map(formatSession));
  } catch (err) {
    next(err);
  }
}

// ─── GET /my-sessions — Paginated session history ────────────────────────────
const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.enum(['ACTIVE', 'COMPLETED']).optional(),
});

async function getMySessions(req, res, next) {
  try {
    const parsed = paginationSchema.safeParse(req.query);
    if (!parsed.success) {
      return R.validationError(res, parsed.error.flatten().fieldErrors);
    }

    const { page, limit, status } = parsed.data;
    const skip = (page - 1) * limit;

    const where = {
      userId: req.user.id,
      ...(status ? { status } : {}),
    };

    const [sessions, total] = await Promise.all([
      prisma.parkingSession.findMany({
        where,
        include: { vehicle: { select: VEHICLE_SELECT } },
        orderBy: { entryTime: 'desc' },
        skip,
        take: limit,
      }),
      prisma.parkingSession.count({ where }),
    ]);

    return R.success(res, sessions.map(formatSession), 200, {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { startSession, endSession, getActiveSessions, getMySessions };
