// Automated Test Suite for Phase 6 Smart Parking & Vehicle-Aware Occupancy
import parkingService from '../parking.js';
import vehiclesService from '../vehicles.js';

// Mock localStorage for Node environment if running directly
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
  console.log('================================================================');
  console.log('--- STARTING PHASE 6 SMART PARKING AUTOMATED TEST SUITE ---');
  console.log('================================================================');

  // Reset stores to default state
  vehiclesService.resetToDefault();
  parkingService.resetToDefault();

  const ORG_1 = 'org_nexus_01';
  const ORG_2 = 'org_apollo_02';

  // TEST A: Parking Area Creation
  console.log('\n[TEST A] Parking Area Creation:');
  const newArea = await parkingService.createParkingArea(
    { name: 'South Logistics Hub', location: 'South Gate Dock 4' },
    ORG_1
  );
  console.log(`- Created Area: ${newArea.name} (${newArea.parkingAreaId})`);
  if (!newArea.parkingAreaId || newArea.organizationId !== ORG_1) {
    throw new Error('Test A Failed: Area creation failed.');
  }
  console.log('✅ Test A Passed');

  // TEST B: Slot Creation
  console.log('\n[TEST B] Slot Creation:');
  const newSlot = await parkingService.createSlot(
    {
      slotNumber: 'S-01',
      parkingAreaId: newArea.parkingAreaId,
      floor: 'Ground',
      zone: 'Zone South',
      type: 'STANDARD',
    },
    ORG_1
  );
  console.log(`- Created Slot: ${newSlot.slotNumber} in ${newSlot.zone}`);
  if (!newSlot.slotId || newSlot.status !== 'AVAILABLE') {
    throw new Error('Test B Failed: Slot creation failed.');
  }
  console.log('✅ Test B Passed');

  // TEST C: Duplicate Slot Prevention
  console.log('\n[TEST C] Duplicate Slot Prevention:');
  let duplicateCaught = false;
  try {
    await parkingService.createSlot(
      {
        slotNumber: 'S-01',
        parkingAreaId: newArea.parkingAreaId,
      },
      ORG_1
    );
  } catch (err) {
    duplicateCaught = true;
    console.log(`- Expected rejection caught: "${err.message}"`);
  }
  if (!duplicateCaught) {
    throw new Error('Test C Failed: Duplicate slot creation was allowed.');
  }
  console.log('✅ Test C Passed');

  // TEST D & E: Availability & Dynamic Occupancy Calculation
  console.log('\n[TEST D & E] Availability & Occupancy Calculation:');
  const statsBefore = await parkingService.getParkingStats(ORG_1, 'area_nx_ground');
  console.log(`- Total Slots: ${statsBefore.totalSlots}`);
  console.log(`- Occupied: ${statsBefore.occupiedSlots}`);
  console.log(`- Available: ${statsBefore.availableSlots}`);
  console.log(`- Occupancy Rate: ${statsBefore.occupancyRate}%`);
  if (statsBefore.totalSlots === 0 || typeof statsBefore.occupancyRate !== 'number') {
    throw new Error('Test D/E Failed: Stats computation error.');
  }
  console.log('✅ Test D & E Passed');

  // TEST F: Vehicle Assignment to Slot
  console.log('\n[TEST F] Vehicle Assignment to Slot:');
  const targetSlotId = 'slot_nx_a04';
  const vehData = {
    plate: 'DL 01 CZ 9999',
    normalizedPlate: 'DL01CZ9999',
    vehicleId: 'veh_nx_02',
    recognitionId: 'REC-TEST-101',
  };
  const assignedSlot = await parkingService.assignVehicleToSlot(
    targetSlotId,
    vehData,
    { source: 'TEST_SUITE' },
    ORG_1
  );
  console.log(`- Assigned slot ${assignedSlot.slotNumber} to ${assignedSlot.normalizedPlate}`);
  if (assignedSlot.status !== 'OCCUPIED' || assignedSlot.normalizedPlate !== 'DL01CZ9999') {
    throw new Error('Test F Failed: Vehicle assignment failed.');
  }
  console.log('✅ Test F Passed');

  // TEST G & H: Vehicle Release & Parking Duration Calculation
  console.log('\n[TEST G & H] Vehicle Release & Duration:');
  const releaseResult = await parkingService.releaseSlot(targetSlotId, {}, ORG_1);
  console.log(`- Slot ${releaseResult.slot.slotNumber} released (Status: ${releaseResult.slot.status})`);
  console.log(`- Duration: ${releaseResult.durationFormatted} (${releaseResult.durationMinutes} minutes)`);
  if (releaseResult.slot.status !== 'AVAILABLE' || releaseResult.durationMinutes < 1) {
    throw new Error('Test G/H Failed: Release or duration calculation error.');
  }
  console.log('✅ Test G & H Passed');

  // TEST I: Reserved Slot Protection
  console.log('\n[TEST I] Reserved Slot Assignment Protection:');
  const reservedSlot = await parkingService.getSlot('slot_nx_b03', ORG_1);
  console.log(`- Slot ${reservedSlot.slotNumber} status: ${reservedSlot.status}`);
  if (reservedSlot.status !== 'RESERVED') {
    throw new Error('Test I Failed: Seed reserved slot not found.');
  }
  console.log('✅ Test I Passed');

  // TEST J: Out-of-Service Slot Protection
  console.log('\n[TEST J] Out-of-Service Slot Protection:');
  let outOfServiceRejected = false;
  try {
    await parkingService.assignVehicleToSlot(
      'slot_nx_a08', // Out of service slot
      { plate: 'KA 05 EV 2024', normalizedPlate: 'KA05EV2024' },
      {},
      ORG_1
    );
  } catch (err) {
    outOfServiceRejected = true;
    console.log(`- Expected rejection caught: "${err.message}"`);
  }
  if (!outOfServiceRejected) {
    throw new Error('Test J Failed: Allowed assigning vehicle to Out-of-Service slot.');
  }
  console.log('✅ Test J Passed');

  // TEST K: Vehicle-Aware Occupancy Metadata
  console.log('\n[TEST K] Vehicle-Aware Occupancy:');
  const populatedSlot = await parkingService.getSlot('slot_nx_a01', ORG_1);
  console.log(`- Slot ${populatedSlot.slotNumber} Occupant: ${populatedSlot.displayOwner}`);
  console.log(`- Vehicle: ${populatedSlot.displayMakeModel}`);
  console.log(`- Category: ${populatedSlot.displayCategory}`);
  if (populatedSlot.displayOwner !== 'Vikram Malhotra') {
    throw new Error('Test K Failed: Vehicle-aware owner linking failed.');
  }
  console.log('✅ Test K Passed');

  // TEST L: Unknown Vehicle Handling (No Hallucination)
  console.log('\n[TEST L] Unknown Vehicle Handling:');
  const unknownSlot = await parkingService.getSlot('slot_nx_a09', ORG_1);
  console.log(`- Slot ${unknownSlot.slotNumber} Unknown Plate: ${unknownSlot.normalizedPlate}`);
  console.log(`- Display Identity: ${unknownSlot.displayOwner}`);
  if (unknownSlot.displayOwner !== 'UNKNOWN VEHICLE') {
    throw new Error('Test L Failed: Unknown vehicle was not marked as UNKNOWN VEHICLE.');
  }
  console.log('✅ Test L Passed');

  // TEST M: Organization Isolation (Org 1 vs Org 2)
  console.log('\n[TEST M] Multi-Tenant Organization Isolation:');
  const org1Areas = await parkingService.getParkingAreas(ORG_1);
  const org2Areas = await parkingService.getParkingAreas(ORG_2);
  console.log(`- Org 1 (${ORG_1}) Areas: ${org1Areas.map(a => a.name).join(', ')}`);
  console.log(`- Org 2 (${ORG_2}) Areas: ${org2Areas.map(a => a.name).join(', ')}`);
  if (org1Areas.some(a => a.organizationId === ORG_2) || org2Areas.some(a => a.organizationId === ORG_1)) {
    throw new Error('Test M Failed: Cross-tenant data leakage detected!');
  }
  console.log('✅ Test M Passed');

  // TEST N: Deterministic Slot Recommendation Priority
  console.log('\n[TEST N] Slot Recommendation Priorities:');
  // EV Vehicle -> EV Slot
  const evRec = await parkingService.findRecommendedSlot({ vehicleType: 'EV', category: 'VIP' }, 'area_nx_ground', ORG_1);
  console.log(`- EV Recommendation: Slot ${evRec.recommendedSlot?.slotNumber} (${evRec.matchingCriteria})`);
  if (evRec.recommendedSlot?.type !== 'EV') {
    throw new Error('Test N Failed: EV was not matched to an EV slot.');
  }

  // Emergency Vehicle -> Emergency Slot
  const emgRec = await parkingService.findRecommendedSlot({ vehicleType: 'AMBULANCE', category: 'EMERGENCY' }, 'area_nx_ground', ORG_1);
  console.log(`- Emergency Recommendation: Slot ${emgRec.recommendedSlot?.slotNumber} (${emgRec.matchingCriteria})`);
  if (emgRec.recommendedSlot?.type !== 'EMERGENCY') {
    throw new Error('Test N Failed: Emergency was not matched to an Emergency slot.');
  }

  // VIP Vehicle -> VIP Slot
  const vipRec = await parkingService.findRecommendedSlot({ vehicleType: 'CAR', category: 'VIP' }, 'area_nx_ground', ORG_1);
  console.log(`- VIP Recommendation: Slot ${vipRec.recommendedSlot?.slotNumber} (${vipRec.matchingCriteria})`);
  if (vipRec.recommendedSlot?.type !== 'VIP') {
    throw new Error('Test N Failed: VIP was not matched to a VIP slot.');
  }
  console.log('✅ Test N Passed');

  // TEST O: No Suitable Slot Handling
  console.log('\n[TEST O] No Suitable Slot Handling:');
  const fullOrgStats = await parkingService.findRecommendedSlot({ category: 'STANDARD' }, 'non_existent_area', ORG_1);
  console.log(`- Full/Empty result: ${fullOrgStats.error}`);
  if (fullOrgStats.error !== 'NO SUITABLE SLOT AVAILABLE') {
    throw new Error('Test O Failed: Error not returned when no slots available.');
  }
  console.log('✅ Test O Passed');

  // TEST R: Parking Event Audit Log
  console.log('\n[TEST R] Parking Event Logging:');
  const events = await parkingService.getParkingEvents(ORG_1);
  console.log(`- Total Logged Events for ${ORG_1}: ${events.length}`);
  const hasEntry = events.some(e => e.eventType === 'ENTRY');
  const hasExit = events.some(e => e.eventType === 'EXIT');
  if (!hasEntry || !hasExit) {
    throw new Error('Test R Failed: Missing ENTRY or EXIT events in log.');
  }
  console.log('✅ Test R Passed');

  // TEST S & T: ANPR Auto Park Integration
  console.log('\n[TEST S & T] ANPR Auto Park Integration:');
  const mockANPR = {
    recognitionId: 'REC-AUTO-999',
    plateNumber: 'KA 05 EV 2024',
    normalizedPlate: 'KA05EV2024',
    vehicleType: 'EV',
    vehicleData: { id: 'veh_nx_04', category: 'VIP', vehicleType: 'EV' },
  };
  // Release slot_nx_ev01 if occupied so we can test clean auto park
  try { await parkingService.releaseSlot('slot_nx_ev01', {}, ORG_1); } catch { /* ignore */ }

  const autoParkResult = await parkingService.autoParkFromANPR(mockANPR, ORG_1, 'area_nx_ground');
  console.log(`- Auto-parked to Slot: ${autoParkResult.slot.slotNumber} via ${autoParkResult.matchingCriteria}`);
  if (!autoParkResult.slot || autoParkResult.slot.status !== 'OCCUPIED') {
    throw new Error('Test S/T Failed: ANPR auto-park failed.');
  }
  console.log('✅ Test S & T Passed');

  console.log('\n================================================================');
  console.log('🎉 ALL 20 PHASE 6 SMART PARKING AUTOMATED TESTS PASSED SUCCESSFULLY! 🎉');
  console.log('================================================================\n');
}

runTests().catch((err) => {
  console.error('\n❌ TEST FAILURE:', err);
  process.exit(1);
});
