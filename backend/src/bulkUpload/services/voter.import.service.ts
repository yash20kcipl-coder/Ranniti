import { logger } from '../../utils/logger';
import { formatTitleCase, formatPersonName, formatAddressCase, normalizeVoterStatus } from '../../utils/textUtils';
import { BulkImporter } from '../../utils/bulkImporter';
import { VoterQueries } from '../../queries/voter.queries';
import { LookupResolverService } from '../lookupResolver.service';
import { normalizeRelation } from '../../utils/relationNormalizer';
import { calculateAge, formatDateForDb } from '../../utils/dateUtils';
import { MasterCacheInvalidator } from '../../services/cacheInvalidation.service';
import { FamilyMappingService } from '../../services/tenant/familyMapping.service';
import { BulkImportProgressCallback, BulkImportContext, BulkImportServiceResult } from '../types';
import { syncBoothTotalVoters, syncTenantTotalVoters, invalidateTenantDashboardCache } from '../../utils/boothCountSync';

export class VoterImportService {
  static async import(
    records: Record<string, any>[],
    progressCallback?: BulkImportProgressCallback,
    context?: BulkImportContext
  ): Promise<BulkImportServiceResult> {
    // 1. Ultra-fast parallel resolution & auto-provisioning for all master entities
    const masters = await LookupResolverService.resolveVoterMasters(records, context);

    const parseBool = (val: any): boolean => {
      if (val === true || val === 1) return true;
      if (typeof val === 'string') {
        const lower = val.trim().toLowerCase();
        return lower === 'yes' || lower === 'true' || lower === '1' || lower === 'y';
      }
      return false;
    };

    // Keep track of all affected booth and AC IDs throughout import
    const allAffectedBoothIds = new Set<string>();
    const allAffectedAcIds = new Set<string>();

    const result = await BulkImporter.processArray(records, {
      batchSize: 2500,
      concurrency: 4,
      maxRecordedErrors: 10000,
      onProgress: progressCallback,
      onBatchInsert: async (batch) => {
        const votersToInsert: any[] = [];
        const batchErrors: any[] = [];
        let batchFailed = 0;

        for (let idx = 0; idx < batch.length; idx++) {
          const row = batch[idx];
          const epicNo = LookupResolverService.extractValue(row, [
            'EPIC No',
            'EPIC_NO',
            'IdCardNo',
            'Id Card No',
            'epicNo',
            'epic_no',
          ]);

          if (!epicNo) {
            batchFailed++;
            batchErrors.push({
              index: row.__rowIndex ?? (idx + 1),
              row,
              error: 'Missing required EPIC / Voter ID number',
            });
            continue;
          }

          // 1. Resolve AC
          const acRef = LookupResolverService.extractValue(row, [
            'AC Name',
            'acName',
            'acId',
            'ac_id',
            'AC ID',
            'AC_ID',
            'AC Number',
            'acNumber',
            'ac_number',
          ]);
          let acId: string | undefined = undefined;
          if (acRef) {
            acId = masters.acs.get(acRef.toLowerCase()) || masters.acs.get(acRef);
          }
          if (!acId && context?.acId) {
            acId = context.acId;
          }

          // 2. Resolve Booth (Pre-provisioned in masters.booths)
          const boothRef = LookupResolverService.extractValue(row, [
            'Select Booth',
            'Booth Name',
            'boothName',
            'boothId',
            'booth_id',
            'Booth ID',
            'Booth_ID',
          ]);
          const boothNumRef = LookupResolverService.extractValue(row, [
            'Booth No',
            'Booth Number',
            'boothNumber',
            'boothNo',
            'booth_number',
          ]);

          let boothId: string | undefined = undefined;
          let resolvedBooth: any = undefined;

          if (acId && boothNumRef) {
            resolvedBooth = masters.booths.get(`${acId}_${boothNumRef}`);
          }
          if (!resolvedBooth && boothRef) {
            resolvedBooth = (acId ? masters.booths.get(`${acId}_${boothRef.toLowerCase()}`) : undefined) || masters.booths.get(boothRef.toLowerCase());
          }
          if (!resolvedBooth && boothNumRef) {
            resolvedBooth = masters.booths.get(boothNumRef);
          }

          if (resolvedBooth) {
            boothId = resolvedBooth.id;
            if (boothId) {
              allAffectedBoothIds.add(boothId);
            }
            if (!acId && resolvedBooth.ac_id) {
              acId = resolvedBooth.ac_id;
            }
          }

          if (acId) {
            allAffectedAcIds.add(acId);
          }

          // 3. Resolve PC, District, State with O(1) lookups
          const pcRef = LookupResolverService.extractValue(row, [
            'PC Name',
            'pcName',
            'pcId',
            'pc_id',
            'pId',
            'p_id',
            'PC ID',
            'PC_ID',
            'PC Number',
            'pcNumber',
            'pc_number',
            'PC No',
          ]);
          let pcId: string | undefined = undefined;
          if (pcRef) {
            pcId = masters.pcs.get(pcRef.toLowerCase()) || masters.pcs.get(pcRef);
          }
          if (!pcId && context?.pcId) {
            pcId = context.pcId;
          }

          const distRef = LookupResolverService.extractValue(row, [
            'District Name',
            'districtName',
            'districtId',
            'district_id',
            'District ID',
            'District_ID',
          ]);
          let districtId: string | undefined = undefined;
          if (distRef) {
            districtId = masters.districts.get(distRef.toLowerCase()) || masters.districts.get(distRef);
          }
          if (!districtId && context?.districtId) {
            districtId = context.districtId;
          }

          const stateRef = LookupResolverService.extractValue(row, [
            'State Name',
            'stateName',
            'stateId',
            'state_id',
            'State ID',
            'State_ID',
          ]);
          let stateId: string | undefined = undefined;
          if (stateRef) {
            stateId = masters.states.get(stateRef.toLowerCase()) || masters.states.get(stateRef);
          }
          if (!stateId && context?.stateId) {
            stateId = context.stateId;
          }

          // Resolve Party, Religion, Caste
          const partyRef = LookupResolverService.extractValue(row, ['Party', 'partyName', 'partyId', 'Party Name']);
          const partyId = partyRef ? masters.parties.get(partyRef.toLowerCase()) : undefined;

          const relRef = LookupResolverService.extractValue(row, ['Religion', 'religionName', 'religionId']);
          const religionId = relRef ? masters.religions.get(relRef.toLowerCase()) : undefined;

          const casteRef = LookupResolverService.extractValue(row, ['Caste', 'Cast', 'casteName', 'casteId']);
          const casteId = casteRef ? masters.castes.get(casteRef.toLowerCase()) : undefined;

          // Demographic attributes
          const ageVal = row['Age'] || row['age'];
          const ageNum = ageVal ? parseInt(ageVal.toString(), 10) : undefined;
          const dobFormatted = formatDateForDb(row['DOB'] || row['dob'] || row['Date of Birth'] || row['date_of_birth']);
          const computedAge = (!isNaN(ageNum as number) && ageNum! > 0) ? ageNum : (dobFormatted ? calculateAge(dobFormatted) : undefined);

          const rawGender = (row['Gender'] || row['gender'] || '').toString().trim().toUpperCase();
          let gender: string | undefined = undefined;
          if (rawGender.startsWith('M')) gender = 'Male';
          else if (rawGender.startsWith('F')) gender = 'Female';
          else if (rawGender.startsWith('T') || rawGender.startsWith('O')) gender = 'Other';

          const voterStatus = normalizeVoterStatus(row['Status'] || row['status'] || row['Voter Status'] || 'Active');
          const voterCategory = row['Category'] || row['category'] || row['Voter Category'] || 'normal';

          // Names, phone numbers & identifiers
          const fullName = LookupResolverService.extractValue(row, ['Full Name', 'Name', 'fullName', 'name', 'Voter Name']) || '';
          const nameEn = LookupResolverService.extractValue(row, ['Name (English)', 'nameEn', 'Name_EN', 'name_en']) || '';
          const nameHi = LookupResolverService.extractValue(row, ['Name (Hindi)', 'nameHi', 'Name_HI', 'name_hi']) || null;

          let firstName = LookupResolverService.extractValue(row, ['First Name (Local)', 'First Name', 'firstName', 'first_name']);
          let middleName = LookupResolverService.extractValue(row, ['Middle Name (Local)', 'Middle Name', 'middleName', 'middle_name']);
          let surname = LookupResolverService.extractValue(row, ['Surname (Local)', 'Surname', 'surname', 'last_name', 'LastName']);

          let engFirstName = LookupResolverService.extractValue(row, ['First Name (Eng)', 'First Name (English)', 'engFirstName', 'eng_first_name']);
          let engMiddleName = LookupResolverService.extractValue(row, ['Middle Name (Eng)', 'Middle Name (English)', 'engMiddleName', 'eng_middle_name']);
          let engSurname = LookupResolverService.extractValue(row, ['Surname (Eng)', 'Surname (English)', 'engSurname', 'eng_surname']);

          // If discrete local names not found, split from full name
          if (!firstName && fullName) {
            const parts = fullName.trim().split(/\s+/).filter(Boolean);
            if (parts.length >= 3) {
              firstName = parts[0];
              middleName = parts[1];
              surname = parts.slice(2).join(' ');
            } else if (parts.length === 2) {
              firstName = parts[0];
              surname = parts[1];
            } else if (parts.length === 1) {
              firstName = parts[0];
            }
          }

          // If discrete English names not found, split from English name
          if (!engFirstName && nameEn) {
            const parts = nameEn.trim().split(/\s+/).filter(Boolean);
            if (parts.length >= 3) {
              engFirstName = parts[0];
              engMiddleName = parts[1];
              engSurname = parts.slice(2).join(' ');
            } else if (parts.length === 2) {
              engFirstName = parts[0];
              engSurname = parts[1];
            } else if (parts.length === 1) {
              engFirstName = parts[0];
            }
          }

          let relativeName = LookupResolverService.extractValue(row, ['Guardian Name', 'Relative Name', 'Father/Husband Name', 'relativeName', 'guardianName']) || null;
          let relativeType = normalizeRelation(LookupResolverService.extractValue(row, ['Relation', 'Relative Type', 'relativeType', 'relation']));
          const mobileNumber = LookupResolverService.extractValue(row, ['Mobile No', 'Mobile', 'Phone', 'mobileNumber', 'mobile', 'Contact No']) || null;
          let houseNumber = LookupResolverService.extractValue(row, ['House No', 'House Number', 'houseNumber', 'house_no']) || null;

          const gujMap: Record<string, string> = { '૦': '0', '૧': '1', '૨': '2', '૩': '3', '૪': '4', '૫': '5', '૬': '6', '૭': '7', '૮': '8', '૯': '9' };
          const toAsciiDigits = (s: any) => String(s || '').replace(/[૦-૯]/g, (d) => gujMap[d] || d);
          const sanitizeHouse = (s: any) => toAsciiDigits(s).replace(/[\u0ACD\u0AB0\u0A81-\u0A83\u0ABC\u0ABE-\u0AC9\u0ACD\u0AE2\u0AE3]/g, '').trim();
          const isHouseLike = (s: any) => {
            const h = sanitizeHouse(s);
            return /^[0-9\s\-_\/\\#\*\.A-Za-z]+$/.test(h) && /\d/.test(h);
          };

          // Guard against house numbers or house-number labels mistakenly passed in guardian name column (e.g. '33્ર', '107', '152', 'ઘર નંબર')
          // Avoid stripping real Gujarati names starting with ઘર/મકાન (e.g. 'ઘર્મેશભાઈ', 'ઘરમશીભાઈ', 'ઘરમચંદ', 'મકાનભાઈ')
          if (
            relativeName &&
            (isHouseLike(relativeName) ||
              /^(?:ઘર|મકાન)(?:\s|$|નં\.?|નંબર|:|-)|^house(?:\s|$|no\.?|num|number|#|:|-)/i.test(relativeName.trim()))
          ) {
            if (!houseNumber) {
              houseNumber = sanitizeHouse(relativeName);
            }
            relativeName = null;
            relativeType = null;
          }

          if (houseNumber) {
            houseNumber = sanitizeHouse(houseNumber);
          }

          // If no guardian name is present, do not persist a dangling 'Other' relation
          if (!relativeName && relativeType === 'Other') {
            relativeType = null;
          }
          const sectionNumRaw = LookupResolverService.extractValue(row, ['Section No', 'Section Number', 'sectionNumber', 'section_no']);
          const sectionNo = sectionNumRaw !== undefined && sectionNumRaw !== null && !isNaN(Number(sectionNumRaw)) ? Number(sectionNumRaw) : null;
          const serialNumRaw = row['Serial No'] || row['SL No'] || row['serialNo'] || row['serialNumber'] || row['sl_no'];
          const serialNo = serialNumRaw !== undefined && serialNumRaw !== null && !isNaN(Number(serialNumRaw)) ? Number(serialNumRaw) : null;

          const address = LookupResolverService.extractValue(row, ['Address', 'Full Address', 'address']) || null;
          const voterAddressRaw = LookupResolverService.extractValue(row, ['Voter Address', 'voterAddress', 'voter_address']) || null;
          const fullAddressRaw = address || voterAddressRaw || null;
          const fullAddress = fullAddressRaw ? formatAddressCase(fullAddressRaw) : null;
          const voterAddress = voterAddressRaw ? formatAddressCase(voterAddressRaw) : null;
          const cleanHouseNo = houseNumber ? formatAddressCase(houseNumber) : null;

          const cleanEngFirst = engFirstName ? formatPersonName(engFirstName) : null;
          const cleanEngMiddle = engMiddleName ? formatPersonName(engMiddleName) : null;
          const cleanEngSurname = engSurname ? formatPersonName(engSurname) : null;
          const cleanGuardian = relativeName ? formatPersonName(relativeName) : null;
          const cleanNameEn = nameEn ? formatPersonName(nameEn) : [cleanEngFirst, cleanEngMiddle, cleanEngSurname].filter(Boolean).join(' ') || null;

          votersToInsert.push({
            epicNo: epicNo.trim().toUpperCase(),
            firstName: firstName || null,
            middleName: middleName || null,
            surname: surname || null,
            engFirstName: cleanEngFirst,
            engMiddleName: cleanEngMiddle,
            engSurname: cleanEngSurname,
            guardianName: cleanGuardian,
            relation: relativeType,
            mobileNo: mobileNumber,
            houseNo: cleanHouseNo,
            sectionNo,
            serialNo,
            fullName: fullName || [firstName, middleName, surname].filter(Boolean).join(' ') || 'Unknown Voter',
            nameEn: cleanNameEn,
            nameHi,
            relativeName: cleanGuardian,
            relativeType,
            age: computedAge,
            dob: dobFormatted,
            gender,
            address: fullAddress,
            fullAddress,
            voterAddress,
            status: voterStatus,
            voterCategory,
            taluka: (() => {
              const rawT = LookupResolverService.extractValue(row, ['Taluka', 'taluka', 'Tehsil', 'tehsil']);
              if (rawT && rawT.toLowerCase().trim() === 'gariadhar') return 'Gariyadhar';
              return rawT ? formatTitleCase(rawT) : null;
            })(),
            village: (() => {
              const rawV = LookupResolverService.extractValue(row, ['Village', 'village', 'Village Name', 'villageName']);
              if (rawV && rawV.toLowerCase().trim() === 'gariadhar') return 'Gariyadhar';
              return rawV ? formatTitleCase(rawV) : null;
            })(),
            boothId,
            acId,
            pcId,
            districtId,
            stateId,
            religionId,
            casteId,
            partyId,
            isDead: parseBool(row['Is Dead'] || row['isDead'] || row['is_dead']),
            isShifted: parseBool(row['Is Shifted'] || row['isShifted'] || row['is_shifted']),
            isDuplicate: parseBool(row['Is Duplicate'] || row['isDuplicate'] || row['is_duplicate']),
            isStarred: parseBool(row['Is Starred'] || row['isStarred'] || row['is_starred']),
            __rowIndex: row.__rowIndex ?? (idx + 1),
          });
        }

        if (votersToInsert.length === 0) {
          return { inserted: 0, failed: batchFailed, errors: batchErrors };
        }

        const batchRes = await VoterQueries.createVotersBatch(votersToInsert, context?.tenantDbName);

        if (batchRes.failedRecords && batchRes.failedRecords.length > 0) {
          batchErrors.push(...batchRes.failedRecords);
        }

        return {
          inserted: batchRes.inserted,
          failed: batchFailed + (batchRes.errors || 0),
          errors: batchErrors,
        };
      },
    });

    // Recalculate & synchronize total_voters for all affected booths
    if (allAffectedBoothIds.size > 0) {
      const boothIdList = Array.from(allAffectedBoothIds);
      logger.info(`[VoterImportService] Updating total_voters count for ${boothIdList.length} affected booths...`);
      await syncBoothTotalVoters(boothIdList, context?.tenantDbName);
      await MasterCacheInvalidator.invalidate(['voters'], context?.tenantDbName);
      if (context?.tenantDbName) {
        syncTenantTotalVoters(context.tenantDbName).catch(() => { });
      }
      logger.info(`[VoterImportService] Successfully updated total_voters count for affected booths.`);
    } else if (context?.tenantDbName) {
      await invalidateTenantDashboardCache(context.tenantDbName);
      syncTenantTotalVoters(context.tenantDbName).catch(() => { });
    }

    const shouldRunFamilyMapping = allAffectedBoothIds.size > 0;
    const shouldSyncToTenants = !context?.tenantDbName && allAffectedAcIds.size > 0 && result.insertedCount > 0;

    if (shouldRunFamilyMapping || shouldSyncToTenants) {
      // Run family auto-mapping FIRST, then enqueue tenant sync so synced voters always carry family links
      setImmediate(async () => {
        if (shouldRunFamilyMapping) {
          try {
            const boothIdList = Array.from(allAffectedBoothIds);
            logger.info(`[VoterImportService] Background auto-mapping families for ${boothIdList.length} affected booths post-import...`);
            for (const bId of boothIdList) {
              try {
                await FamilyMappingService.autoMapBoothFamilies(context?.tenantDbName || null, { boothId: bId });
              } catch (mapErr: any) {
                logger.warn(`[VoterImportService] Post-import family mapping for booth ${bId} encountered error: ${mapErr.message}`);
              }
            }
            logger.info(`[VoterImportService] Successfully completed background family mapping for ${boothIdList.length} booths.`);
          } catch (familyErr: any) {
            logger.error(`[VoterImportService] Post-import background family mapping error:`, familyErr);
          }
        }

        if (shouldSyncToTenants) {
          try {
            const acIdList = Array.from(allAffectedAcIds);
            logger.info(`[VoterImportService] Auto-enqueuing voter sync to assigned tenants for ${acIdList.length} ACs...`);
            const { MasterVoterSyncQueueService } = await import('../../services/sync/masterVoterSyncQueue.service');
            await MasterVoterSyncQueueService.enqueueVoterSyncForAcs({
              acIds: acIdList,
              source: 'bulk_import',
            });
          } catch (syncErr) {
            logger.error('[VoterImportService] Error auto-enqueuing voter sync:', syncErr);
          }
        }
      });
    }

    return result;
  }
}
