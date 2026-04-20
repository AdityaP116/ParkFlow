require('dotenv').config();
const { loadEnv } = require('../src/config/env');
loadEnv();

const prisma = require('../src/config/db');
const bcrypt = require('bcrypt');
const { encrypt, hmac } = require('../src/utils/encryption');

async function main() {
  console.log('🌱 Seeding database...');

  // Create a test user
  const phone = '9876543210';
  const password = 'Test@1234';
  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.upsert({
    where: { phoneHmac: hmac(phone) },
    update: {},
    create: {
      phone: encrypt(phone),
      phoneHmac: hmac(phone),
      passwordHash,
      isVerified: true,
    },
  });

  console.log(`✅ Test user created: ${user.id}`);

  // Add a test vehicle
  const vehicleNumber = 'MH12AB1234';
  const vehicle = await prisma.vehicle.upsert({
    where: { vehicleNumberHmac: hmac(vehicleNumber) },
    update: {},
    create: {
      userId: user.id,
      vehicleNumber: encrypt(vehicleNumber),
      vehicleNumberHmac: hmac(vehicleNumber),
      ownerName: 'Test User',
    },
  });

  console.log(`✅ Test vehicle created: ${vehicle.id}`);
  console.log('\n📋 Test credentials:');
  console.log(`   Phone:    ${phone}`);
  console.log(`   Password: ${password}`);
  console.log(`   Vehicle:  ${vehicleNumber}`);
  console.log('\nNote: User is pre-verified for testing. OTP step skipped.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
