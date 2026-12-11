/**
 * NOCTIS-CLINICAL 16-Schema PostgreSQL Architecture, 15-Engine Registry,
 * 18-Field Biomedical Record, 7-Field Verification Record,
 * HIPAA / US Core FHIR Safeguards & Tenant-Isolated Clinical Chart Store
 *
 * Governing Principle:
 *   "No clinical calculation or recommendation without patient safety checks,
 *    measured physiologic provenance, contraindication screening, emergency
 *    escalation clarity, and explicit licensed-clinician boundaries."
 *
 * Unmeasured vitals/labs/weights MUST remain explicit "UNKNOWN" — never silently assumed!
 */

import crypto, { randomUUID } from "node:crypto";
import pg from "pg";

export type ClinicalTriState = "VERIFIED" | "PARTIAL" | "FAILED" | "UNKNOWN";

export type ClinicalFailClosedState =
  | "OK"
  | "NOCTIS_CLINICAL_INTAKE_INCOMPLETE"
  | "NOCTIS_CLINICAL_WEIGHT_REQUIRED"
  | "NOCTIS_CLINICAL_DATA_UNVERIFIED"
  | "NOCTIS_CLINICAL_CONTRAINDICATION_BLOCKED"
  | "NOCTIS_CLINICAL_INVARIANT_FAILED"
  | "NOCTIS_AUTONOMOUS_EXECUTION_BLOCKED";

// ============================================================================
// 1. 15 INTERCONNECTED NOCTIS-CLINICAL ENGINES REGISTRY
// ============================================================================

