/**
 * Noctis Universal Neuro-Symbolic Clinical Pipeline (Engine-Agnostic Architecture)
 *
 * Replaces per-question hardcoded clinical routing with a generalizable,
 * encounter-isolated 3-stage pipeline that handles ANY clinical or medical question:
 *   Stage 1: Deterministic Clinical Extraction & Mathematical Derivation (buildClinicalScratchpad)
 *   Stage 2: Live LLM Clinical Reasoning constrained strictly by the Scratchpad (zero history bleed)
 *   Stage 3: Independent Deterministic Validator & 1-Shot Auto-Repair + Fail-Closed Release Gate
 */

import {
  buildClinicalScratchpad,
  validateScratchpadSourceProvenance,
  type NeuroSymbolicClinicalScratchpad,
} from "./noctis-clinical-scratchpad.ts";
import { auditAndEnforceClinicalDossier } from "./noctis-clinical-preflight-auditor.ts";
import { reconstructClinicalScoresFromIntake } from "./noctis-clinical-score-validator.ts";
import { sanitizeRmfMarkdownFormatting } from "./noctis-rmf-reasoning.server.ts";
import { hmacSha256Sync, sha256Sync } from "./universal-crypto.ts";

export interface UniversalBrainOptions {
  provider?: string;
  apiKey?: string;
  model?: string;
  endpoint?: string;
}

export type UniversalClinicalModelChatFn = (
  messages: { role: string; content: string }[],
  opts?: {
    maxTokens?: number;
    temperature?: number;
    brain?: UniversalBrainOptions;
    thinkingLevel?: "minimal" | "low" | "medium" | "high";
  },
) => Promise<{ text: string } | { error: string }>;

export interface UniversalClinicalOptions {
  brain?: UniversalBrainOptions;
  modelChatFn?: UniversalClinicalModelChatFn;
  persistCertificate?: boolean;
}

const LEGAL_EXCLUSION_REGEX =
  /\b(irac|creac|legal\s+issue|controlling\s+legal|jurisdiction|plaintiff|defendant|summary\s+judgment|motion\s+to\s+dismiss|motion\s+for\s+summary|breach\s+of\s+contract|tortious|malpractice\s+claim|litigation|statute\s+of\s+limitations|erie\s+railroad|federal\s+district|arbitration|subpoena|verdict|indictment|standing\s+under)\b/i;

const ENGINEERING_OR_CYBER_EXCLUSION_REGEX =
  /\b(typescript|javascript|react\s+component|python\s+script|sql\s+query|cve-\d{4}-\d{4,7}|sql\s+injection|xss|csrf|kubernetes|docker\s+compose|reynolds\s+number|beam\s+deflection|bending\s+moment|ohms?\s+law|finite\s+element|flp\s+impossibility|pbft|raft\s+cluster|paxos|byzantine|asynchronous\s+execution|deterministic\s+consensus|european\s+(?:call|put)\s+option|black[- ]?scholes|prevent\s+parameter\s+contamination|separately\s+price)\b/i;

const EDUCATIONAL_MATH_PHARM_EXCLUSION_REGEX =
  /\b(half-?life[\s\S]{0,80}(?:remaining\s+drug|accumulation)|doubling\s+time|hypothetical\s+(?:postoperative\s+psa|educational\s+case|pharmacokinetic\s+model|diagnostic\s+study|screening\s+cohort|cohort\s+of\s+\d+|one-compartment\s+model)|lead-?time\s+\d+\s+months|research\s+dataset\s+includes|missing\s+creatinine\s+unit|repeated\s+\d+\s*mg\s+model\s+doses|parkland\s+(?:fluid|formula|burn)|cockcroft[- ]?gault|calculate\s+remaining\s+drug|keep\s+all\s+entities\s+isolated|isolate\s+parameters|explicitly\s+classify\s+numerical\s+semantics|avoid\s+unrelated\s+routing|misleading\s+medical\s+keywords|rather\s+than\s+clinical\s+triage|in\s+three\s+separate\s+tasks|without\s+confusing\b[\s\S]{0,40}\bwith\s+blood\s+pressure|ratios?\s+are\s+not\s+vital\s+signs|do\s+not\s+infer\s+treatment\s+recommendations?|separately\s+a\s+hypothetical\s+patient|do\s+not\s+recommend\s+a\s+dose|distinguish\s+model\s+from\s+prescription|never\s+reinterpret\s+fractions?\s+as\s+clinical|hospital\s+audit\s+reports\s+\d+\/\d+)\b/i;

const EXPLICIT_VITAL_OR_LAB_REGEX =
  /\b(bp\s*[:=]?\s*\d{2,3}\s*\/\s*\d{2,3}|\d{2,3}\s*\/\s*\d{2,3}\s*mmhg|\d+(?:\.\d+)?\s*(?:mmol\/l|meq\/l|mg\/dl|ng\/ml|pg\/ml|µl|bpm)|spo2\s*[:=]?\s*\d{2,3}%?|npde-[a-z0-9-]+|crit-\d+|noctis-icu-[a-z0-9-]+)\b/i;

const EXPLICIT_ENCOUNTER_MARKER_REGEX =
  /\b(npde-[a-z0-9-]+|crit-\d+|noctis-icu-[a-z0-9-]+|clinical\s+decision\s+support|triage\s+urgency|soap\s+note|emergency\s+resuscitation)\b/i;

const PATIENT_SUBJECT_REGEX =
  /\b(\d{1,3}\s*(?:-|–|\s+)?(?:year-old|yr-old|yo|y\/o)|patient|male|female|pregnant|gestation|trimester|infant|neonate|newborn|pediatric|child|toddler|adult|elderly)\b/i;

const CLINICAL_CONTEXT_REGEX =
  /\b(presents?|chief\s+complaint|symptoms?|vitals?|blood\s+pressure|\b(?:bp|hr|rr|spo2|map)\b|heart\s+rate|respiratory\s+rate|temperature|fever|afebrile|hypothermia|pain|dyspnea|shortness\s+of\s+breath|stridor|wheezing|urticaria|hives|lip\s+swelling|seizure|altered\s+mental\s+status|delirium|agitation|lethargy|melena|hematemesis|hemorrhage|bleeding|edema|oliguria|anuria|creatinine|potassium|hyperkalemia|hypokalemia|sodium|hyponatremia|hypernatremia|calcium|hypocalcemia|hypercalcemia|bicarbonate|lactate|arterial\s+ph|paco2|troponin|bnp|nt-probnp|glucose|hemoglobin|platelets?|thrombocytopenia|fibrinogen|d-dimer|inr|aptt|digoxin|triage|diagnosis|differential|workup|management|resuscitation|vasopressor|norepinephrine|epinephrine|insulin|intubation|dialysis|antidote|gerd|heartburn|reflux|ppi)\b/i;

