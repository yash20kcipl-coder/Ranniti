-- Partial covering indexes to accelerate map analytics & party breakdown queries (Index-Only Scans)
CREATE INDEX IF NOT EXISTS idx_voters_alive_ac_party
  ON voters (ac_id, party_id)
  WHERE is_dead IS NOT TRUE;

CREATE INDEX IF NOT EXISTS idx_voters_alive_pc_party
  ON voters (pc_id, party_id)
  WHERE is_dead IS NOT TRUE;
