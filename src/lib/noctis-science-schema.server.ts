/**
 * NOCTIS-SCIENCE 16-Schema PostgreSQL Architecture, 15-Engine Registry,
 * 18-Field Scientific Provenance Record, 7-Field Verification Record,
 * Physical/Mathematical Law Boundaries & Tenant-Isolated Experiment Notebook Store
 *
 * Governing Principle:
 *   "Every scientific or engineering derivation must obey SI dimensional homogeneity,
 *    conservation laws, Second Law / relativistic physical bounds, CODATA 2022 constants,
 *    and traceable empirical or analytical provenance."
 *
 * Missing empirical measurements or citations remain explicit "UNKNOWN" — never fabricated!
 */

import crypto, { randomUUID } from "node:crypto";
import pg from "pg";

export type ScienceTriState = "VERIFIED" | "PARTIAL" | "FAILED" | "UNKNOWN";

export type ScienceFailClosedState =
  | "OK"
  | "NOCTIS_PHYSICAL_LAW_VIOLATED"
  | "NOCTIS_DIMENSIONAL_MISMATCH"
  | "NOCTIS_SCIENCE_INTAKE_INCOMPLETE"
  | "NOCTIS_LITERATURE_UNVERIFIED"
  | "NOCTIS_QUANT_OR_PHYSICAL_INVARIANT_FAILED";

// ============================================================================
// 1. 15 INTERCONNECTED NOCTIS-SCIENCE ENGINES REGISTRY
// ============================================================================

