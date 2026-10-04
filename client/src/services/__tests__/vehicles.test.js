// Node-based verification script for Phase 4 Vehicle Intelligence Database
import vehiclesService, { normalizePlateString } from '../vehicles.js';

// Setup Mock LocalStorage for node environment
if (typeof localStorage === 'undefined' || localStorage === null) {
  let store = {};
  global.localStorage = {
    getItem: (key) => store[key] || null,
    setItem: (key, value) => { store[key] = String(value); },
    removeItem: (key) => { delete store[key]; },
    clear: () => { store = {}; },
  };
}

async function runTests() {
  console.log('--- STARTING PHASE 4 TEST SUITE ---');

  // Reset store to default
  vehiclesService.resetToDefault();

  // TEST 1: Plate normalization
  console.log('\n[TEST 1] Plate Normalization:');
  const n1 = normalizePlateString('TS 09 AB 4821');
  const n2 = normalizePlateString('ts-09-ab-4821');
  const n3 = normalizePlateString('  DL 01 CZ 9999!  ');
  console.log(`- 'TS 09 AB 4821' -> '${n1}' (Expected: 'TS09AB4821')`);
  console.log(`- 'ts-09-ab-4821' -> '${n2}' (Expected: 'TS09AB4821')`);
  console.log(`- '  DL 01 CZ 9999!  ' -> '${n3}' (Expected: 'DL01CZ9999')`);
  if (n1 !== 'TS09AB4821' || n2 !== 'TS09AB4821' || n3 !== 'DL01CZ9999') {
    throw new Error('Normalization failed!');
  }
  console.log('✅ Plate Normalization Passed');

  // TEST 2: Multi-tenant vehicle listing
  console.log('\n[TEST 2] Multi-Tenant Vehicle Listing:');
  const nexusVehicles = await vehiclesService.getVehicles({ orgId: 'org_nexus_01' });
  const apolloVehicles = await vehiclesService.getVehicles({ orgId: 'org_apollo_02' });
  console.log(`- Nexus Tech City count: ${nexusVehicles.length}`);
  console.log(`- Apollo Health City count: ${apolloVehicles.length}`);
  if (nexusVehicles.length === 0 || apolloVehicles.length === 0) {
    throw new Error('Multi-tenant listing failed!');
  }
  console.log('✅ Multi-Tenant Scoping Passed');

  // TEST 3: Organization-aware lookup
  console.log('\n[TEST 3] Organization-Aware Lookup:');
  const nexusLookup = await vehiclesService.lookupByPlate('TS 09 AB 4821', 'org_nexus_01');
  const apolloLookup = await vehiclesService.lookupByPlate('TS 09 AB 4821', 'org_apollo_02');
  console.log(`- Nexus owner for TS09AB4821: ${nexusLookup?.ownerName} (${nexusLookup?.make} ${nexusLookup?.model})`);
  console.log(`- Apollo owner for TS09AB4821: ${apolloLookup?.ownerName} (${apolloLookup?.make} ${apolloLookup?.model})`);
  if (nexusLookup?.ownerName === apolloLookup?.ownerName) {
    throw new Error('Organization isolation failed for identical plates across tenants!');
  }
  console.log('✅ Multi-Tenant Isolation for Identical Plates Passed');

  // TEST 4: Search & Filtering
  console.log('\n[TEST 4] Search & Filters:');
  const searchPlate = await vehiclesService.getVehicles({ orgId: 'org_nexus_01', search: 'TS09' });
  const searchOwner = await vehiclesService.getVehicles({ orgId: 'org_nexus_01', search: 'Vikram' });
  const searchMake = await vehiclesService.getVehicles({ orgId: 'org_nexus_01', search: 'Toyota' });
  const filterVIP = await vehiclesService.getVehicles({ orgId: 'org_nexus_01', category: 'VIP' });
  const filterRestricted = await vehiclesService.getVehicles({ orgId: 'org_nexus_01', accessStatus: 'RESTRICTED' });
  console.log(`- Search 'TS09': ${searchPlate.length} matches`);
  console.log(`- Search 'Vikram': ${searchOwner.length} matches`);
  console.log(`- Search 'Toyota': ${searchMake.length} matches`);
  console.log(`- Filter VIP: ${filterVIP.length} matches`);
  console.log(`- Filter Restricted: ${filterRestricted.length} matches`);
  if (searchPlate.length === 0 || searchOwner.length === 0 || searchMake.length === 0) {
    throw new Error('Search failed!');
  }
  console.log('✅ Search & Filtering Passed');

  // TEST 5: Create Vehicle & Duplicate Validation
  console.log('\n[TEST 5] Create Vehicle & Duplicate Rejection:');
  const newVeh = await vehiclesService.createVehicle({
    plateNumber: 'KA 01 ZZ 7777',
    vehicleType: 'EV',
    make: 'BMW',
    model: 'i4 eDrive40',
    color: 'Sanremo Green',
    manufacturingYear: 2024,
    ownerName: 'Test Executive',
    ownerPhone: '+91 99999 88888',
    department: 'R&D Innovation',
    category: 'VIP',
    registrationStatus: 'REGISTERED',
    accessStatus: 'ACTIVE',
    notes: 'Test creation',
  }, 'org_nexus_01');
  console.log(`- Created new vehicle ID: ${newVeh.id}, Plate: ${newVeh.plateNumber}, Normalized: ${newVeh.normalizedPlate}`);

  // Try creating duplicate in org_nexus_01
  let duplicateRejected = false;
  try {
    await vehiclesService.createVehicle({
      plateNumber: 'KA 01 ZZ 7777',
      ownerName: 'Duplicate Attempt',
    }, 'org_nexus_01');
  } catch (err) {
    duplicateRejected = true;
    console.log(`- Duplicate caught successfully: "${err.message}"`);
  }
  if (!duplicateRejected) {
    throw new Error('Duplicate plate in same organization was NOT rejected!');
  }

  // Create same plate in a DIFFERENT organization (should succeed)
  const apolloSamePlate = await vehiclesService.createVehicle({
    plateNumber: 'KA 01 ZZ 7777',
    ownerName: 'Apollo Staff with Same Plate',
  }, 'org_apollo_02');
  console.log(`- Successfully created same plate in different org: ${apolloSamePlate.id} (${apolloSamePlate.organizationId})`);
  console.log('✅ Create & Duplicate Validation Passed');

  // TEST 6: Update Vehicle
  console.log('\n[TEST 6] Update Vehicle:');
  const updated = await vehiclesService.updateVehicle(newVeh.id, {
    color: 'Mineral White Metallic',
    accessStatus: 'SUSPENDED',
  }, 'org_nexus_01');
  console.log(`- Updated color: ${updated.color}, accessStatus: ${updated.accessStatus}`);
  if (updated.color !== 'Mineral White Metallic' || updated.accessStatus !== 'SUSPENDED') {
    throw new Error('Update failed!');
  }
  console.log('✅ Update Vehicle Passed');

  // TEST 7: Vehicle Intelligence & Recognition Linkage
  console.log('\n[TEST 7] Vehicle Intelligence Linkage:');
  // Seed a recognition event for TS09AB4821
  localStorage.setItem('plateguard_recognition_history', JSON.stringify([
    {
      recognitionId: 'REC-TEST-001',
      plateNumber: 'TS 09 AB 4821',
      normalizedPlate: 'TS09AB4821',
      confidence: 99.1,
      source: 'LIVE_CAMERA',
      timestamp: '19:00:00 Today',
    }
  ]));

  const intelligence = await vehiclesService.getVehicleIntelligence('veh_nx_01', 'org_nexus_01');
  console.log(`- Intelligence for veh_nx_01: Total Recognitions = ${intelligence.totalRecognitions}, Last Seen = ${intelligence.lastDetected}, Source = ${intelligence.lastSource}`);
  if (intelligence.totalRecognitions !== 1 || intelligence.lastSource !== 'LIVE_CAMERA') {
    throw new Error('Intelligence linkage failed!');
  }
  console.log('✅ Recognition Linkage Passed');

  console.log('\n========================================');
  console.log('🎉 ALL PHASE 4 SERVICE TESTS PASSED!');
  console.log('========================================\n');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