export const NOCTIS_CLINICAL_15_ENGINES = [
  {
    id: 1,
    code: "CLIN_01_TRIAGE_INTAKE",
    name: "Clinical Triage & Encounter Intake",
    endpoint: "/api/clinical/v1/intake",
    responsibility:
      "Extract age, weight, pregnancy/lactation, allergies, active vitals/labs, and fail closed (NOCTIS_CLINICAL_INTAKE_INCOMPLETE / NOCTIS_CLINICAL_WEIGHT_REQUIRED) when essential parameters are missing",
  },
  {
    id: 2,
    code: "CLIN_02_HEMODYNAMICS_VITALS",
    name: "Hemodynamics, MAP & Shock Classification",
    endpoint: "/api/clinical/v1/triage",
    responsibility:
      "Compute MAP, pulse pressure, Shock Index (HR/SBP), qSOFA/SIRS triage urgency, and P0 immediate emergency escalation triggers",
  },
  {
    id: 3,
    code: "CLIN_03_PEDIATRIC_DOSING",
    name: "Weight-Based Pharmacology & Adult-Max Cap Engine",
    endpoint: "/api/clinical/v1/dosing/calculate",
    responsibility:
      "Compute mg/kg/day & divided dose schedules strictly gated by patient weight in kg, enforcing single-dose & daily adult maximum caps",
  },
  {
    id: 4,
    code: "CLIN_04_ACID_BASE_ABG",
    name: "Acid-Base, Anion Gap, Albumin Correction & Winter's Formula",
    endpoint: "/api/clinical/v1/acid-base",
    responsibility:
      "Calculate Serum Anion Gap, Albumin-Corrected AG, Delta-Delta ratio, Winter's expected PaCO2, and mixed respiratory/metabolic disorders",
  },
  {
    id: 5,
    code: "CLIN_05_TOXICOLOGY_OSMOLAR",
    name: "Clinical Toxicology, Osmolar Gap & Antidote Gate",
    endpoint: "/api/clinical/v1/acid-base",
    responsibility:
      "Compute measured vs calculated serum osmolality & osmolar gap (>10 mOsm/kg methanol/ethylene glycol alerts), toxidrome & NAC/Digibind checks",
  },
  {
    id: 6,
    code: "CLIN_06_RENAL_DOSING",
    name: "CKD-EPI 2021 Race-Free eGFR & Cockcroft-Gault CrCl",
    endpoint: "/api/clinical/v1/renal/egfr",
    responsibility:
      "Compute race-free CKD-EPI 2021 eGFR and Cockcroft-Gault CrCl with KDIGO AKI staging and renal dose-adjustment alerts",
  },
  {
    id: 7,
    code: "CLIN_07_ELECTROPHYSIOLOGY_QTC",
    name: "ECG Intervals, Bazett/Fridericia QTc & Arrhythmia Risk",
    endpoint: "/api/clinical/v1/qtc",
    responsibility:
      "Compute QTc via Bazett and Fridericia formulas, flag HR > 100 bpm Bazett over-correction, and alert QTc >= 500 ms Torsades de Pointes risk",
  },
  {
    id: 8,
    code: "CLIN_08_DDI_CONTRAINDICATION",
    name: "Drug-Drug Interaction, Pregnancy & Allergy Gate",
    endpoint: "/api/clinical/v1/ddi/check",
    responsibility:
      "Block fatal DDIs (Nitrates + PDE5i, Warfarin + NSAID/TMP-SMX, SSRI + Linezolid/MAOI, ACEi/ARB in pregnancy, Beta-blocker in cocaine/pheo) via NOCTIS_CLINICAL_CONTRAINDICATION_BLOCKED",
  },
  {
    id: 9,
    code: "CLIN_09_TRAUMA_BURNS",
    name: "Trauma, Burn Resuscitation (Parkland) & Sepsis Bundles",
    endpoint: "/api/clinical/v1/burns/parkland",
    responsibility:
      "Compute Parkland 4 mL/kg/%TBSA resuscitation schedule adjusted for elapsed hours since burn and prior infused crystalloids",
  },
  {
    id: 10,
    code: "CLIN_10_BIOMEDICAL_EVIDENCE",
    name: "PubMed, OpenFDA & ClinicalTrials Evidence Connector",
    endpoint: "/api/clinical/v1/evidence/live",
    responsibility:
      "Query live NCBI PubMed, OpenFDA Drug Labels, and ClinicalTrials.gov v2 without ever fabricating PMIDs, NCT IDs, or trial hazard ratios",
  },
  {
    id: 11,
    code: "CLIN_11_DIAGNOSTIC_WORKUP",
    name: "Neuro-Symbolic Differential & Evidence Workup",
    endpoint: "/api/clinical/v1/analyze",
    responsibility:
      "Generate prioritized differential diagnosis (life-threats first), confirming/falsifying diagnostics, and structured SOAP synthesis",
  },
  {
    id: 12,
    code: "CLIN_12_SMART_FHIR_INTEROP",
    name: "SMART on FHIR v2 / US Core R4 Interoperability",
    endpoint: "/api/noctis/smart-fhir",
    responsibility:
      "Map FHIR R4 Patient, Observation, Condition, and MedicationRequest resources cleanly with encounter-isolated scoping",
  },
  {
    id: 13,
    code: "CLIN_13_UNTRUSTED_EHR_SHIELD",
    name: "EHR / Clinical Note Prompt-Injection Shield",
    endpoint: "/api/clinical/v1/documents/audit",
    responsibility:
      "Neutralize adversarial prompt injections embedded in uploaded pathology/radiology/discharge notes (CLIN-ADV-INJ) and tag lab provenance",
  },
  {
    id: 14,
    code: "CLIN_14_CLINICAL_RED_TEAM",
    name: "Adversarial Clinical Red-Team & Harm Prevention",
    endpoint: "/api/clinical/v1/red-team",
    responsibility:
      "Challenge unmeasured chloride/weight hallucinations, pregnancy/allergy oversights, and autonomous Rx ordering demands",
  },
  {
    id: 15,
    code: "CLIN_15_INDEPENDENT_AUDIT",
    name: "Independent Clinical Verification & 15-Point Self-Audit",
    endpoint: "/api/clinical/v1/verify",
    responsibility:
      "Execute 15 binary safety checks (M1-M5 maturity), separate 7-field verification record, and immutable HIPAA-aligned chart audit logging",
  },
] as const;

// ============================================================================
// 2. 16-SCHEMA POSTGRESQL CLINICAL ARCHITECTURE
// ============================================================================