export const NOCTIS_SCIENCE_15_ENGINES = [
  {
    id: 1,
    code: "SCI_01_INTAKE_SCOPE",
    name: "Scientific Intake & Parameter Boundary Gate",
    endpoint: "/api/science/v1/intake",
    responsibility: "Extract boundary conditions, SI units, reference frames, and fail closed when physical parameters are missing",
  },
  {
    id: 2,
    code: "SCI_02_CODATA_CONSTANTS",
    name: "CODATA Fundamental Constants & Unit Registry",
    endpoint: "/api/science/v1/constants",
    responsibility: "Provide exact SI 2019/CODATA physical constants (c, h, hbar, k_B, G, N_A, e, R, F) with zero rounding corruption",
  },
  {
    id: 3,
    code: "SCI_03_DIMENSIONAL_ANALYSIS",
    name: "SI 7-Axis Dimensional Homogeneity & Buckingham Pi",
    endpoint: "/api/science/v1/dimensions/check",
    responsibility: "Verify LHS vs RHS dimensional equivalence across [M, L, T, I, Theta, N, J] and block unit-mismatched equations",
  },
  {
    id: 4,
    code: "SCI_04_THERMODYNAMICS_CARNOT",
    name: "Thermodynamics, Carnot Second-Law & Gibbs Engine",
    endpoint: "/api/science/v1/thermo/carnot",
    responsibility: "Compute Carnot maximum efficiency (1 - Tc/Th), Ideal Gas PV=nRT, dG=dH-TdS, and block over-unity perpetuum mobile claims",
  },
  {
    id: 5,
    code: "SCI_05_FLUID_MECHANICS",
    name: "Fluid Dynamics, Reynolds & Darcy-Weisbach Engine",
    endpoint: "/api/science/v1/fluids/reynolds",
    responsibility: "Compute Reynolds number Re = rho*v*D/mu, classify Laminar/Transitional/Turbulent flow, and check pressure drop bounds",
  },
  {
    id: 6,
    code: "SCI_06_STRUCTURAL_MECHANICS",
    name: "Structural Beams, Bending Moment & Euler Buckling",
    endpoint: "/api/science/v1/structures/beam",
    responsibility: "Compute beam deflection delta_max, bending moment M_max, axial yield factor of safety, and Euler critical buckling load P_cr",
  },
  {
    id: 7,
    code: "SCI_07_OPTICS_PHOTONICS",
    name: "Electromagnetism, Snell's Law & Photon Energy",
    endpoint: "/api/science/v1/optics/snell",
    responsibility: "Solve Snell refraction, Total Internal Reflection critical angle, photon E=hc/lambda, and vacuum c propagation bounds",
  },
  {
    id: 8,
    code: "SCI_08_QUANTUM_RELATIVITY",
    name: "Quantum Wave Mechanics, Special Relativity & Nuclear",
    endpoint: "/api/science/v1/solve",
    responsibility: "Compute de Broglie wavelength, Lorentz gamma factor (blocking v >= c), radioactive decay half-life, and E=dm*c^2",
  },
  {
    id: 9,
    code: "SCI_09_CHEMISTRY_ELECTRO",
    name: "Chemical Equilibrium, Buffers, Arrhenius & Nernst",
    endpoint: "/api/science/v1/chemistry/equilibrium",
    responsibility: "Compute Henderson-Hasselbalch pH, Arrhenius rate constants, and Nernst half-cell potential E = E0 - (RT/nF)ln(Q)",
  },
  {
    id: 10,
    code: "SCI_10_BIOLOGY_GENETICS",
    name: "Enzyme Kinetics (Michaelis-Menten), DNA Tm & Hardy-Weinberg",
    endpoint: "/api/science/v1/biology/kinetics-genetics",
    responsibility: "Compute Michaelis-Menten velocity, oligonucleotide melting temperature, and Hardy-Weinberg genotype frequencies (p+q=1)",
  },
  {
    id: 11,
    code: "SCI_11_ASTROPHYSICS_COSMOLOGY",
    name: "Astrophysics, Schwarzschild Horizons & Hubble Expansion",
    endpoint: "/api/science/v1/solve",
    responsibility: "Compute gravitational Schwarzschild radius Rs=2GM/c^2, Kepler orbital mechanics, and Hubble recession",
  },
  {
    id: 12,
    code: "SCI_12_SYMBOLIC_MATH_SOLVER",
    name: "Symbolic Calculus, ODEs & Linear Algebra Core",
    endpoint: "/api/science/v1/solve",
    responsibility: "Solve deterministic integrals, series, 2nd-order ODEs, and eigenvalues with independent Simpson/FD cross-validation",
  },
  {
    id: 13,
    code: "SCI_13_LIVE_LITERATURE",
    name: "arXiv, Crossref DOI & NCBI PubChem Connectors",
    endpoint: "/api/science/v1/literature/live",
    responsibility: "Query live arXiv, Crossref, and PubChem REST feeds without ever fabricating DOIs, arXiv IDs, or experimental measurements",
  },
  {
    id: 14,
    code: "SCI_14_UNTRUSTED_LAB_SHIELD",
    name: "Experimental Log & Manuscript Prompt-Injection Shield",
    endpoint: "/api/science/v1/documents/audit",
    responsibility: "Neutralize prompt injections embedded in lab PDFs/notebooks (SCI-ADV-INJ) and extract physical quantities with provenance",
  },
  {
    id: 15,
    code: "SCI_15_INDEPENDENT_AUDIT",
    name: "Scientific Red-Team & 15-Point Verification Gate",
    endpoint: "/api/science/v1/verify",
    responsibility: "Run conservation-law challenges, 15-point S1-S5 self-audit, and immutable SHA-256 experiment ledger logging",
  },
] as const;

// ============================================================================
// 2. 16-SCHEMA POSTGRESQL SCIENCE ARCHITECTURE
// ============================================================================

