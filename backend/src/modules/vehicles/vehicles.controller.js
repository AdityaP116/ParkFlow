const prisma = require('../../config/db');
const { encrypt, hmac, decrypt } = require('../../utils/encryption');
const R = require('../../utils/response');

// ─── Mask vehicle number for display ─────────────────────────────────────────
function maskVehicleNumber(plain) {
  // e.g. MH12AB1234 → MH12**1234
  if (plain.length <= 6) return '*'.repeat(plain.length);
  return plain.slice(0, 4) + '**' + plain.slice(-4);
}

function formatVehicle(v, decryptedNumber) {
  return {
    id: v.id,
    vehicleNumberMasked: maskVehicleNumber(decryptedNumber),
    ownerName: v.ownerName ?? null,
    createdAt: v.createdAt,
  };
}

// ─── List Vehicles ────────────────────────────────────────────────────────────
async function listVehicles(req, res, next) {
  try {
    const vehicles = await prisma.vehicle.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
    });

    const data = vehicles.map((v) => formatVehicle(v, decrypt(v.vehicleNumber)));
    return R.success(res, data);
  } catch (err) {
    next(err);
  }
}

// ─── Add Vehicle ──────────────────────────────────────────────────────────────
async function addVehicle(req, res, next) {
  try {
    const { vehicleNumber, ownerName } = req.body;

    const vehicleNumberHmac = hmac(vehicleNumber);

    // Global uniqueness check via HMAC
    const existing = await prisma.vehicle.findUnique({ where: { vehicleNumberHmac } });
    if (existing) {
      return R.conflict(res, 'This vehicle number is already registered in the system');
    }

    const vehicleNumberEncrypted = encrypt(vehicleNumber);

    const vehicle = await prisma.vehicle.create({
      data: {
        userId: req.user.id,
        vehicleNumber: vehicleNumberEncrypted,
        vehicleNumberHmac,
        ownerName: ownerName ?? null,
      },
    });

    return R.created(res, formatVehicle(vehicle, vehicleNumber));
  } catch (err) {
    next(err);
  }
}

// ─── Delete Vehicle ───────────────────────────────────────────────────────────
async function deleteVehicle(req, res, next) {
  try {
    const { id } = req.params;

    // Ownership check
    const vehicle = await prisma.vehicle.findFirst({
      where: { id, userId: req.user.id },
    });
    if (!vehicle) return R.notFound(res, 'Vehicle not found');

    // Block deletion if there is an active session
    const activeSession = await prisma.parkingSession.findFirst({
      where: { vehicleId: id, status: 'ACTIVE' },
    });
    if (activeSession) {
      return R.error(res, 'Cannot delete vehicle with an active parking session', 409);
    }

    await prisma.vehicle.delete({ where: { id } });
    return R.noContent(res);
  } catch (err) {
    next(err);
  }
}

module.exports = { listVehicles, addVehicle, deleteVehicle };