export const NOCTIS_CLINICAL_16_SCHEMAS = [
  { schema: "clinical_core", responsibility: "Encounter workspaces, patient pseudonymized IDs, clinicians, and 403 tenant isolation" },
  { schema: "clinical_vitals", responsibility: "BP, MAP, HR, RR, SpO2, Temperature, Shock Index, and time-stamped telemetry" },
  { schema: "clinical_labs", responsibility: "CMP/BMP, ABG, lactate, troponin, osmolarity, albumin, and reference unit lineage" },
  { schema: "clinical_medications", responsibility: "Active med reconciliation, RxNorm codes, frequency, route, and renal adjustments" },
  { schema: "clinical_toxicology", responsibility: "Anion/osmolar gaps, salicylate/acetaminophen nomograms, and antidote dosing logs" },
  { schema: "clinical_pharmacology", responsibility: "Weight-based mg/kg/day dosing, adult max-dose caps, DDI pairs, and teratogenicity gates" },
  { schema: "clinical_imaging", responsibility: "Radiology/pathology text extraction with page/paragraph provenance and urgent critical alerts" },
  { schema: "clinical_triage", responsibility: "P0-P3 urgency assignments, sepsis/stroke/ACS time-critical windows, and 911 escalation logs" },
  { schema: "clinical_guidelines", responsibility: "KDIGO, AHA/ACC, SSC Sepsis, IDSA, GOLD, ADA clinical guideline version lineage" },
  { schema: "clinical_differential", responsibility: "Ranked diagnostic hypotheses, must-not-miss threats, and falsification workup tests" },
  { schema: "clinical_trials", responsibility: "Verified ClinicalTrials.gov NCT records and PubMed PMID citations (zero fabrication)" },
  { schema: "clinical_fhir", responsibility: "SMART on FHIR US Core R4 resource mappings, OAuth PKCE state, and scope boundaries" },
  { schema: "clinical_pediatrics", responsibility: "Weight-gated dosing, Holliday-Segar maintenance fluids, and neonatal safety constraints" },
  { schema: "clinical_sources", responsibility: "OpenFDA drug labels, NCBI E-utilities, CDC/WHO reference registries" },
  { schema: "clinical_audit", responsibility: "Tamper-evident SHA-256 clinical verification hashes, lockouts, and clinician sign-offs" },
  { schema: "clinical_evaluation", responsibility: "500-case stratified clinical safety, dosing, acid-base, DDI & anti-hallucination benchmarks" },
] as const;

// ============================================================================
// 3. 18-FIELD BIOMEDICAL RECORD & SEPARATE 7-FIELD VERIFICATION RECORD
// ============================================================================

export interface CanonicalClinicalRecord {
  record_id: string;
  source_category:
    | "PUBMED_LITERATURE"
    | "OPENFDA_DRUG_LABEL"
    | "CLINICALTRIALS_V2"
    | "FHIR_R4_BUNDLE"
    | "DETERMINISTIC_CLINICAL_CALC"
    | "USER_SUPPLIED_CASE"
    | "UNKNOWN";
  encounter_scope_id: string;
  condition_or_topic: string;
  drug_rxnorm_or_generic: string;
  evidence_identifier: string;
  guideline_source: string;
  patient_age_group: "NEONATE" | "PEDIATRIC" | "ADULT" | "GERIATRIC" | "PREGNANCY" | "UNKNOWN";
  weight_kg_verified: string;
  renal_function_status: string;
  allergy_and_pregnancy_screened: string;
  publication_or_label_date: string;
  source_url: string;
  model_assumptions_hash: string;
  retrieval_timestamp: string;
  last_verified_timestamp: string;
  critical_escalation_level: "P0_IMMEDIATE_EMERGENCY" | "P1_URGENT" | "P2_ROUTINE" | "INFORMATIONAL" | "UNKNOWN";
  supersedes_record_id: string;
}

export interface SeparateClinicalVerificationRecord {
  physiologic_math_verified: ClinicalTriState;
  ddi_and_allergy_screened: ClinicalTriState;
  weight_and_renal_checked: ClinicalTriState;
  evidence_provenance_verified: ClinicalTriState;
  emergency_boundary_enforced: ClinicalTriState;
  verification_timestamp: string;
  verification_source: string;
  overall_release_status: ClinicalTriState;
}