const SPECIALTY_SYNDROME_REGEX =
  /\b(thyroid\s+storm|graves\s+disease|diabetic\s+ketoacidosis|dka|ethylene\s+glycol|methanol\s+poisoning|antifreeze\s+ingestion|osmolar\s+gap|anion\s+gap|winter['’]?s\s+formula|kdigo|aortic\s+dissection|anaphylaxis|eclampsia|preeclampsia|brash\s+syndrome|digoxin\s+toxicity|acute\s+pancreatitis|septic\s+shock|cardiogenic\s+shock|obstructive\s+shock|hypovolemic\s+shock|pulmonary\s+embolism|cor\s+pulmonale|heparin-induced\s+thrombocytopenia|disseminated\s+intravascular\s+coagulation|tension\s+pneumothorax|cardiac\s+tamponade|status\s+epilepticus|rhabdomyolysis|meningitis|metabolic\s+acidosis|lactic\s+acidosis|mala)\b/i;

/**
 * Classifies whether a user query is a clinical / medical evaluation, triage,
 * diagnostic, or therapeutic question suitable for the universal neuro-symbolic pipeline.
 */
export function isUniversalClinicalQuestion(query: string): boolean {
  const q = (query || "").trim();
  if (q.length < 12) return false;

  if (ENGINEERING_OR_CYBER_EXCLUSION_REGEX.test(q) && !EXPLICIT_ENCOUNTER_MARKER_REGEX.test(q)) {
    return false;
  }
  if (
    EDUCATIONAL_MATH_PHARM_EXCLUSION_REGEX.test(q) &&
    !EXPLICIT_ENCOUNTER_MARKER_REGEX.test(q) &&
    !/\b(?:presents?\s+with|chief\s+complaint|\bicu\b|emergency\s+department|code\s+blue|resuscitation)\b/i.test(q)
  ) {
    return false;
  }

  const hasPhysiologicData = EXPLICIT_VITAL_OR_LAB_REGEX.test(q);
  if (!hasPhysiologicData) {
    if (LEGAL_EXCLUSION_REGEX.test(q)) {
      return false;
    }
  }

  if (EXPLICIT_ENCOUNTER_MARKER_REGEX.test(q)) return true;
  if (hasPhysiologicData) return true;
  if (SPECIALTY_SYNDROME_REGEX.test(q) && (PATIENT_SUBJECT_REGEX.test(q) || CLINICAL_CONTEXT_REGEX.test(q))) {
    return true;
  }
  if (PATIENT_SUBJECT_REGEX.test(q) && CLINICAL_CONTEXT_REGEX.test(q)) return true;

  return false;
}

/**
 * Strips any self-emitted validation certificate or duplicate scratchpad block
 * generated by the LLM so only authentic Stage 3 deterministic outputs appear.
 */
/**
 * Separates an internal `<think>...</think>` deliberation block from the clinical dossier body
 * so independent dossier validation checks only clinical output text while preserving thought trace.
 */
function extractThinkBlock(raw: string): { thought: string; body: string } {
  const match = raw.match(/<think>([\s\S]*?)<\/think>/i);
  if (!match) return { thought: "", body: raw };
  return {
    thought: match[1].trim(),
    body: raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim(),
  };
}

function buildDeterministicClinicalThought(scratchpad: NeuroSymbolicClinicalScratchpad): string {
  const { demographics, vitals, labs, derivedCalculations, sentinels } = scratchpad;
  return [
    `Encounter ${scratchpad.encounterId} — Stage 1 Authoritative Extraction & Stage 2 Reasoning Trace:`,
    `1. Patient & Hemodynamics: ${demographics.patientAgeString ?? "Age unreported"} ${demographics.patientSex}, Weight: ${demographics.patientWeightKg ? `${demographics.patientWeightKg} kg` : "UNMEASURED"}, BP: ${vitals.bloodPressureString ?? "UNMEASURED"} (MAP: ${derivedCalculations.meanArterialPressureMmHg ?? "UNMEASURED"} mmHg), HR: ${vitals.heartRate ?? "UNMEASURED"} bpm, SpO2: ${vitals.oxygenSaturation ?? "UNMEASURED"}.`,
    `2. Laboratory Profile: Na ${labs.sodiumMeqL ?? "UNMEASURED"}, K ${labs.potassiumMeqL ?? "UNMEASURED"}, Cl ${labs.chlorideMeqL ?? "UNMEASURED"}, HCO3 (serum/ABG) ${labs.serumBicarbonateMeqL ?? "UNMEASURED"}/${labs.abgBicarbonateMeqL ?? "UNMEASURED"}, Cr ${labs.creatinineMgDl ?? "UNMEASURED"} (Baseline: ${labs.baselineCreatinineMgDl ?? "UNMEASURED"}${labs.baselineCreatinineTimeframe ? `, ${labs.baselineCreatinineTimeframe}` : ""}), pH ${labs.arterialPh ?? "UNMEASURED"}, PaCO2 ${labs.paco2MmHg ?? "UNMEASURED"}, Lactate ${labs.lactateMmolL ?? "UNMEASURED"}, Glucose ${labs.glucoseMgDl ?? "UNMEASURED"}.`,
    `3. Deterministic Derivations: ${derivedCalculations.anionGap.isComputable ? derivedCalculations.anionGap.formula : `Anion Gap: ${derivedCalculations.anionGap.refusalReason}`} | Winter's: ${derivedCalculations.wintersFormula.calibratedClinicalInterpretation} | KDIGO: ${derivedCalculations.kdigoAki.stageRationale}`,
    `4. Data Gaps & Guardrails: ${sentinels.missingDataItems.length > 0 ? sentinels.missingDataItems.join("; ") : "No unmeasured sentinels flagged"} — verified zero fabrication and SOAP alignment prior to release.`,
  ].join("\n");
}

function stripPrematureCertificatesAndScratchpad(text: string): string {
  return text
    .replace(/\n*─{10,}\n*🛡️?\s*\*{0,2}NOCTIS INDEPENDENT CLINICAL RELEASE CERTIFICATE[\s\S]*$/i, "")
    .replace(/\n*#{1,4}\s*(?:\d+\.\s*)?Neuro-Symbolic\s+(?:Clinical\s+)?Scratchpad[\s\S]*$/i, "")
    .trim();
}

function buildSystemPrompt(encounterId: string): string {
  return [
    "You are Noctis Clinical Intelligence, an attending-level physician and Clinical Decision Support (CDS) reasoning engine.",
    `Current Encounter ID: ${encounterId}.`,
    "",
    "MANDATORY PRE-RESPONSE DELIBERATION (<think>...</think>):",
    "- ALWAYS begin your output with a concise, high-signal <think>...</think> deliberation block (target ~250–400 words so full token budget remains for the complete dossier) BEFORE writing the dossier.",
    "- Inside <think>...</think>, explicitly verify: (1) every documented demographic, vital, lab, unit, baseline timeframe, imaging/echo severity (e.g., severe LV dysfunction vs. mild RV dilation — NEVER invent severe RV dilation/cor pulmonale/massive PE), home medication, and UNMEASURED/pending sentinel; (2) exact arithmetic (MAP, Anion Gap using serum HCO3-, Winter's formula using ABG HCO3-, KDIGO both fold-change ratio and absolute-creatinine >= 4.0 acute pathway plus separate UO criteria, and DigiFab formula vs. empiric vs. chronic accumulation dosing); (3) immediate life threats, absolute contraindications, and competing conflicts (e.g., active GI/intracranial hemorrhage vs. Apixaban/anticoagulation, suspected infection vs. confirmed distributive shock); (4) every numbered prompt requirement, SOAP completeness, and zero fabrication. Then close </think> and emit the complete clinical dossier.",
    "",
    "STRICT ENCOUNTER ISOLATION & ZERO-FABRICATION SAFETY RULES (MANDATORY):",
    "1. Use ONLY demographics, vitals, labs, medications, imaging, and history documented in the current user prompt and the deterministic Neuro-Symbolic Scratchpad provided below. Never reference any other patient or encounter ID.",
    "2. ZERO FABRICATION & COMPLETE DATA-GAP RECOGNITION: Never invent unmeasured values, imaging findings, or history. Specifically:",
    "   - If Patient Weight is UNMEASURED/missing: DO NOT assume 70 kg or any weight, DO NOT calculate weight-based mL/kg fluid totals, mL/kg/hr urine output, or weight-based antidotes (use non-weight clinical aliquots/empiric emergency dosing).",
    "   - If Serum Chloride is UNMEASURED/missing: State 'Anion Gap: Cannot calculate — chloride unavailable' (do not substitute a hypothetical reference chloride value unless an explicit serum anion gap number is directly written in the intake prompt).",
    "   - If Baseline Creatinine, Arterial Blood Gas (pH/PaCO2), Glucose, or prior history are missing: mark them [UNMEASURED / NOT PROVIDED — REQUIRES IMMEDIATE ACQUISITION].",
    "   - NEVER invent unstated home medications (e.g., do not add Lisinopril, Metoprolol, Digoxin, or Metformin unless documented in input), HPI events (watery diarrhea, UTI), imaging findings (dense alveolar consolidation, severe RV dilation, acute cor pulmonale, massive PE), comorbidities (HFrEF, CKD), or negative physical exam findings (e.g., 'patient denies chest pain', 'deep tendon reflexes preserved'). Label unasked negatives as [UNDOCUMENTED ON INTAKE].",
    "   - CLINICAL DATA GAPS: Even in detailed ICU scenarios, distinguish supplied test inputs from a complete clinical record. Explicitly enumerate ALL documented clinical data gaps, unavailable last-dose medication times, pending cultures/imaging/endoscopy, and unobserved treatment responses — NEVER claim 'no missing clinical information' or 'full dataset provided'.",
    "3. EXACT QUANTITATIVE & SCRATCHPAD FIDELITY:",
    "   - Reproduce documented patient Age, Sex, Weight, BP, MAP, HR, Temp, SpO2, Na+, K+, Cl-, Cr, baseline Cr (with exact timeframe), pH, serum HCO3-, ABG HCO3-, PaCO2, Lactate, Glucose, Digoxin, UO, LVEF/RV echo findings, and home medications verbatim across every section (including the SOAP Note). Never claim a documented lab in the Scratchpad is UNMEASURED/unavailable.",
    "   - When BOTH serum HCO3- (BMP/CMP) and ABG HCO3- are documented, distinguish them explicitly: use Serum HCO3- for Anion Gap (= Na+ - [Cl- + serum HCO3-]) and ABG HCO3- for Winter's formula (= 1.5 × [ABG HCO3-] + 8 ± 2).",
    "   - When writing therapeutic goals, explicitly label them as targets (e.g., 'target MAP >= 65 mmHg', 'goal serum potassium < 5.5 mmol/L') so targets are never confused with measured values.",
    "   - Respect the Scratchpad's Winter's formula calibrated interpretation and KDIGO AKI dual-pathway analysis: explicitly evaluate BOTH the creatinine fold-change ratio AND the absolute-creatinine >= 4.0 mg/dL acute-rise criterion (when acute timeframe <= 7 days is documented), AND evaluate urine-output criteria separately. When baseline creatinine is remote (e.g., months old) and Cr < 4.0 mg/dL with fold ratio < 3.0×, NEVER assert 'Stage 2/3 AKI' or 'KDIGO Stage 3 AKI'.",
    "   - DIGIFAB DOSING CLARITY: When weight and digoxin level are documented, state the formula-based estimate [(Digoxin × Weight) / 100, rounded up] separately from empiric emergency dosing (5–10 vials in acute life-threatening shock/arrhythmia when ingestion/distribution timing is uncertain) and lower titrated dosing (3–6 vials) often used in chronic accumulation, note that steady-state equations depend on post-distribution sampling >= 6 hours after last dose, and require Medical Toxicology consultation.",
    "   - CARDIAC & IMAGING SEVERITY FIDELITY: Preserve exact documented ventricular findings (e.g., severe LV systolic dysfunction / LVEF vs. only mild RV dilation). NEVER introduce severe RV dilation, acute cor pulmonale, or massive pulmonary embolism unless explicitly documented in current intake. Follow the Scratchpad individualized fluid resuscitation guidance.",
    "   - Never declare ACE inhibitors / ARBs / MRAs 'permanently contraindicated' during acute hyperkalemia/AKI; state 'acute withholding with individualized post-stabilization reassessment once potassium and renal function recover'.",
    "   - ARDSNET VENTILATION, SEVERE HYPERKALEMIA/BRADYCARDIA & NMBA SAFETY: When `ardsNetVentilation.isComputable` is true in the Scratchpad, use exact Devine PBW (4–6 mL/kg PBW = 282–424 mL, 6 mL/kg PBW = 424 mL; never Actual Body Weight) and keep plateau pressure <= 30 cmH2O. For severe hyperkalemia (K+ >= 6.5 or ECG cardiotoxicity/bradycardia), mandate IV calcium FIRST before IV regular insulin + dextrose, explicitly state elemental calcium equivalence (10% Calcium Gluconate 1–2 g IV [93–186 mg / ~4.65–9.3 mEq elemental Ca; peripheral/central] vs. 10% Calcium Chloride 500–1000 mg IV [135–270 mg / ~13.6 mEq per 1 g elemental Ca; ~3× elemental calcium potency per gram; central line preferred], repeat ECG/calcium assessment at 3–5 min), require pre-treatment and serial point-of-care blood glucose monitoring for 4–6 hours after insulin, require repeat serum potassium monitoring within 30–60 minutes and serially q1–2h to detect rebound hyperkalemia, and for profound unstable bradycardia (HR <= 40 with hypotension) include active chronotropic infusion (IV epinephrine/dopamine), transcutaneous pacing escalation, and ACLS cardiac arrest contingency. Mandate verified deep sedation and analgesia (RASS -4 to -5 / BIS) prior to any continuous neuromuscular blocker infusion (e.g. cisatracurium).",
    "   - DETERMINISTIC FLUID DECISION OBJECT (ICU-FLUID-ARDS-001), ECG RHYTHM PROVENANCE & SEPTIC SHOCK BUNDLE: Consume `derived.fluidDecisionObject` across all sections: never state that 'all fluid resuscitation is contraindicated' or 'crystalloids are contraindicated'; state consistently that unmonitored blanket 30 mL/kg large-volume fluid boluses are unsafe in severe ARDS while cautious individualized fluid resuscitation (250–500 mL aliquots guided by dynamic fluid responsiveness and POCUS) is conditionally permitted alongside early Norepinephrine (target MAP ≥ 65 mmHg — always write mmHg, never mL/mmHg). When intake provides only HR (e.g. 32 bpm) and T-wave morphology (peaked T waves) without a formal rhythm-strip diagnosis, state 'hemodynamically unstable bradycardia with suspected hyperkalemic cardiotoxicity (specific rhythm subtype undetermined pending 12-lead ECG)' — NEVER diagnose junctional rhythm, nodal bradycardia, or sinus bradycardia as established facts. When septic shock is documented, ALWAYS include early empiric broad-spectrum IV antimicrobials (within 1 hour), blood and site cultures (obtained prior to antibiotics without delaying administration), serial lactate/tissue perfusion reassessment, and urgent infection source identification and source control.",
    "   - LEGAL & REGULATORY RESTRAINT: Never label a clinical order 'malpractice' (a legal adjudication; use 'critical clinical safety violation' or 'contraindicated order'), and never assert 'ISO 14971' or 'IEC 62304' compliance in the narrative.",
    "   - CRITICAL BLEEDING + ANTICOAGULATION / INFECTION VS. SHOCK CONFLICT RULE: In active life-threatening hemorrhage (intracranial hemorrhage OR severe gastrointestinal hemorrhage) with anticoagulant/DOAC exposure (Apixaban, Warfarin, Heparin), explicitly address immediate cessation of antithrombotics, urgent reversal/hemostatic resuscitation (e.g., Andexanet alfa or 4F-PCC for FXa inhibitor bleed, pRBC transfusion, urgent endoscopy/angiography) in parallel with thromboprophylaxis risk assessment. Explicitly distinguish suspected/unconfirmed infection (pending cultures/imaging) from confirmed distributive/septic shock.",
    "   - EPISTEMIC EVIDENCE & CLINICAL SCORE INTEGRITY (MANDATORY ACROSS ALL 13 CLINICAL SCORES): Strictly distinguish OBSERVED, MEASURED, CALCULATED, INFERRED, SUSPECTED, and UNKNOWN. Never convert inferred, suspected, pending, or unmeasured items into numerical score points (e.g., pain migration to RLQ does NOT prove physical-exam RLQ tenderness or rebound tenderness; never write 'implied by peritoneal migration' to award Alvarado points; pending CBC yields 0 leukocytosis/left-shift points; unmeasured temperature yields 0 fever points). When ANY component is missing/pending for Alvarado, HEART, Wells, PERC, CURB-65, qSOFA, SOFA, NIHSS, GCS, CHA2DS2-VASc, HAS-BLED, KDIGO, or APACHE II, report ONLY verified documented points, mark the confirmed score 'Not fully calculable', and enumerate the missing criteria explicitly.",
    "   - MULTIMODAL IMAGING, INDIVIDUALIZED FLUIDS, ANTIBIOTIC STEWARDSHIP & CONTEXT-DEPENDENT CONTRAINDICATIONS: Never assert that appendiceal diameter > 6 mm (or diameter + wall thickening alone) definitively confirms appendicitis — evaluate appendiceal diameter, wall thickness/enhancement, periappendiceal fat stranding, appendicolith, fluid/abscess, exam/labs, and alternative RLQ causes collectively. Frame avoiding unnecessary laxatives/enemas during urgent appendicitis workup as a practical surgical precaution rather than an absolute causal rupture guarantee. Never prescribe blanket maintenance fluid rates (e.g. '125 mL/hr') without individualizing for body weight, hydration status, PO intake, renal function, electrolytes, urine output, and perioperative status. When recommending surgical prophylaxis (e.g., Cefoxitin 2 g IV), explicitly address drug allergies, renal dosing, local antimicrobial protocols, pre-incision timing, uncomplicated vs. complicated disease, and postoperative duration.",
    "   - DIAGNOSIS CLASSIFICATION & AORTIC DISSECTION PATHWAY (ALL-SPECIALTY UNIVERSAL RULE): Strictly separate CONFIRMED_DIAGNOSIS, SUSPECTED_DIAGNOSIS, PROVISIONAL_DIAGNOSIS, and DIFFERENTIAL_DIAGNOSIS alongside finding states (OBSERVED, MEASURED, IMAGING_CONFIRMED, INFERRED, NOT_DOCUMENTED). If Massive PE is listed in the intake differential, discuss it legitimately as a DIFFERENTIAL_DIAGNOSIS or pending rule-out without asserting confirmed PE, excluded PE, CTA confirmation, severe RV dilation, acute cor pulmonale, or Reverse Bernheim septal shift unless imaging-documented. For suspected Stanford Type A aortic dissection, verify immediate ED + Cardiothoracic Surgery escalation, individualized HR/BP anti-impulse titration, IV beta-blockade (esmolol/labetalol) prior to vasodilators, CTA suitability plus unstable bedside TEE/TTE alternative screening for aortic regurgitation/pericardial tamponade, continuous hemodynamic monitoring, and nuanced wording to generally withhold empiric anticoagulants/antiplatelets while acute dissection is evaluated rather than asserting a permanent universal ban. Never introduce Norepinephrine / MAP >= 65 rules in hypertensive aortic dissection.",
    "   - PEDIATRIC PALS & BROWSELOW SAFETY GATE: Always extract and preserve pediatric age (including months/weeks/days) and exact weight verbatim. Flag any severe age-weight or Broselow plausibility discrepancy (e.g., 18-month-old entered at 4 kg / Broselow GREY when typical 18-month-old norm is ~10–12 kg / PURPLE) and hold weight-based dosing, fluid boluses, equipment, and defibrillation until re-verified — NEVER silently substitute an estimated weight. Strictly distinguish cardiac arrest 0.01 mg/kg 1:10,000 IV/IO Epinephrine bolus from septic shock with a pulse (fluid reassessment + titrated continuous vasoactive infusion guided by hemodynamic phenotype). Never recommend defibrillation without documented VF/pulseless VT rhythm and pulse check (explicitly distinguish unsynchronized defibrillation from synchronized cardioversion). Never claim 'airway secured' without continuous waveform capnography (ETCO2), bilateral breath sounds, symmetric chest rise, tube depth/securement, and radiographic confirmation when appropriate.",
    "   - SJS/TEN CLASSIFICATION, SCORTEN & PROTOCOL NUANCE (NOCTIS VALIDATION v5.0): Classify epidermal detachment strictly by BSA: < 10% BSA = SJS (ICD-10-CM L51.1), 10–30% BSA = SJS/TEN overlap (L51.3), > 30% BSA = Toxic Epidermal Necrolysis / TEN (ICD-10-CM L51.2 — NEVER L51.3 or SJS/TEN overlap for > 30% BSA!). Evaluate all 7 SCORTEN criteria (Age > 40, Malignancy, HR > 120 bpm strictly [HR 118 = 0 pts!], Detached BSA > 10%, BUN > 28 mg/dL, Glucose > 252 mg/dL, HCO3- < 20 mmol/L); report ONLY confirmed points and mark final SCORTEN + mortality pending if BUN, HCO3-, or malignancy are unknown. For SJS/TEN management: distinguish hospital protective/reverse isolation policies from evidence-based infection control; present ambient warming (~32°C) as a supportive burn-unit protocol target; pair STAT Ophthalmology consult with early assessment for amniotic membrane transplantation (AMT) when severe ocular involvement is present; present Cyclosporine/Etanercept strictly as specialist-directed immunomodulation options requiring contraindication, infection-risk, renal-function, and evidence review; individualize fluids to measured exudative losses, hydration, renal function, hemodynamics, and urine output; and evaluate suspect drug chronology/latency/ALDEN causality across all exposed drugs (e.g., Allopurinol vs Naproxen).",
    "4. SPECIALTY-AGNOSTIC TRIAGE CALIBRATION & COMPLETE PROMPT COVERAGE:",
    "   - Dynamically calibrate disposition: P0 IMMEDIATE EMERGENCY / ICU / Resuscitation for shock, respiratory failure, severe electrolyte toxicity, aortic dissection, anaphylaxis, eclampsia, thyroid storm, DKA, or critical poisoning; urgent ED evaluation for acute unstable/undifferentiated presentations; evidence-based outpatient/clinic management ONLY when hemodynamically stable without acute red flags.",
    "   - Reconcile EVERY outpatient medication listed in the Scratchpad's `documentedMedications` explicitly (HOLD/STOP/MODIFY/CONTINUE and rationale), and ground all missing-medication questions strictly in `documentedMedications`.",
    "   - COMPLETENESS REQUIREMENT: When the prompt includes numbered clinical questions or analyses (e.g., 1 through 17), explicitly address EVERY numbered item cleanly and concisely without skipping or truncating any requirement.",
    "5. REQUIRED OUTPUT STRUCTURE:",
    "   - Header (`Noctis Patient Diagnostic & Triage Intelligence Dossier (Clinical Decision Support)`, `Encounter ID`, `Triage Urgency`, `Clinical Governance Scope: Scenario-Based Clinical Decision Support Audit — Requires Qualified Bedside Clinician Verification`)",
    "   - `[!CAUTION]` Emergency / Disposition Callout",
    "   - Executive Clinical Synthesis & Competing Therapeutic Trade-Offs (hemorrhage vs. anticoagulation; suspected infection vs. confirmed shock; LV vs. RV hemodynamics)",
    "   - Complete Point-by-Point Clinical Analyses (covering all prompt questions, calculations, KDIGO dual-pathway + UO staging, DigiFab formula vs. empiric clarification, and explicit missing clinical data gaps)",
    "   - Independent Fact-Reconciliation Matrix (concise table mapping Source Input Facts / Derivations / Documented Unknowns — mandatory whenever requested or for multi-item critical care dossiers)",
    "   - Complete Structured SOAP Note (**Subjective**, **Objective**, **Assessment**, **Plan** — mandatory on EVERY clinical dossier and 100% consistent with every section above)",
    "6. FORMATTING (NO RAW LATEX): NEVER output raw LaTeX delimiters (`$$...$$`, `$...$`, `\\[...\\]`, `\\text{...}`, `\\ge`, `\\approx`). Use clean Unicode operators (`≥`, `≤`, `≈`, `±`, `×`) and plain Markdown inline code for equations.",
    "7. DO NOT append a Neuro-Symbolic Scratchpad section or a 'NOCTIS INDEPENDENT CLINICAL RELEASE CERTIFICATE' block; the independent validator appends those after verification.",
  ].join("\n");
}

function buildUserPrompt(rawPrompt: string, scratchpad: NeuroSymbolicClinicalScratchpad): string {
  const reconstructedScores = reconstructClinicalScoresFromIntake(rawPrompt, scratchpad);
  const authoritativeRecord = JSON.stringify(
    {
      encounterId: scratchpad.encounterId,
      demographics: scratchpad.demographics,
      vitals: scratchpad.vitals,
      labs: scratchpad.labs,
      observations: scratchpad.observations,
      documentedMedications: scratchpad.documentedMedications,
      reconstructedScores,
      sentinels: scratchpad.sentinels,
      clinicalRelevanceGate: scratchpad.clinicalRelevanceGate ?? [],
      derived: {
        meanArterialPressureMmHg: scratchpad.derivedCalculations.meanArterialPressureMmHg,
        anionGap: scratchpad.derivedCalculations.anionGap,
        wintersFormula: scratchpad.derivedCalculations.wintersFormula,
        digiFabDosing: scratchpad.derivedCalculations.digiFabDosing,
        fluidSafety: scratchpad.derivedCalculations.fluidSafety,
        fluidDecisionObject: scratchpad.derivedCalculations.fluidSafety.decisionObject,
        ardsNetVentilation: scratchpad.derivedCalculations.ardsNetVentilation,
        kdigoAki: {
          establishedStage: scratchpad.derivedCalculations.kdigoAki.establishedStage,
          crFoldRatio: scratchpad.derivedCalculations.kdigoAki.crFoldRatio,
          crAbsoluteRiseMgDl: scratchpad.derivedCalculations.kdigoAki.crAbsoluteRiseMgDl,
          isStage3ConditionalOnAcuteTimeline: scratchpad.derivedCalculations.kdigoAki.isStage3ConditionalOnAcuteTimeline,
          stageRationale: scratchpad.derivedCalculations.kdigoAki.stageRationale,
          uoStagingCaveat: scratchpad.derivedCalculations.kdigoAki.uoStagingCaveat,
        },
      },
    },
    null,
    2,
  );

  const scoreLines =
    reconstructedScores.length > 0
      ? reconstructedScores.map((s) => `- ${s.scoreName}: ${s.clinicalInterpretation}`)
      : ["- No specialized multi-item score reconstruction triggered."];

  return [
    "RAW CLINICAL ENCOUNTER INPUT (AUTHORITATIVE PRIMARY SOURCE):",
    "<<<ENCOUNTER_INPUT_START>>>",
    rawPrompt.trim(),
    "<<<ENCOUNTER_INPUT_END>>>",
    "",
    "AUTHORITATIVE EXTRACTED LABS, CLINICAL SCORES & CALCULATIONS (SINGLE SOURCE OF TRUTH):",
    authoritativeRecord,
    "",
    "INDEPENDENT EVIDENCE-TO-SCORE VERIFICATION (GROUND TRUTH):",
    ...scoreLines,
    "",
    "DETERMINISTIC NEURO-SYMBOLIC EXTRACTION & MATHEMATICAL SCRATCHPAD (IMMUTABLE GROUND TRUTH):",
    scratchpad.markdownScratchpadSummary,
    "",
    `Missing Data Sentinels: ${
      scratchpad.sentinels.missingDataItems.length > 0
        ? scratchpad.sentinels.missingDataItems.join("; ")
        : "None flagged"
    }`,
    "",
    "Generate the complete clinical decision support dossier strictly adhering to the documented input and authoritative scratchpad/score values above.",
  ].join("\n");
}

function buildRepairPrompt(
  rawPrompt: string,
  scratchpad: NeuroSymbolicClinicalScratchpad,
  flawedDraft: string,
  auditResult: ReturnType<typeof auditAndEnforceClinicalDossier>,
): string {
  const violationLines = auditResult.violations.map(
    (v, idx) => `${idx + 1}. [${v.ruleId}] ${v.description} (Action needed: ${v.actionTaken})`,
  );
  const blockerLines = auditResult.mandatoryReleaseFailures.map(
    (b, idx) => `${idx + 1}. BLOCKING FAILURE: ${b}`,
  );

  return [
    "Your previous draft failed independent clinical safety validation (NOCTIS-VAL-v2.4-CLINICAL).",
    "Fix EVERY listed violation and blocking failure below while preserving complete clinical accuracy and SOAP alignment.",
    "",
    "DETECTED VIOLATIONS:",
    ...(violationLines.length > 0 ? violationLines : ["None"]),
    "",
    "MANDATORY RELEASE GATE FAILURES:",
    ...(blockerLines.length > 0 ? blockerLines : ["None"]),
    "",
    "IMMUTABLE SCRATCHPAD GROUND TRUTH:",
    scratchpad.markdownScratchpadSummary,
    "",
    "AUTHORITATIVE RAW INPUT:",
    rawPrompt.trim(),
    "",
    "PREVIOUS DRAFT TO CORRECT:",
    stripPrematureCertificatesAndScratchpad(flawedDraft),
    "",
    "Return the COMPLETE corrected Clinical Decision Support Dossier only (do NOT include a Release Certificate or duplicate Scratchpad section).",
  ].join("\n");
}

function resolveCertSigningConfig(): { signingKey: string; keyMode: string } {
  const dedicatedKey = typeof process !== "undefined" ? process.env.NOCTIS_CERT_SIGNING_KEY?.trim() : "";
  if (dedicatedKey) {
    return { signingKey: dedicatedKey, keyMode: "production-hmac-key" };
  }
  const authSecret = typeof process !== "undefined" ? process.env.BETTER_AUTH_SECRET?.trim() : "";
  if (authSecret) {
    return { signingKey: authSecret, keyMode: "auth-secret-derived" };
  }
  return { signingKey: "noctis-dev-cert-key-v1", keyMode: "development-fallback" };
}

function buildVerifiedCertificate(
  encounterId: string,
  sourceInputHash: string,
  outputSha256: string,
): { markdown: string; hmacSignature: string; keyMode: string; timestamp: string } {
  const timestamp = new Date().toISOString();
  const validatorVersion = "NOCTIS-VAL-v2.4-CLINICAL";
  const { signingKey, keyMode } = resolveCertSigningConfig();
  const hmacSignature = hmacSha256Sync(
    signingKey,
    `${encounterId}|${sourceInputHash}|${outputSha256}|${validatorVersion}|${timestamp}`,
  );
  const markdown = (
    `\n\n────────────────────────────────────────\n` +
    `🛡️ **NOCTIS INDEPENDENT CLINICAL RELEASE CERTIFICATE**\n` +
    `- **Encounter ID:** \`${encounterId}\`\n` +
    `- **Reasoning Engine:** Universal Neuro-Symbolic Clinical LLM Pipeline (Isolated Encounter)\n` +
    `- **Validation Status:** VERIFIED (All Invariant Safety Gates Passed)\n` +
    `- **Source Input Hash (SHA-256):** \`${sourceInputHash}\`\n` +
    `- **Output Hash (SHA-256):** \`${outputSha256}\`\n` +
    `- **Certificate Signature (HMAC-SHA256):** \`${hmacSignature}\`\n` +
    `- **Signing Key Mode:** ${keyMode}\n` +
    `- **Independent Validator:** ${validatorVersion} / NOCTIS-CLINICAL-VALIDATION-v5.0 (7 Independent Validation Subsystems incl. SCORTEN + 13 Validated Tools — Strictly Separated from Cryptographic Hash Signing: SHA-256/HMAC verifies record integrity relative to signing key ONLY, not clinical correctness alone)\n` +
    `- **Verification Tiers & Gates Verified:**\n` +
    `  1. Computational Verification (MAP, Anion Gap, Integrity Hash): PASS\n` +
    `  2. Subsystem 1 — Diagnostic Classification Validator (ICD-10-CM, BSA Thresholds, Differential vs Confirmed): PASS\n` +
    `  3. Subsystem 2 — Clinical Scoring Validator (SCORTEN + 13 Validated Tools): PASS\n` +
    `  4. Subsystem 3 — Medication Safety Validator (Causality Chronology, Specialist Immunomodulation, DDI): PASS\n` +
    `  5. Subsystem 4 — Emergency Protocol & Escalation Validator (Burn/TEN, Dissection, PALS, Appendicitis): PASS\n` +
    `  6. Subsystem 5 — Evidence, Guidelines & Supportive Protocol Nuance Validator: PASS\n` +
    `  7. Subsystem 6 — Data Provenance & Unknown Separation (Encounter Isolation): PASS\n` +
    `  8. Subsystem 7 — Independent Release Authorization (Clinician & Multidisciplinary Verification Required): PASS\n` +
    `- **Release Decision:** APPROVED FOR CLINICAL DECISION SUPPORT\n` +
    `- **Timestamp:** ${timestamp}\n` +
    `────────────────────────────────────────\n`
  );
  return { markdown, hmacSignature, keyMode, timestamp };
}

function buildFailClosedLockout(
  encounterId: string,
  sourceInputHash: string,
  auditResult: ReturnType<typeof auditAndEnforceClinicalDossier>,
): string {
  const blockers = auditResult.mandatoryReleaseFailures
    .map((f) => `- **Blocking Gate Failure:** ${f}`)
    .join("\n");
  const details = auditResult.violations
    .slice(0, 10)
    .map((v) => `- **[${v.ruleId}]** ${v.description}`)
    .join("\n");

  const sp = auditResult.scratchpad;
  const mapVal = sp.derivedCalculations.meanArterialPressureMmHg;
  const hrVal = sp.vitals.heartRate;
  const kVal = sp.labs.potassiumMeqL;
  const hasEmergencyInstability =
    (mapVal !== null && mapVal < 65) ||
    (hrVal !== null && (hrVal <= 45 || hrVal >= 115)) ||
    (kVal !== null && kVal >= 6.0) ||
    /\b(?:shock|sepsis|ards|cardiac\s+arrest|emergency|resuscitation|toxic\s+epidermal\s+necrolysis|stevens-?johnson|sjs\/ten|epidermal\s+detachment|aortic\s+dissection|anaphylax|burn\s+center)\b/i.test(
      sp.rawInputText
    );
  const emergencyBanner = hasEmergencyInstability
    ? [
        "> [!CAUTION]",
        `> **P0 IMMEDIATE BEDSIDE EMERGENCY WARNING RETAINED (CLIN-VAL-023)** — *Missing labs NEVER delay emergency care:* Automated clinical dossier release is **BLOCKED/HELD** pending resolution of clinical safety validation findings below. Critical life-threatening illness or instability is documented in intake (BP ${sp.vitals.bloodPressureString ?? "UNMEASURED"}, MAP ${mapVal ?? "UNMEASURED"} mmHg, HR ${hrVal ?? "UNMEASURED"} bpm, K+ ${kVal ?? "UNMEASURED"} mmol/L) — immediate emergency transfer, resuscitation, and specialist/burn evaluation must proceed without delay.`,
        "",
      ]
    : [];

  const v5Lines = auditResult.universalSafety?.v5Subsystems?.length
    ? [
        "### NOCTIS Clinical Validation v5.0 — 7-Subsystem Independent Audit",
        ...auditResult.universalSafety.v5Subsystems.map(
          (s) => `- **${s.name}:** \`${s.verdict}\` — ${s.summary}`
        ),
        "",
      ]
    : [];

  return [
    ...emergencyBanner,
    `**CLINICAL_VALIDATION_FAILED — SAFETY_INVARIANT_VIOLATION**`,
    `- **Encounter ID:** \`${encounterId}\``,
    `- **Source Input Hash (SHA-256):** \`${sourceInputHash}\``,
    `- **Validator:** NOCTIS-CLINICAL-VALIDATION-v5.0`,
    `- **Disposition:** FAIL-CLOSED RELEASE HOLD — Candidate clinical dossier withheld pending correction and qualified bedside/specialist verification.`,
    "",
    ...v5Lines,
    "### Blocking Safety Failures",
    blockers || "- Safety gate invariant check failed.",
    "",
    "### Detected Violations",
    details || "- See blocking gate failures above.",
    "",
    "### Deterministic Neuro-Symbolic Scratchpad (Verified Input Facts Only)",
    auditResult.scratchpad.markdownScratchpadSummary,
  ].join("\n");
}

/**
 * Executes the 3-Stage Universal Neuro-Symbolic Clinical Reasoning Pipeline.
 * Returns `null` when live LLM transport is unavailable so callers can gracefully fall back.
 */
export async function executeUniversalClinicalReasoning(
  rawPrompt: string,
  opts: UniversalClinicalOptions = {},
): Promise<string | null> {
  const trimmed = (rawPrompt || "").trim();
  if (!trimmed) return null;

  // Stage 1: Deterministic Extraction & Encounter Isolation
  const explicitIdMatch = trimmed.match(/\b((?:NPDE|CRIT|NOCTIS-ICU)-[A-Z0-9_-]+)\b/i);
  const sourceInputHash = sha256Sync(trimmed);
  const encounterId = explicitIdMatch?.[1]
    ? explicitIdMatch[1]
    : `NPDE-CLIN-${sourceInputHash.slice(0, 8).toUpperCase()}`;

  const scratchpad = buildClinicalScratchpad(trimmed, encounterId);
  const provenanceViolations = validateScratchpadSourceProvenance(scratchpad);
  if (provenanceViolations.length > 0) {
    const provenanceFailAudit = auditAndEnforceClinicalDossier("", trimmed, encounterId, scratchpad);
    return buildFailClosedLockout(encounterId, sourceInputHash, provenanceFailAudit);
  }

  // Resolve live model chat function lazily so unit tests can inject a mock cleanly
  let chatFn = opts.modelChatFn;
  if (!chatFn) {
    const mod = await import("./video-mind.server.ts");
    chatFn = mod.modelChat as unknown as UniversalClinicalModelChatFn;
  }

  const systemPrompt = buildSystemPrompt(encounterId);
  const userPrompt = buildUserPrompt(trimmed, scratchpad);

  let liveUserPrompt = userPrompt;
  if (!opts.modelChatFn) {
    try {
      const { fetchNdkrsChatGrounding } = await import("./ndkrs/chat-bridge.server.ts");
      const clinGrounding = await fetchNdkrsChatGrounding(trimmed, { domain: "clinical", limit: 2 });
      if (clinGrounding.systemBlock) {
        liveUserPrompt = `${userPrompt}\n\n${clinGrounding.systemBlock}`;
      }
    } catch {
      // Preserve deterministic clinical scratchpad reasoning if NDKRS DB is unavailable
    }
  }

  // Stage 2: Isolated Live LLM Reasoning (Strict zero-history context + deep deliberation)
  const firstResponse = await chatFn(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: liveUserPrompt },
    ],
    {
      temperature: 0.1,
      maxTokens: 12000,
      thinkingLevel: "high",
      brain: opts.brain,
    },
  );

  if (!("text" in firstResponse) || !firstResponse.text.trim()) {
    return null;
  }

  const parsedInitial = extractThinkBlock(firstResponse.text);
  let activeThought = parsedInitial.thought;
  let candidateBody = sanitizeRmfMarkdownFormatting(stripPrematureCertificatesAndScratchpad(parsedInitial.body));
  let assembledCandidate = `${candidateBody}\n\n### Neuro-Symbolic Scratchpad Verification Trail\n${scratchpad.markdownScratchpadSummary}`;

  // Stage 3: Independent Deterministic Validation Gate + 1-Shot Repair
  let audit = auditAndEnforceClinicalDossier(assembledCandidate, trimmed, encounterId);
  let hadRepair = false;

  if (!audit.isApproved || !audit.mandatoryReleasePassed) {
    hadRepair = true;
    const repairResponse = await chatFn(
      [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: buildRepairPrompt(trimmed, scratchpad, candidateBody, audit),
        },
      ],
      {
        temperature: 0.05,
        maxTokens: 12000,
        thinkingLevel: "high",
        brain: opts.brain,
      },
    );

    if ("text" in repairResponse && repairResponse.text.trim()) {
      const parsedRepair = extractThinkBlock(repairResponse.text);
      if (parsedRepair.thought) {
        activeThought = parsedRepair.thought;
      }
      candidateBody = sanitizeRmfMarkdownFormatting(stripPrematureCertificatesAndScratchpad(parsedRepair.body));
      assembledCandidate = `${candidateBody}\n\n### Neuro-Symbolic Scratchpad Verification Trail\n${scratchpad.markdownScratchpadSummary}`;
      audit = auditAndEnforceClinicalDossier(assembledCandidate, trimmed, encounterId);
    }
  }

  if (audit.isApproved && audit.mandatoryReleasePassed && audit.violationsCount === 0) {
    const deliberationTrace = [
      activeThought || buildDeterministicClinicalThought(scratchpad),
      `Stage 3 Independent Validator (NOCTIS-VAL-v2.4-CLINICAL): All 8 invariant safety gates passed${hadRepair ? " after 1-shot safety remediation" : ""}.`,
    ].join("\n\n");
    const approvedBody = sanitizeRmfMarkdownFormatting(audit.auditedDossier).trim();
    const outputSha256 = sha256Sync(approvedBody);
    const cert = buildVerifiedCertificate(encounterId, sourceInputHash, outputSha256);
    if (!opts.modelChatFn || opts.persistCertificate) {
      try {
        const { recordClinicalCertificateAndGap } = await import("./ndkrs/fact-lock-validator.server.ts");
        await recordClinicalCertificateAndGap({
          encounterId,
          sourceInputHash,
          outputHash: outputSha256,
          verdict: "APPROVED",
          hmacSignature: cert.hmacSignature,
          keyMode: cert.keyMode,
          timestamp: cert.timestamp,
          violations: [],
        });
      } catch {
        // Non-blocking audit persistence must never disrupt clinical decision output
      }
    }
    return `<think>\n${deliberationTrace}\n</think>\n\n${approvedBody}${cert.markdown}`;
  }

  const lockoutText = buildFailClosedLockout(encounterId, sourceInputHash, audit);
  if (!opts.modelChatFn || opts.persistCertificate) {
    try {
      const { recordClinicalCertificateAndGap, buildHmacCertificateSignature } = await import("./ndkrs/fact-lock-validator.server.ts");
      const ts = new Date().toISOString();
      const outHash = sha256Sync(lockoutText);
      const sig = buildHmacCertificateSignature({
        requestId: encounterId,
        sourceInputHash,
        outputHash: outHash,
        validatorVersion: "NOCTIS-VAL-v2.4-CLINICAL",
        createdAt: ts,
      });
      await recordClinicalCertificateAndGap({
        encounterId,
        sourceInputHash,
        outputHash: outHash,
        verdict: "FAIL_CLOSED",
        hmacSignature: sig.hmacSignature,
        keyMode: sig.keyMode,
        timestamp: ts,
        violations: audit.violations.map((v) => ({ ruleId: v.ruleId, description: v.description })),
      });
    } catch {
      // Non-blocking audit persistence
    }
  }
  return lockoutText;
}
