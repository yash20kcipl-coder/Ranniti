import { Pool } from 'pg';
import { logger } from '../../utils/logger';
import { Request, Response } from 'express';
import { ApiError } from '../../utils/apiError';
import { hashPassword } from '../../utils/password';
import { attachFileUrls } from '../../utils/fileUrl';
import { generateJwtToken } from '../../utils/jwt';
import { ApiResponse } from '../../utils/apiResponse';
import { sendWelcomeEmail } from '../../utils/mailer';
import { asyncHandler } from '../../utils/asyncHandler';
import { RoleQueries } from '../../queries/role.queries';
import { query as masterQuery } from '../../queries/dbPool';
import { TenantQueries } from '../../queries/tenant.queries';
import { generateTenantPassword } from '../../utils/password';
import { getTenantDbPool, TenantDbProvisioner } from '../../utils/tenantDbProvisioner';
import { TenantPoolManager } from '../../services/pool/tenantPoolManager';
import { TenantAdminAuthQueries } from '../../queries/auth/tenantAdminAuth.queries';
import { superAdminElectionQueries } from '../../queries/superAdminElection.queries';
import { ElectionSyncService } from '../../services/superAdmin/electionSync.service';
import { tenantProvisioningService } from '../../provisioning/services/tenantProvisioning.service';
import { PartyProvisionService } from '../../provisioning/services/party.provision.service';
import { CacheService } from '../../services/cache.service';

export class TenantController {
  /**
   * Provision a new tenant account — inserts directly into tenants table.
   */
  provisionTenantUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { name, email, mobile, organizationName, pcIds, acIds, partyIds, tenantRoleId, avatar, electionIds } = req.body;

    if (!name || !email || !mobile || !organizationName) {
      throw new ApiError(400, 'Name, email, mobile, and organization name are required');
    }

    let resolvedAcIds: string[] = Array.isArray(acIds) ? [...acIds] : [];
    const resolvedPcIds: string[] = Array.isArray(pcIds) ? [...pcIds] : [];

    // Auto-resolve child ACs if only PCs are provided
    if (resolvedAcIds.length === 0 && resolvedPcIds.length > 0) {
      const acRes = await masterQuery(
        'SELECT id FROM assembly_constituencies WHERE pc_id = ANY($1)',
        [resolvedPcIds]
      );
      resolvedAcIds = acRes.rows.map((r: any) => r.id);
    } else if (resolvedPcIds.length === 0 && resolvedAcIds.length > 0) {
      const pcRes = await masterQuery(
        'SELECT DISTINCT pc_id FROM assembly_constituencies WHERE id = ANY($1) AND pc_id IS NOT NULL',
        [resolvedAcIds]
      );
      for (const r of pcRes.rows) {
        if (r.pc_id && !resolvedPcIds.includes(r.pc_id)) {
          resolvedPcIds.push(r.pc_id);
        }
      }
    }

    if (resolvedAcIds.length === 0) {
      throw new ApiError(400, 'At least one Assembly Constituency (AC) or Parliamentary Constituency (PC) must be selected');
    }

    // Auto-assign default role package if not specified
    let assignedRoleId = tenantRoleId || null;
    if (!assignedRoleId) {
      const defaultRole = await RoleQueries.getDefaultTenantRole();
      if (defaultRole) {
        assignedRoleId = defaultRole.id;
      }
    }

    // Generate auto password and tenant DB name
    const rawPassword = generateTenantPassword(name, mobile);
    const passwordHash = await hashPassword(rawPassword);

    const cleanFirstName = name.trim().split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
    const cleanDigits = mobile.replace(/\D/g, '').slice(-4);
    const tenantDbName = `ranniti_tenant_${cleanFirstName}_${cleanDigits}`;

    const resolvedPartyIds: string[] = Array.isArray(partyIds) ? Array.from(new Set(partyIds)) : [];

    // Create tenant row directly in tenants table (no admin_users involvement)
    const tenant = await TenantQueries.createTenant({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      mobile: mobile.trim(),
      organizationName: organizationName.trim(),
      tenantDbName,
      pcIds: resolvedPcIds,
      acIds: resolvedAcIds,
      partyIds: resolvedPartyIds,
      avatar: avatar || null,
      tenantRoleId: assignedRoleId,
    });