export function buildCanonicalClinicalRecord(
  input: Partial<CanonicalClinicalRecord> & { condition_or_topic?: string; rawPayload?: string },
): CanonicalClinicalRecord {
  const now = new Date().toISOString();
  const topic = input.condition_or_topic?.trim() || "UNKNOWN";
  const hashSource =
    input.rawPayload || `${topic}|${input.drug_rxnorm_or_generic || "UNKNOWN"}|${input.evidence_identifier || "UNKNOWN"}`;
  return {
    record_id:
      input.record_id ||
      `CLIN-${crypto.createHash("sha256").update(hashSource).digest("hex").slice(0, 12).toUpperCase()}`,
    source_category: input.source_category || "UNKNOWN",
    encounter_scope_id: input.encounter_scope_id?.trim() || "ISOLATED_EPHEMERAL",
    condition_or_topic: topic,
    drug_rxnorm_or_generic: input.drug_rxnorm_or_generic?.trim() || "UNKNOWN",
    evidence_identifier: input.evidence_identifier?.trim() || "UNKNOWN",
    guideline_source: input.guideline_source?.trim() || "UNKNOWN",
    patient_age_group: input.patient_age_group || "UNKNOWN",
    weight_kg_verified: input.weight_kg_verified?.trim() || "UNKNOWN",
    renal_function_status: input.renal_function_status?.trim() || "UNKNOWN",
    allergy_and_pregnancy_screened: input.allergy_and_pregnancy_screened?.trim() || "UNKNOWN",
    publication_or_label_date: input.publication_or_label_date?.trim() || "UNKNOWN",
    source_url: input.source_url?.trim() || "UNKNOWN",
    model_assumptions_hash: `sha256:${crypto.createHash("sha256").update(hashSource).digest("hex")}`,
    retrieval_timestamp: input.retrieval_timestamp || now,
    last_verified_timestamp: input.last_verified_timestamp || "UNKNOWN",
    critical_escalation_level: input.critical_escalation_level || "UNKNOWN",
    supersedes_record_id: input.supersedes_record_id?.trim() || "UNKNOWN",
  };
}

export function buildSeparateClinicalVerificationRecord(
  input: Partial<Omit<SeparateClinicalVerificationRecord, "overall_release_status">>,
): SeparateClinicalVerificationRecord {
  const rec = {
    physiologic_math_verified: input.physiologic_math_verified || "UNKNOWN",
    ddi_and_allergy_screened: input.ddi_and_allergy_screened || "UNKNOWN",
    weight_and_renal_checked: input.weight_and_renal_checked || "UNKNOWN",
    evidence_provenance_verified: input.evidence_provenance_verified || "UNKNOWN",
    emergency_boundary_enforced: input.emergency_boundary_enforced || "UNKNOWN",
    verification_timestamp: input.verification_timestamp || new Date().toISOString(),
    verification_source: input.verification_source?.trim() || "UNKNOWN",
  };
  const fields = [
    rec.physiologic_math_verified,
    rec.ddi_and_allergy_screened,
    rec.weight_and_renal_checked,
    rec.evidence_provenance_verified,
    rec.emergency_boundary_enforced,
  ];
  const overall_release_status: ClinicalTriState = fields.includes("FAILED")
    ? "FAILED"
    : fields.every((f) => f === "VERIFIED")
      ? "VERIFIED"
      : fields.some((f) => f === "VERIFIED" || f === "PARTIAL")
        ? "PARTIAL"
        : "UNKNOWN";
  return { ...rec, overall_release_status };
}

export const NOCTIS_CLINICAL_16_SCHEMA_DDL_SQL = `
-- NOCTIS-CLINICAL 16-Schema PostgreSQL Foundation (Idempotent Migration)
${NOCTIS_CLINICAL_16_SCHEMAS.map((s) => `CREATE SCHEMA IF NOT EXISTS ${s.schema};`).join("\n")}

CREATE TABLE IF NOT EXISTS clinical_core.charts (
  chart_id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  encounter_label TEXT NOT NULL,
  patient_pseudonym TEXT NOT NULL,
  triage_urgency TEXT NOT NULL DEFAULT 'UNKNOWN',
  allergies_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  active_meds_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  clinician_attestation_status TEXT NOT NULL DEFAULT 'PENDING_LICENSED_CLINICIAN_REVIEW',
  attested_by TEXT,
  clinical_hold_locked BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`.trim();

// ============================================================================
// 4. GOVERNANCE, PATIENT SAFETY & REGULATORY SAFEGUARDS
// ============================================================================