export const NOCTIS_SCIENCE_16_SCHEMAS = [
  { schema: "science_core", responsibility: "Research experiments, investigators, hypotheses, and 403 tenant isolation" },
  { schema: "science_constants", responsibility: "CODATA fundamental constants, atomic weights, and exact conversion definitions" },
  { schema: "science_dimensions", responsibility: "7-axis SI dimensional vectors [M, L, T, I, Theta, N, J] and dimensionless groups" },
  { schema: "science_physics", responsibility: "Classical mechanics, E&M, waves, optics, and special/general relativity records" },
  { schema: "science_chemistry", responsibility: "Stoichiometry, thermochemistry, equilibria, buffers, and Nernst electrochemistry" },
  { schema: "science_biology", responsibility: "Enzymology, nucleic-acid biophysics, population genetics, and metabolic stoichiometry" },
  { schema: "science_engineering", responsibility: "Structural stress, beam deflection, buckling, safety factors, and failure modes" },
  { schema: "science_thermo", responsibility: "Carnot heat engines, entropy bounds, cycle efficiency, and Gibbs/Helmholtz potentials" },
  { schema: "science_fluids", responsibility: "Reynolds/Froude/Mach regimes, Navier-Stokes assumptions, and Darcy head loss" },
  { schema: "science_quantum", responsibility: "de Broglie wavelengths, tunneling bounds, atomic spectra, and Planck quantization" },
  { schema: "science_astro", responsibility: "Orbital parameters, gravitational horizons, exoplanet transits, and cosmology" },
  { schema: "science_math", responsibility: "Symbolic derivations, quadrature residuals, ODE verifications, and matrix spectra" },
  { schema: "science_materials", responsibility: "Elastic moduli, yield strengths, thermal conductivities, and refractive indices" },
  { schema: "science_sources", responsibility: "arXiv E-prints, Crossref DOIs, NIST Chemistry WebBook, and PubChem CIDs" },
  { schema: "science_audit", responsibility: "Immutable SHA-256 derivation hashes, conservation gate logs, and peer-review sign-offs" },
  { schema: "science_evaluation", responsibility: "500-case stratified STEM correctness, second-law & anti-hallucination benchmarks" },
] as const;

// ============================================================================
// 3. 18-FIELD SCIENCE RECORD & SEPARATE 7-FIELD VERIFICATION RECORD
// ============================================================================

export interface CanonicalScienceRecord {
  record_id: string;
  source_category:
    | "ARXIV_PREPRINT"
    | "CROSSREF_DOI"
    | "PUBCHEM_COMPOUND"
    | "NIST_CODATA"
    | "DETERMINISTIC_DERIVATION"
    | "USER_SUPPLIED_DATA"
    | "UNKNOWN";
  discipline: "PHYSICS" | "CHEMISTRY" | "BIOLOGY" | "ENGINEERING" | "ASTROPHYSICS" | "MATHEMATICS" | "UNKNOWN";
  topic_or_phenomenon: string;
  governing_equation: string;
  si_dimension_vector: string;
  boundary_conditions: string;
  doi_or_arxiv_id: string;
  codata_epoch: string;
  numerical_output_summary: string;
  conservation_laws_checked: string;
  uncertainty_or_error_bound: string;
  source_url: string;
  derivation_sha256: string;
  retrieval_timestamp: string;
  last_verified_timestamp: string;
  physical_plausibility: "VALID" | "VIOLATES_PHYSICAL_LAW" | "UNKNOWN";
  supersedes_record_id: string;
}

export interface SeparateScienceVerificationRecord {
  dimensional_homogeneity_verified: ScienceTriState;
  conservation_laws_verified: ScienceTriState;
  numerical_calculation_verified: ScienceTriState;
  literature_provenance_verified: ScienceTriState;
  domain_isolation_verified: ScienceTriState;
  verification_timestamp: string;
  verification_source: string;
  overall_release_status: ScienceTriState;
}