    // Assign elections if provided
    if (Array.isArray(electionIds) && electionIds.length > 0) {
      const assignedByUserId = (req as any).user?.id || (req as any).adminUser?.id;
      await superAdminElectionQueries.assignElectionsToTenant(tenant.id, electionIds, assignedByUserId).catch((err) => {
        logger.error(`[TenantController] Error assigning initial elections for tenant '${tenant.id}':`, err);
      });
    }

    // Trigger background DB creation + schema init + voter copy (non-blocking)
    tenantProvisioningService
      .provisionTenantDataAsync(tenant.id, tenantDbName, resolvedAcIds, resolvedPcIds, resolvedPartyIds)
      .catch((err) => {
        logger.error(`[TenantController] Background provisioning error for tenant '${tenant.id}':`, err);
      });

    // Send welcome email asynchronously
    const loginUrl = `${process.env.APP_FRONTEND_URL || 'http://localhost:5173'}/login`;
    sendWelcomeEmail(tenant.email, tenant.name, rawPassword, loginUrl).catch((err) => {
      logger.error('[TenantController] Welcome email send failed:', err);
    });

    const formattedData = attachFileUrls(
      { ...tenant, autoGeneratedPassword: rawPassword },
      ['avatar'],
      req
    );
    const response = ApiResponse.success(formattedData, 'Tenant created successfully', 201);
    res.status(response.statusCode).json(response.body);
  });

  /**
   * Get all tenants.
   */
  getAllTenantUsers = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const tenants = await TenantQueries.getAllTenants();
    const formattedTenants = attachFileUrls(tenants, ['avatar'], req);
    const response = ApiResponse.success(formattedTenants, 'Tenants retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  /**
   * Get tenant by ID.
   */
  getTenantUserById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const tenant = await TenantQueries.getById(id);
    if (!tenant) {
      throw new ApiError(404, 'Tenant not found');
    }
    const formattedTenant = attachFileUrls(tenant, ['avatar'], req);
    const assignedElections = await superAdminElectionQueries.getAssignedElectionsForTenant(id);
    (formattedTenant as any).assignedElections = assignedElections;
    (formattedTenant as any).electionIds = assignedElections.map((e) => e.id);
    const response = ApiResponse.success(formattedTenant, 'Tenant retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  /**
   * Get real-time tenant database provisioning status.
   */
  getTenantProvisioningStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const tenant = await TenantQueries.getById(id);
    if (!tenant) {
      throw new ApiError(404, 'Tenant not found');
    }
    const statusData = {
      id: tenant.id,
      tenantDbName: tenant.tenantDbName,
      provisioningStatus: tenant.status,
      provisioningProgress: tenant.provisioningProgress,
      totalVotersCopied: tenant.totalVotersCopied,
      currentStep: tenant.currentStep,
      currentPhase: tenant.currentPhase || 'init',
      activeTable: tenant.activeTable || null,
      processedRecords: tenant.processedRecords || 0,
      totalRecords: tenant.totalRecords || 0,
      errorMessage: tenant.errorMessage || null,
      updatedAt: tenant.updatedAt,
    };
    const response = ApiResponse.success(statusData, 'Tenant provisioning status retrieved successfully');
    res.status(response.statusCode).json(response.body);
  });

  /**
   * Update tenant profile and constituency scope.
   */
  updateTenantUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const { name, email, mobile, organizationName, pcIds, acIds, partyIds, tenantRoleId, avatar, electionIds } = req.body;

    if (!name || !email || !mobile || !organizationName) {
      throw new ApiError(400, 'Name, email, mobile, and organization name are required');
    }

    const existing = await TenantQueries.getById(id);
    if (!existing) {
      throw new ApiError(404, 'Tenant not found');
    }

    const effectiveName = name !== undefined ? name.trim() : existing.name;
    const effectiveEmail = email !== undefined ? email.trim().toLowerCase() : existing.email;
    const effectiveMobile = mobile !== undefined ? mobile.trim() : existing.mobile;
    const effectiveOrgName = organizationName !== undefined ? organizationName.trim() : existing.organizationName;

    if (!effectiveName || !effectiveEmail || !effectiveOrgName) {
      throw new ApiError(400, 'Name, email, and organization name are required');
    }

    let newAcIds: string[] = acIds !== undefined ? (Array.isArray(acIds) ? [...acIds] : []) : (existing.acIds || []);
    let newPcIds: string[] = pcIds !== undefined ? (Array.isArray(pcIds) ? [...pcIds] : []) : (existing.pcIds || []);

    // Auto-resolve ACs from PCs or vice-versa
    if (newAcIds.length === 0 && newPcIds.length > 0) {
      const acRes = await masterQuery(
        'SELECT id FROM assembly_constituencies WHERE pc_id = ANY($1)',
        [newPcIds]
      );
      newAcIds = acRes.rows.map((r: any) => r.id);
    } else if (newPcIds.length === 0 && newAcIds.length > 0) {
      const pcRes = await masterQuery(
        'SELECT DISTINCT pc_id FROM assembly_constituencies WHERE id = ANY($1) AND pc_id IS NOT NULL',
        [newAcIds]
      );
      newPcIds = pcRes.rows.map((r: any) => r.pc_id);
    }

    let addedAcIds: string[] = [];
    let removedAcIds: string[] = [];

    if (existing.tenantDbName && (acIds !== undefined || pcIds !== undefined)) {
      let tenantPool: Pool | null = null;
      try {
        tenantPool = getTenantDbPool(existing.tenantDbName);
        const existingAcRes = await tenantPool.query('SELECT id FROM assembly_constituencies');
        const tenantAcIds: string[] = existingAcRes.rows.map((r: any) => r.id);

        const tenantVoterAcRes = await tenantPool.query('SELECT DISTINCT ac_id FROM voters');
        const tenantAcWithVoters: string[] = tenantVoterAcRes.rows.map((r: any) => r.ac_id);

        addedAcIds = newAcIds.filter((ac) => !tenantAcIds.includes(ac) || !tenantAcWithVoters.includes(ac));
        removedAcIds = tenantAcIds.filter((ac) => !newAcIds.includes(ac));
      } catch {
        const existingAcIds: string[] = Array.isArray(existing.acIds) ? existing.acIds : [];
        addedAcIds = newAcIds.filter((ac) => !existingAcIds.includes(ac));
        removedAcIds = existingAcIds.filter((ac) => !newAcIds.includes(ac));
      } finally {
        if (tenantPool) {
          await tenantPool.end().catch(() => { });
        }
      }
    }

    const newPartyIds: string[] | undefined = partyIds !== undefined
      ? (Array.isArray(partyIds) ? Array.from(new Set(partyIds)) : [])
      : undefined;

    const updated = await TenantQueries.updateTenant(id, {
      name: effectiveName,
      email: effectiveEmail,
      mobile: effectiveMobile,
      organizationName: effectiveOrgName,
      pcIds: newPcIds,
      acIds: newAcIds,
      partyIds: newPartyIds,
      tenantRoleId: tenantRoleId !== undefined ? tenantRoleId : existing.tenantRoleId,
      avatar: avatar ?? null,
    });

    // Sync assigned political parties into tenant DB immediately if partyIds changed
    if (newPartyIds !== undefined && existing.tenantDbName) {
      PartyProvisionService.syncForTenant(id, newPartyIds)
        .then(async () => {
          await CacheService.invalidatePattern(`ranniti:tenant:${existing.tenantDbName}:parties*`);
        })
        .catch((err) => {
          logger.error(`[TenantController] Failed to sync parties for tenant '${id}':`, err);
        });
    }

    // Handle Election Assignment Sync
    if (electionIds !== undefined && Array.isArray(electionIds)) {
      (async () => {
        try {
          const assignedByUserId = (req as any).user?.id || (req as any).adminUser?.id;
          const prevElections = await superAdminElectionQueries.getAssignedElectionsForTenant(id);
          const prevIds = prevElections.map((e) => e.id);

          const toAdd = electionIds.filter((eid: string) => !prevIds.includes(eid));
          const toRemove = prevIds.filter((eid: string) => !electionIds.includes(eid));

          if (toAdd.length > 0) {
            for (const eid of toAdd) {
              await masterQuery(
                `INSERT INTO tenant_elections (tenant_id, election_id, assigned_by)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (tenant_id, election_id) DO NOTHING;`,
                [id, eid, assignedByUserId || null]
              );
            }
          }

          if (toRemove.length > 0) {
            await masterQuery(
              `DELETE FROM tenant_elections WHERE tenant_id = $1 AND election_id = ANY($2::uuid[]);`,
              [id, toRemove]
            );
            if (existing.tenantDbName) {
              for (const eid of toRemove) {
                await ElectionSyncService.removeElectionFromTenantDb(existing.tenantDbName, eid).catch(() => { });
              }
            }
          }

          if (existing.tenantDbName) {
            await ElectionSyncService.syncAllAssignedElectionsForTenant(id, existing.tenantDbName);
          }
        } catch (elecSyncErr) {
          logger.error(`[TenantController] Error syncing election assignments for tenant '${id}':`, elecSyncErr);
        }
      })().catch((err) => {
        logger.error(`[TenantController] Background election sync error for tenant '${id}':`, err);
      });
    }

    if (existing.tenantDbName && (removedAcIds.length > 0 || addedAcIds.length > 0)) {
      (async () => {
        if (removedAcIds.length > 0) {
          logger.info(`[TenantController] ${removedAcIds.length} AC(s) removed for tenant '${id}' — purging scoped data...`);
          await tenantProvisioningService.removeAcVoters(id, existing.tenantDbName, removedAcIds);
        }
        if (addedAcIds.length > 0) {
          logger.info(`[TenantController] ${addedAcIds.length} new AC(s) added for tenant '${id}' — triggering incremental voter sync...`);
          await tenantProvisioningService.syncNewAcVoters(id, existing.tenantDbName, addedAcIds, newPcIds);
        }
      })().catch((err) => {
        logger.error(`[TenantController] Incremental voter sync/purge error for tenant '${id}':`, err);
      });
    }

    const formatted = attachFileUrls(updated, ['avatar'], req);
    const response = ApiResponse.success(formatted, 'Tenant updated successfully');
    res.status(response.statusCode).json(response.body);
  });

  /**
   * Update tenant account status (active, suspended, failed).
   */
  updateTenantStatus = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const { status } = req.body;

    const validStatuses = ['pending', 'provisioning', 'active', 'failed', 'suspended'];
    if (!status || !validStatuses.includes(status)) {
      throw new ApiError(400, `Valid status (${validStatuses.join(', ')}) is required`);
    }

    const existing = await TenantQueries.getById(id);
    if (!existing) {
      throw new ApiError(404, 'Tenant not found');
    }

    const updated = await TenantQueries.updateTenantStatus(id, status);
    await TenantQueries.invalidateTenantDbStatusCache(existing.tenantDbName, id);
    const formatted = attachFileUrls(updated, ['avatar'], req);
    const response = ApiResponse.success(formatted, `Tenant status updated to ${status}`);
    res.status(response.statusCode).json(response.body);
  });

  /**
   * Delete a tenant account.
   */
  deleteTenantUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const id = req.params.id as string;
    const existing = await TenantQueries.getById(id);
    if (!existing) {
      throw new ApiError(404, 'Tenant not found');
    }

    if (existing.tenantDbName) {
      await TenantPoolManager.closePool(existing.tenantDbName).catch(() => {});
      await TenantDbProvisioner.dropTenantDatabase(existing.tenantDbName);
      await CacheService.invalidatePattern(`ranniti:tenant:${existing.tenantDbName}:*`).catch(() => {});
    }

    await TenantQueries.deleteTenant(id);
    await TenantQueries.invalidateTenantDbStatusCache(existing.tenantDbName, id);
    const response = ApiResponse.success({ id }, 'Tenant account deleted successfully');
    res.status(response.statusCode).json(response.body);
  });

  /**
   * Directly log in / impersonate a tenant account as Super Admin
   */
  impersonateTenantUser = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const tenantId = req.params.id as string;
    const superAdminId = req.user!.userId;

    const tenantUser = await TenantAdminAuthQueries.findTenantAdminById(tenantId);
    if (!tenantUser) {
      throw ApiError.notFound('Tenant account not found');
    }

    const tenantRecord = await TenantQueries.getById(tenantId);
    const status = tenantRecord?.status || tenantUser.status;
    if (status === 'suspended') {
      throw ApiError.forbidden(`Cannot log in: Tenant '${tenantUser.organizationName}' is currently suspended`);
    }

    const token = generateJwtToken({
      userId: tenantUser.id,
      email: tenantUser.email,
      role: 'tenant_admin',
      tenantDbName: tenantUser.tenantDbName,
      assignedAcIds: tenantUser.acIds || null,
      isImpersonated: true,
      impersonatedBy: superAdminId,
    });

    const { passwordHash: _, ...userWithoutPassword } = tenantUser;
    const formattedUser = attachFileUrls(userWithoutPassword, ['avatar'], req);

    const response = ApiResponse.success(
      { user: formattedUser, token },
      `Direct login to tenant '${tenantUser.organizationName}' successful`
    );
    res.status(response.statusCode).json(response.body);
  });
}

export const tenantController = new TenantController();
