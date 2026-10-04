// Automated test suite for Phase 5 Intelligent Access Control
import accessService from '../access.js';
import vehiclesService from '../vehicles.js';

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
  console.log('--- STARTING PHASE 5 ACCESS CONTROL TEST SUITE ---');

  // Reset stores to defaults
  vehiclesService.resetToDefault();
  accessService.resetToDefault();

  // TEST 1: Registered Active Employee Vehicle -> ALLOW
  console.log('\n[TEST 1] Registered Active Employee Vehicle:');
  const staffVeh = await vehiclesService.lookupByPlate('TS 09 AB 4821', 'org_nexus_01');
  const staffDecision = await accessService.evaluateAccess({
    plate: 'TS 09 AB 4821',
    vehicle: staffVeh,
    organizationId: 'org_nexus_01',
    locationId: 'MAIN_GATE',
  });
  console.log(`- Decision: ${staffDecision.decision}`);
  console.log(`- Reason: "${staffDecision.reason}"`);
  console.log(`- Policy: ${staffDecision.policyName}`);
  if (staffDecision.decision !== 'ALLOW' || !staffDecision.reason) {
    throw new Error('Active staff vehicle evaluation failed!');
  }
  console.log('✅ Active Staff ALLOW Evaluation Passed');

  // TEST 2: Suspended Vehicle -> DENY
  console.log('\n[TEST 2] Suspended Vehicle:');
  const suspendedVeh = {
    id: 'veh_test_suspend',
    plateNumber: 'MH 04 ER 8820',
    normalizedPlate: 'MH04ER8820',
    organizationId: 'org_nexus_01',
    registrationStatus: 'REGISTERED',
    accessStatus: 'SUSPENDED',
    category: 'SERVICE',
    vehicleType: 'CAR',
  };
  const suspendDecision = await accessService.evaluateAccess({
    plate: 'MH 04 ER 8820',
    vehicle: suspendedVeh,
    organizationId: 'org_nexus_01',
    locationId: 'MAIN_GATE',
  });
  console.log(`- Decision: ${suspendDecision.decision}`);
  console.log(`- Reason: "${suspendDecision.reason}"`);
  if (suspendDecision.decision !== 'DENY' || !suspendDecision.reason.toLowerCase().includes('suspended')) {
    throw new Error('Suspended vehicle evaluation failed!');
  }
  console.log('✅ Suspended Vehicle DENY Passed');

  // TEST 3: Inactive Vehicle -> DENY
  console.log('\n[TEST 3] Inactive Vehicle:');
  const inactiveVeh = {
    id: 'veh_test_inactive',
    plateNumber: 'KA 01 IN 0000',
    normalizedPlate: 'KA01IN0000',
    organizationId: 'org_nexus_01',
    registrationStatus: 'INACTIVE',
    accessStatus: 'ACTIVE',
    category: 'EMPLOYEE',
    vehicleType: 'CAR',
  };
  const inactiveDecision = await accessService.evaluateAccess({
    plate: 'KA 01 IN 0000',
    vehicle: inactiveVeh,
    organizationId: 'org_nexus_01',
    locationId: 'MAIN_GATE',
  });
  console.log(`- Decision: ${inactiveDecision.decision}`);
  console.log(`- Reason: "${inactiveDecision.reason}"`);
  if (inactiveDecision.decision !== 'DENY' || !inactiveDecision.reason.toLowerCase().includes('inactive')) {
    throw new Error('Inactive vehicle evaluation failed!');
  }
  console.log('✅ Inactive Vehicle DENY Passed');

  // TEST 4: Restricted / Watchlist Vehicle -> REVIEW
  console.log('\n[TEST 4] Restricted / Watchlist Vehicle:');
  const restrictedVeh = await vehiclesService.lookupByPlate('DL 01 CZ 9999', 'org_nexus_01');
  const restrictedDecision = await accessService.evaluateAccess({
    plate: 'DL 01 CZ 9999',
    vehicle: restrictedVeh,
    organizationId: 'org_nexus_01',
    locationId: 'MAIN_GATE',
  });
  console.log(`- Decision: ${restrictedDecision.decision}`);
  console.log(`- Reason: "${restrictedDecision.reason}"`);
  if (restrictedDecision.decision !== 'REVIEW') {
    throw new Error('Restricted vehicle did NOT evaluate to REVIEW!');
  }
  console.log('✅ Restricted Watchlist REVIEW Passed');

  // TEST 5: Unknown / Unregistered Vehicle -> REVIEW (NOT automatically blocked)
  console.log('\n[TEST 5] Unknown / Unregistered Vehicle:');
  const unknownDecision = await accessService.evaluateAccess({
    plate: 'TS 09 XY 9999',
    vehicle: null,
    organizationId: 'org_nexus_01',
    locationId: 'MAIN_GATE',
  });
  console.log(`- Decision: ${unknownDecision.decision}`);
  console.log(`- Reason: "${unknownDecision.reason}"`);
  if (unknownDecision.decision !== 'REVIEW' || !unknownDecision.reason.includes('not found in the organization registry')) {
    throw new Error('Unknown vehicle evaluation failed!');
  }
  console.log('✅ Unknown Vehicle REVIEW Passed');

  // TEST 6: Emergency Vehicle -> ALLOW with Emergency Reason
  console.log('\n[TEST 6] Emergency Vehicle Priority:');
  const emergencyVeh = await vehiclesService.lookupByPlate('TS 08 EM 9111', 'org_nexus_01');
  const emergDecision = await accessService.evaluateAccess({
    plate: 'TS 08 EM 9111',
    vehicle: emergencyVeh,
    organizationId: 'org_nexus_01',
    locationId: 'MAIN_GATE',
  });
  console.log(`- Decision: ${emergDecision.decision}`);
  console.log(`- Reason: "${emergDecision.reason}"`);
  if (emergDecision.decision !== 'ALLOW' || !emergDecision.reason.toLowerCase().includes('emergency')) {
    throw new Error('Emergency vehicle priority failed!');
  }
  console.log('✅ Emergency Priority ALLOW Passed');

  // TEST 7: Cross-Tenant Organization Mismatch -> DENY
  console.log('\n[TEST 7] Cross-Tenant Organization Mismatch:');
  const apolloVeh = await vehiclesService.lookupByPlate('KA 03 AB 1234', 'org_apollo_02');
  const crossTenantDecision = await accessService.evaluateAccess({
    plate: 'KA 03 AB 1234',
    vehicle: apolloVeh,
    organizationId: 'org_nexus_01', // evaluating Apollo vehicle at Nexus facility
    locationId: 'MAIN_GATE',
  });
  console.log(`- Decision: ${crossTenantDecision.decision}`);
  console.log(`- Reason: "${crossTenantDecision.reason}"`);
  if (crossTenantDecision.decision !== 'DENY' || !crossTenantDecision.reason.includes('Cross-tenant')) {
    throw new Error('Cross-tenant denial failed!');
  }
  console.log('✅ Cross-Tenant Denial Passed');

  // TEST 8: Policy CRUD & Toggle
  console.log('\n[TEST 8] Policy CRUD & Toggle:');
  const newPol = await accessService.createPolicy({
    policyName: 'Contractor Special Lane Policy',
    description: 'Custom vendor access',
    allowedCategories: ['SERVICE'],
    allowedLocations: ['SERVICE_GATE'],
  }, 'org_nexus_01');
  console.log(`- Created policy: ${newPol.policyId} (${newPol.policyName})`);

  const toggled = await accessService.togglePolicy(newPol.policyId);
  console.log(`- Toggled enabled: ${toggled.enabled}`);
  if (toggled.enabled !== false) {
    throw new Error('Policy toggle failed!');
  }
  console.log('✅ Policy CRUD Passed');

  // TEST 9: Access Decision History
  console.log('\n[TEST 9] Access Decision History Audit:');
  const events = await accessService.getAccessEvents({ orgId: 'org_nexus_01' });
  console.log(`- Recorded events count: ${events.length}`);
  if (events.length === 0) {
    throw new Error('Access decision history logging failed!');
  }
  console.log('✅ Decision Event History Logging Passed');

  console.log('\n========================================');
  console.log('🎉 ALL PHASE 5 ACCESS CONTROL TESTS PASSED!');
  console.log('========================================\n');
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