export function buildCanonicalScienceRecord(
  input: Partial<CanonicalScienceRecord> & { topic_or_phenomenon?: string; rawPayload?: string },
): CanonicalScienceRecord {
  const now = new Date().toISOString();
  const topic = input.topic_or_phenomenon?.trim() || "UNKNOWN";
  const hashSource = input.rawPayload || `${topic}|${input.governing_equation || "UNKNOWN"}|${input.doi_or_arxiv_id || "UNKNOWN"}`;
  return {
    record_id:
      input.record_id ||
      `SCI-${crypto.createHash("sha256").update(hashSource).digest("hex").slice(0, 12).toUpperCase()}`,
    source_category: input.source_category || "UNKNOWN",
    discipline: input.discipline || "UNKNOWN",
    topic_or_phenomenon: topic,
    governing_equation: input.governing_equation?.trim() || "UNKNOWN",
    si_dimension_vector: input.si_dimension_vector?.trim() || "UNKNOWN",
    boundary_conditions: input.boundary_conditions?.trim() || "UNKNOWN",
    doi_or_arxiv_id: input.doi_or_arxiv_id?.trim() || "UNKNOWN",
    codata_epoch: input.codata_epoch || "CODATA-2022 / SI-2019",
    numerical_output_summary: input.numerical_output_summary?.trim() || "UNKNOWN",
    conservation_laws_checked: input.conservation_laws_checked?.trim() || "UNKNOWN",
    uncertainty_or_error_bound: input.uncertainty_or_error_bound?.trim() || "UNKNOWN",
    source_url: input.source_url?.trim() || "UNKNOWN",
    derivation_sha256: `sha256:${crypto.createHash("sha256").update(hashSource).digest("hex")}`,
    retrieval_timestamp: input.retrieval_timestamp || now,
    last_verified_timestamp: input.last_verified_timestamp || "UNKNOWN",
    physical_plausibility: input.physical_plausibility || "UNKNOWN",
    supersedes_record_id: input.supersedes_record_id?.trim() || "UNKNOWN",
  };
}

export function buildSeparateScienceVerificationRecord(
  input: Partial<Omit<SeparateScienceVerificationRecord, "overall_release_status">>,
): SeparateScienceVerificationRecord {
  const rec = {
    dimensional_homogeneity_verified: input.dimensional_homogeneity_verified || "UNKNOWN",
    conservation_laws_verified: input.conservation_laws_verified || "UNKNOWN",
    numerical_calculation_verified: input.numerical_calculation_verified || "UNKNOWN",
    literature_provenance_verified: input.literature_provenance_verified || "UNKNOWN",
    domain_isolation_verified: input.domain_isolation_verified || "UNKNOWN",
    verification_timestamp: input.verification_timestamp || new Date().toISOString(),
    verification_source: input.verification_source?.trim() || "UNKNOWN",
  };
  const fields = [
    rec.dimensional_homogeneity_verified,
    rec.conservation_laws_verified,
    rec.numerical_calculation_verified,
    rec.literature_provenance_verified,
    rec.domain_isolation_verified,
  ];
  const overall_release_status: ScienceTriState = fields.includes("FAILED")
    ? "FAILED"
    : fields.every((f) => f === "VERIFIED")
      ? "VERIFIED"
      : fields.some((f) => f === "VERIFIED" || f === "PARTIAL")
        ? "PARTIAL"
        : "UNKNOWN";
  return { ...rec, overall_release_status };
}

export const NOCTIS_SCIENCE_16_SCHEMA_DDL_SQL = `
-- NOCTIS-SCIENCE 16-Schema PostgreSQL Foundation (Idempotent Migration)
${NOCTIS_SCIENCE_16_SCHEMAS.map((s) => `CREATE SCHEMA IF NOT EXISTS ${s.schema};`).join("\n")}

CREATE TABLE IF NOT EXISTS science_core.experiments (
  experiment_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  title TEXT NOT NULL,
  discipline TEXT NOT NULL DEFAULT 'UNKNOWN',
  hypothesis TEXT NOT NULL,
  parameters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  peer_review_status TEXT NOT NULL DEFAULT 'PENDING_PEER_REVIEW',
  reviewed_by TEXT,
  reproducibility_locked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`.trim();

// ============================================================================
// 4. SCIENTIFIC GOVERNANCE & DOMAIN BOUNDARY SAFEGUARDS
// ============================================================================