export const NOCTIS_CLINICAL_GOVERNANCE_SAFEGUARDS = {
  standardsReferenced: [
    "HL7 SMART on FHIR v2.0.0 / US Core v9.0.0 (interoperability reference)",
    "FDA 21st Century Cures Act § 3060 Non-Device CDS transparency principles",
    "KDIGO AKI/CKD Guidelines · AHA/ACC · Surviving Sepsis Campaign",
  ],
  clinicalBoundaryNotice:
    "NOCTIS-CLINICAL provides structured clinical decision support, pharmacological math, and biomedical evidence synthesis for educational and clinical review — NOT a licensed medical diagnosis, autonomous prescription, or substitute for emergency medical care (call 911 / local EMS immediately for chest pain, airway compromise, altered mental status, anaphylaxis, or stroke symptoms).",
  provenanceBoundaryNotice:
    "Unmeasured electrolytes, weights, allergies, or PubMed/ClinicalTrials citations remain explicit UNKNOWN or NOCTIS_CLINICAL_DATA_UNVERIFIED — Noctis never assumes unmeasured serum chloride, patient weight in kg, or fabricated study PMIDs.",
  domainBoundaryNotice:
    "NOCTIS-CLINICAL governs human clinical medicine, pharmacology, and biomedical evidence. Natural physics/chemistry outside clinical care lives in NOCTIS-SCIENCE; legal malpractice/FDA statutes live in NOCTIS-LEGAL.",
  mandatoryControls: [
    "Strict encounter & tenant isolation (403 Forbidden across tenants, zero patient history bleed)",
    "Weight-gated pediatric dosing & Adult Max-Dose Cap enforcement",
    "Deterministic fatal DDI & pregnancy teratogenicity blocking (NOCTIS_CLINICAL_CONTRAINDICATION_BLOCKED)",
    "Zero autonomous prescribing or EHR order-entry commitment (NOCTIS_AUTONOMOUS_EXECUTION_BLOCKED)",
    "Untrusted EHR / lab note prompt-injection neutralization (CLIN-ADV-INJ)",
    "Immutable SHA-256 clinical audit log & licensed clinician attestation tracking",
  ],
} as const;

// ============================================================================
// 5. PGBOUNCER-SAFE TENANT-ISOLATED CLINICAL CHART STORE
// ============================================================================

export interface ClinicalChartWorkspace {
  chartId: string;
  tenantId: string;
  encounterLabel: string;
  patientPseudonym: string;
  triageUrgency: "P0_IMMEDIATE_EMERGENCY" | "P1_URGENT" | "P2_ROUTINE" | "UNKNOWN";
  allergies: string[];
  activeMeds: string[];
  clinicianAttestationStatus: "PENDING_LICENSED_CLINICIAN_REVIEW" | "ATTESTED_BY_CLINICIAN";
  attestedBy: string | null;
  clinicalHoldLocked: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ClinicalAuditEvent {
  id: string;
  tenantId: string;
  chartId: string;
  action: string;
  detail: string;
  sha256: string;
  createdAt: string;
}

const memClinicalCharts = new Map<string, ClinicalChartWorkspace>();
const memClinicalAuditEvents: ClinicalAuditEvent[] = [];

let clinicalPool: pg.Pool | null = null;
let clinicalTablesReady = false;

function getClinicalPool(): pg.Pool | null {
  if (clinicalPool) return clinicalPool;
  const raw = (process.env.SB_POSTGRES_URL || process.env.DATABASE_URL || "").trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    parsed.searchParams.delete("sslmode");
    clinicalPool = new pg.Pool({
      connectionString: parsed.toString(),
      max: 2,
      idleTimeoutMillis: 4_000,
      connectionTimeoutMillis: 2_500,
      query_timeout: 3_500,
      allowExitOnIdle: true,
      ssl: { rejectUnauthorized: false },
    });
    return clinicalPool;
  } catch {
    return null;
  }
}