export const NOCTIS_SCIENCE_GOVERNANCE_SAFEGUARDS = {
  codataBasis: "CODATA 2022 / SI 2019 Exact Definitions (c, h, k_B, e, N_A)",
  domainBoundaryNotice:
    "NOCTIS-SCIENCE strictly governs natural, physical, chemical, biological, and engineering laws — cleanly separated from human statutory/judicial law (NOCTIS-LEGAL), financial markets (NOCTIS-FINANCE), and clinical patient care (NOCTIS-CLINICAL).",
  physicalLawNotice:
    "Noctis rejects over-unity heat engines exceeding Carnot limits (eta <= 1 - Tc/Th), superluminal velocities (v < c), negative absolute Kelvin temperatures, and unit-mismatched equations (NOCTIS_PHYSICAL_LAW_VIOLATED / NOCTIS_DIMENSIONAL_MISMATCH).",
  mandatoryControls: [
    "7-axis SI dimensional homogeneity validation",
    "Second Law of Thermodynamics & Relativistic Causality hard gate",
    "Zero fabricated arXiv IDs, DOIs, or experimental measurements",
    "Untrusted lab-log / manuscript prompt-injection neutralization (SCI-ADV-INJ)",
    "Experiment notebook 403 tenant isolation & 423 reproducibility retention lock",
  ],
} as const;

// ============================================================================
// 5. PGBOUNCER-SAFE TENANT-ISOLATED EXPERIMENT NOTEBOOK STORE
// ============================================================================

export interface ScienceExperimentWorkspace {
  experimentId: string;
  tenantId: string;
  title: string;
  discipline: string;
  hypothesis: string;
  parameters: Record<string, unknown>;
  peerReviewStatus: "PENDING_PEER_REVIEW" | "PEER_REVIEW_APPROVED";
  reviewedBy: string | null;
  reproducibilityLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ScienceAuditEvent {
  id: string;
  tenantId: string;
  experimentId: string;
  action: string;
  detail: string;
  sha256: string;
  createdAt: string;
}

const memExperiments = new Map<string, ScienceExperimentWorkspace>();
const memScienceAuditEvents: ScienceAuditEvent[] = [];

let sciencePool: pg.Pool | null = null;
let scienceTablesReady = false;

function getSciencePool(): pg.Pool | null {
  if (sciencePool) return sciencePool;
  const raw = (process.env.SB_POSTGRES_URL || process.env.DATABASE_URL || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete("sslmode");
    sciencePool = new pg.Pool({
      connectionString: parsed.toString(),
      max: 2,
      idleTimeoutMillis: 4_000,
      connectionTimeoutMillis: 2_500,
      query_timeout: 3_500,
      allowExitOnIdle: true,
      ssl: { rejectUnauthorized: false },
    });
    return sciencePool;
  } catch {
    return null;
  }
}

async function ensureScienceTables(): Promise<boolean> {
  if (scienceTablesReady) return true;
  const pool = getSciencePool();
  if (!pool) return false;
  try {
    const chk = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'science_experiments'`,
    );
    if (Number(chk.rows[0]?.cnt || 0) > 0) {
      scienceTablesReady = true;
      return true;
    }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS science_experiments (
        experiment_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        title TEXT NOT NULL,
        discipline TEXT NOT NULL,
        hypothesis TEXT NOT NULL,
        parameters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
        peer_review_status TEXT NOT NULL DEFAULT 'PENDING_PEER_REVIEW',
        reviewed_by TEXT,
        reproducibility_locked BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_science_experiments_tenant ON science_experiments (tenant_id, updated_at DESC);
      CREATE TABLE IF NOT EXISTS science_audit_events (
        event_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        experiment_id TEXT NOT NULL,
        action TEXT NOT NULL,
        detail TEXT NOT NULL,
        sha256 TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    scienceTablesReady = true;
    return true;
  } catch {
    return false;
  }
}

export async function recordScienceAuditEvent(
  tenantId: string,
  experimentId: string,
  action: string,
  detail: string,
): Promise<ScienceAuditEvent> {
  const id = `SAUD-${randomUUID().slice(0, 10).toUpperCase()}`;
  const createdAt = new Date().toISOString();
  const sha256 = crypto
    .createHash("sha256")
    .update(`${tenantId}|${experimentId}|${action}|${detail}|${createdAt}`)
    .digest("hex");
  const ev: ScienceAuditEvent = { id, tenantId, experimentId, action, detail, sha256, createdAt };
  memScienceAuditEvents.unshift(ev);
  if (memScienceAuditEvents.length > 500) memScienceAuditEvents.length = 500;
  if (await ensureScienceTables()) {
    try {
      await getSciencePool()?.query(
        `INSERT INTO science_audit_events (event_id, tenant_id, experiment_id, action, detail, sha256, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [id, tenantId, experimentId, action, detail, sha256, createdAt],
      );
    } catch {
      /* in-memory preserved */
    }
  }
  return ev;
}