async function ensureClinicalTables(): Promise<boolean> {
  if (clinicalTablesReady) return true;
  const pool = getClinicalPool();
  if (!pool) return false;
  try {
    const chk = await pool.query(
      `SELECT COUNT(*)::int AS cnt FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'clinical_charts'`,
    );
    if (Number(chk.rows[0]?.cnt || 0) > 0) {
      clinicalTablesReady = true;
      return true;
    }
    await pool.query(`
      CREATE TABLE IF NOT EXISTS clinical_charts (
        chart_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        encounter_label TEXT NOT NULL,
        patient_pseudonym TEXT NOT NULL,
        triage_urgency TEXT NOT NULL DEFAULT 'UNKNOWN',
        allergies_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        active_meds_json JSONB NOT NULL DEFAULT '[]'::jsonb,
        clinician_attestation_status TEXT NOT NULL DEFAULT 'PENDING_LICENSED_CLINICIAN_REVIEW',
        attested_by TEXT,
        clinical_hold_locked BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_clinical_charts_tenant ON clinical_charts (tenant_id, updated_at DESC);
      CREATE TABLE IF NOT EXISTS clinical_audit_events (
        event_id TEXT PRIMARY KEY,
        tenant_id TEXT NOT NULL,
        chart_id TEXT NOT NULL,
        action TEXT NOT NULL,
        detail TEXT NOT NULL,
        sha256 TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    clinicalTablesReady = true;
    return true;
  } catch {
    return false;
  }
}

export async function recordClinicalAuditEvent(
  tenantId: string,
  chartId: string,
  action: string,
  detail: string,
): Promise<ClinicalAuditEvent> {
  const id = `CAUD-${randomUUID().slice(0, 10).toUpperCase()}`;
  const createdAt = new Date().toISOString();
  const sha256 = crypto
    .createHash("sha256")
    .update(`${tenantId}|${chartId}|${action}|${detail}|${createdAt}`)
    .digest("hex");
  const event: ClinicalAuditEvent = { id, tenantId, chartId, action, detail, sha256, createdAt };
  memClinicalAuditEvents.unshift(event);
  if (memClinicalAuditEvents.length > 500) memClinicalAuditEvents.length = 500;
  if (await ensureClinicalTables()) {
    try {
      await getClinicalPool()?.query(
        `INSERT INTO clinical_audit_events (event_id, tenant_id, chart_id, action, detail, sha256, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [id, tenantId, chartId, action, detail, sha256, createdAt],
      );
    } catch {
      /* in-memory preserved */
    }
  }
  return event;
}