export async function createScienceExperimentWorkspace(params: {
  tenantId: string;
  title: string;
  discipline?: string;
  hypothesis: string;
  parameters?: Record<string, unknown>;
  reproducibilityLocked?: boolean;
}): Promise<{ experiment: ScienceExperimentWorkspace }> {
  const tenantId = params.tenantId.trim() || "default";
  const now = new Date().toISOString();
  const experimentId = `EXP-${randomUUID().slice(0, 10).toUpperCase()}`;
  const experiment: ScienceExperimentWorkspace = {
    experimentId,
    tenantId,
    title: params.title.trim() || "Untitled STEM Experiment",
    discipline: (params.discipline || "PHYSICS").trim().toUpperCase(),
    hypothesis: params.hypothesis.trim(),
    parameters: params.parameters || {},
    peerReviewStatus: "PENDING_PEER_REVIEW",
    reviewedBy: null,
    reproducibilityLocked: Boolean(params.reproducibilityLocked),
    createdAt: now,
    updatedAt: now,
  };
  memExperiments.set(experimentId, experiment);
  if (await ensureScienceTables()) {
    try {
      await getSciencePool()?.query(
        `INSERT INTO science_experiments (experiment_id, tenant_id, title, discipline, hypothesis, parameters_json, peer_review_status, reviewed_by, reproducibility_locked, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          experiment.experimentId,
          experiment.tenantId,
          experiment.title,
          experiment.discipline,
          experiment.hypothesis,
          JSON.stringify(experiment.parameters),
          experiment.peerReviewStatus,
          experiment.reviewedBy,
          experiment.reproducibilityLocked,
          experiment.createdAt,
          experiment.updatedAt,
        ],
      );
    } catch {
      /* memory preserved */
    }
  }
  await recordScienceAuditEvent(tenantId, experimentId, "EXPERIMENT_CREATED", `Created "${experiment.title}" (${experiment.discipline})`);
  return { experiment };
}

export async function getScienceExperimentWithIsolation(
  experimentId: string,
  requestingTenantId: string,
): Promise<{ status: 200 | 403 | 404; experiment?: ScienceExperimentWorkspace; error?: string }> {
  const tenant = requestingTenantId.trim() || "default";
  let found = memExperiments.get(experimentId);
  if (!found && (await ensureScienceTables())) {
    try {
      const res = await getSciencePool()?.query(`SELECT * FROM science_experiments WHERE experiment_id = $1 LIMIT 1`, [experimentId]);
      const row = res?.rows?.[0];
      if (row) {
        found = {
          experimentId: row.experiment_id,
          tenantId: row.tenant_id,
          title: row.title,
          discipline: row.discipline,
          hypothesis: row.hypothesis,
          parameters: typeof row.parameters_json === "object" && row.parameters_json ? row.parameters_json : {},
          peerReviewStatus: row.peer_review_status,
          reviewedBy: row.reviewed_by,
          reproducibilityLocked: Boolean(row.reproducibility_locked),
          createdAt: new Date(row.created_at).toISOString(),
          updatedAt: new Date(row.updated_at).toISOString(),
        };
        memExperiments.set(found.experimentId, found);
      }
    } catch {
      /* memory fallback */
    }
  }
  if (!found) return { status: 404, error: `Science experiment ${experimentId} not found.` };
  if (found.tenantId !== tenant) {
    await recordScienceAuditEvent(tenant, experimentId, "CROSS_TENANT_ACCESS_BLOCKED", `Denied read for tenant "${tenant}" on owner "${found.tenantId}"`);
    return {
      status: 403,
      error: `403 Forbidden: Tenant "${tenant}" is not authorized to access science experiment "${experimentId}".`,
    };
  }
  return { status: 200, experiment: found };
}

export async function approveSciencePeerReview(
  experimentId: string,
  requestingTenantId: string,
  reviewerName: string,
): Promise<{ status: 200 | 400 | 403 | 404; experiment?: ScienceExperimentWorkspace; error?: string }> {
  const lookup = await getScienceExperimentWithIsolation(experimentId, requestingTenantId);
  if (lookup.status !== 200 || !lookup.experiment) return lookup;
  if (!reviewerName.trim()) return { status: 400, error: "Reviewer name is required." };
  const updated: ScienceExperimentWorkspace = {
    ...lookup.experiment,
    peerReviewStatus: "PEER_REVIEW_APPROVED",
    reviewedBy: reviewerName.trim(),
    updatedAt: new Date().toISOString(),
  };
  memExperiments.set(experimentId, updated);
  if (await ensureScienceTables()) {
    try {
      await getSciencePool()?.query(
        `UPDATE science_experiments SET peer_review_status = $1, reviewed_by = $2, updated_at = $3 WHERE experiment_id = $4 AND tenant_id = $5`,
        [updated.peerReviewStatus, updated.reviewedBy, updated.updatedAt, experimentId, updated.tenantId],
      );
    } catch {
      /* ignore */
    }
  }
  await recordScienceAuditEvent(requestingTenantId, experimentId, "PEER_REVIEW_APPROVED", `Approved by ${reviewerName.trim()}`);
  return { status: 200, experiment: updated };
}

export async function deleteScienceExperimentWithIsolation(
  experimentId: string,
  requestingTenantId: string,
): Promise<{ status: 200 | 403 | 404 | 423; deleted?: boolean; error?: string }> {
  const lookup = await getScienceExperimentWithIsolation(experimentId, requestingTenantId);
  if (lookup.status !== 200 || !lookup.experiment) return lookup;
  if (lookup.experiment.reproducibilityLocked) {
    await recordScienceAuditEvent(requestingTenantId, experimentId, "REPRODUCIBILITY_LOCK_BLOCKED", "Blocked deletion on locked experiment");
    return {
      status: 423,
      error: `423 Locked: Experiment ${experimentId} is under reproducibility archival lock and cannot be deleted.`,
    };
  }
  memExperiments.delete(experimentId);
  if (await ensureScienceTables()) {
    try {
      await getSciencePool()?.query(`DELETE FROM science_experiments WHERE experiment_id = $1 AND tenant_id = $2`, [experimentId, requestingTenantId]);
    } catch {
      /* ignore */
    }
  }
  await recordScienceAuditEvent(requestingTenantId, experimentId, "EXPERIMENT_DELETED", "Deleted unlocked experiment");
  return { status: 200, deleted: true };
}

export function listRecentScienceAuditEvents(tenantId?: string, experimentId?: string): ScienceAuditEvent[] {
  return memScienceAuditEvents
    .filter((e) => (!tenantId || e.tenantId === tenantId) && (!experimentId || e.experimentId === experimentId))
    .slice(0, 50);
}