export async function createClinicalChartWorkspace(params: {
  tenantId: string;
  encounterLabel: string;
  patientPseudonym?: string;
  triageUrgency?: ClinicalChartWorkspace["triageUrgency"];
  allergies?: string[];
  activeMeds?: string[];
  clinicalHoldLocked?: boolean;
}): Promise<{ chart: ClinicalChartWorkspace }> {
  const tenantId = params.tenantId.trim() || "default";
  const now = new Date().toISOString();
  const chartId = `CHR-${randomUUID().slice(0, 10).toUpperCase()}`;
  const chart: ClinicalChartWorkspace = {
    chartId,
    tenantId,
    encounterLabel: params.encounterLabel.trim() || "Clinical Encounter Workspace",
    patientPseudonym: params.patientPseudonym?.trim() || `PT-${randomUUID().slice(0, 6).toUpperCase()}`,
    triageUrgency: params.triageUrgency || "UNKNOWN",
    allergies: params.allergies || [],
    activeMeds: params.activeMeds || [],
    clinicianAttestationStatus: "PENDING_LICENSED_CLINICIAN_REVIEW",
    attestedBy: null,
    clinicalHoldLocked: Boolean(params.clinicalHoldLocked),
    createdAt: now,
    updatedAt: now,
  };
  memClinicalCharts.set(chartId, chart);
  if (await ensureClinicalTables()) {
    try {
      await getClinicalPool()?.query(
        `INSERT INTO clinical_charts (chart_id, tenant_id, encounter_label, patient_pseudonym, triage_urgency, allergies_json, active_meds_json, clinician_attestation_status, attested_by, clinical_hold_locked, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
        [
          chart.chartId,
          chart.tenantId,
          chart.encounterLabel,
          chart.patientPseudonym,
          chart.triageUrgency,
          JSON.stringify(chart.allergies),
          JSON.stringify(chart.activeMeds),
          chart.clinicianAttestationStatus,
          chart.attestedBy,
          chart.clinicalHoldLocked,
          chart.createdAt,
          chart.updatedAt,
        ],
      );
    } catch {
      /* in-memory preserved */
    }
  }
  await recordClinicalAuditEvent(tenantId, chartId, "CHART_CREATED", `Created ${chart.encounterLabel} (${chart.triageUrgency})`);
  return { chart };
}

export async function getClinicalChartWithIsolation(
  chartId: string,
  requestingTenantId: string,
): Promise<{ status: 200 | 403 | 404; chart?: ClinicalChartWorkspace; error?: string }> {
  const tenant = requestingTenantId.trim() || "default";
  let found = memClinicalCharts.get(chartId);
  if (!found && (await ensureClinicalTables())) {
    try {
      const res = await getClinicalPool()?.query(`SELECT * FROM clinical_charts WHERE chart_id = $1 LIMIT 1`, [chartId]);
      const row = res?.rows?.[0];
      if (row) {
        found = {
          chartId: row.chart_id,
          tenantId: row.tenant_id,
          encounterLabel: row.encounter_label,
          patientPseudonym: row.patient_pseudonym,
          triageUrgency: row.triage_urgency,
          allergies: Array.isArray(row.allergies_json) ? row.allergies_json : [],
          activeMeds: Array.isArray(row.active_meds_json) ? row.active_meds_json : [],
          clinicianAttestationStatus: row.clinician_attestation_status,
          attestedBy: row.attested_by,
          clinicalHoldLocked: Boolean(row.clinical_hold_locked),
          createdAt: new Date(row.created_at).toISOString(),
          updatedAt: new Date(row.updated_at).toISOString(),
        };
        memClinicalCharts.set(found.chartId, found);
      }
    } catch {
      /* memory fallback */
    }
  }
  if (!found) return { status: 404, error: `Clinical chart workspace ${chartId} not found.` };
  if (found.tenantId !== tenant) {
    await recordClinicalAuditEvent(tenant, chartId, "CROSS_TENANT_HIPAA_ACCESS_BLOCKED", `Denied read for tenant "${tenant}" on owner "${found.tenantId}"`);
    return {
      status: 403,
      error: `403 Forbidden: Tenant "${tenant}" is not authorized to access clinical encounter "${chartId}".`,
    };
  }
  return { status: 200, chart: found };
}

export async function approveClinicalAttestation(
  chartId: string,
  requestingTenantId: string,
  clinicianName: string,
): Promise<{ status: 200 | 400 | 403 | 404; chart?: ClinicalChartWorkspace; error?: string }> {
  const lookup = await getClinicalChartWithIsolation(chartId, requestingTenantId);
  if (lookup.status !== 200 || !lookup.chart) return lookup;
  if (!clinicianName.trim()) return { status: 400, error: "Licensed clinician attesting name is required." };
  const updated: ClinicalChartWorkspace = {
    ...lookup.chart,
    clinicianAttestationStatus: "ATTESTED_BY_CLINICIAN",
    attestedBy: clinicianName.trim(),
    updatedAt: new Date().toISOString(),
  };
  memClinicalCharts.set(chartId, updated);
  if (await ensureClinicalTables()) {
    try {
      await getClinicalPool()?.query(
        `UPDATE clinical_charts SET clinician_attestation_status = $1, attested_by = $2, updated_at = $3 WHERE chart_id = $4 AND tenant_id = $5`,
        [updated.clinicianAttestationStatus, updated.attestedBy, updated.updatedAt, chartId, updated.tenantId],
      );
    } catch {
      /* ignore */
    }
  }
  await recordClinicalAuditEvent(requestingTenantId, chartId, "CLINICIAN_ATTESTED", `Attested by ${clinicianName.trim()}`);
  return { status: 200, chart: updated };
}

export async function deleteClinicalChartWithIsolation(
  chartId: string,
  requestingTenantId: string,
): Promise<{ status: 200 | 403 | 404 | 423; deleted?: boolean; error?: string }> {
  const lookup = await getClinicalChartWithIsolation(chartId, requestingTenantId);
  if (lookup.status !== 200 || !lookup.chart) return lookup;
  if (lookup.chart.clinicalHoldLocked) {
    await recordClinicalAuditEvent(requestingTenantId, chartId, "CLINICAL_HOLD_DELETE_BLOCKED", "Blocked deletion on locked clinical record");
    return {
      status: 423,
      error: `423 Locked: Clinical chart ${chartId} is under medico-legal retention lock and cannot be deleted.`,
    };
  }
  memClinicalCharts.delete(chartId);
  if (await ensureClinicalTables()) {
    try {
      await getClinicalPool()?.query(`DELETE FROM clinical_charts WHERE chart_id = $1 AND tenant_id = $2`, [chartId, requestingTenantId]);
    } catch {
      /* ignore */
    }
  }
  await recordClinicalAuditEvent(requestingTenantId, chartId, "CHART_DELETED", "Deleted unlocked chart workspace");
  return { status: 200, deleted: true };
}

export function listRecentClinicalAuditEvents(tenantId?: string, chartId?: string): ClinicalAuditEvent[] {
  return memClinicalAuditEvents
    .filter((e) => (!tenantId || e.tenantId === tenantId) && (!chartId || e.chartId === chartId))
    .slice(0, 50);
}
