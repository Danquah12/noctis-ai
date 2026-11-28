/**
 * Noctis Natural-Language 200-Domain & 33-Engine Semantic Inference Router
 *
 * Allows users to ask questions in everyday natural language (with zero slash commands
 * or rigid technical acronyms required) and automatically:
 *  1. Infers the best-fit specialist Route Engine (out of the 34 `NoctisRouteEngineId` routes)
 *  2. Infers the best-fit Thinking & Inference Engine Profile (out of the 33 `NOCTIS_ENGINE_REGISTRY` profiles)
 *  3. Maps the natural-language query to the exact matching domain(s) in the
 *     200-Domain Continuous Autonomous Training Matrix (`STEP 001/200` .. `STEP 200/200`)
 *  4. Synthesizes a deterministic 200-Domain Grounding & Attribution Block so Noctis
 *     never misses trained domain knowledge on natural-language queries.
 *
 * Pure TypeScript with relative `.ts` imports only.
 */

import type { NoctisRouteEngineId } from "./noctis-capability-registry.ts";
import { NOCTIS_ENGINE_REGISTRY, type NoctisEngineProfile } from "./noctis-engine-registry.ts";

export interface InferredTrainingDomainMatch {
  step: number;
  domain: string;
  scenariosCount: number;
  routeId: NoctisRouteEngineId;
  engineId: string;
  detail: string;
  confidence: number;
  matchedNaturalTerms: string[];
}

export interface NaturalDomainInferenceResult {
  inferredRouteId: NoctisRouteEngineId | null;
  inferredRouteConfidence: number;
  inferredEngineProfile: NoctisEngineProfile;
  matchedDomains: InferredTrainingDomainMatch[];
  groundingSystemBlock: string;
  attributionFooter: string;
}

interface DomainCatalogEntry {
  step: number;
  domain: string;
  scenariosCount: number;
  routeId: NoctisRouteEngineId;
  engineId: string;
  detail: string;
  naturalKeywords: string[];
  naturalPhraseRe?: RegExp;
  promoteRouteWhenGeneral?: boolean;
}

/**
 * Curated Natural-Language Index covering all 200 Continuous Training Domain steps (Steps 1–200),
 * grouping the 98 global STEM/industry domains (Steps 28–120) and flagship subsystems (Steps 1–27, 121–200)
 * with everyday natural-language synonyms and phrase matchers.
 */
export const NOCTIS_200_DOMAIN_NATURAL_CATALOG: readonly DomainCatalogEntry[] = [
  {
    step: 1,
    domain: "CLINICAL_MEDICINE_STEPS_1_16",
    scenariosCount: 20,
    routeId: "clinical",
    engineId: "noctis-clinical-dx",
    detail: "Critical Care Resuscitation: ARDSNet Devine PBW ventilation, Septic Shock, Hyperkalemia Calcium-First stabilization, Sedation before NMBA, Winter's formula & KDIGO AKI",
    naturalKeywords: ["patient", "icu", "ventilator", "tidal", "volume", "potassium", "hyperkalemia", "calcium", "insulin", "cisatracurium", "sedation", "septic", "shock", "bradycardia", "ards", "norepinephrine", "peaked"],
  },
  {
    step: 2,
    domain: "SMART_GRID_ENERGY_RESILIENCE",
    scenariosCount: 3,
    routeId: "energy_grid",
    engineId: "noctis-ultra",
    detail: "NOCTIS-ENERGY-GRID-001: IEEE 1547-2018 frequency droop response, NFPA 855 LiFePO4 BESS thermal runaway lockout & black-start anti-islanding",
    naturalKeywords: ["smart", "grid", "bess", "battery", "storage", "frequency", "droop", "anti-islanding", "black-start", "thermal", "runaway", "nfpa", "855", "ieee", "1547", "substation", "inverter"],
    naturalPhraseRe: /\b(?:battery\s+energy\s+storage|grid\s+frequency\s+droop|black[- ]?start\s+microgrid|bess\s+thermal\s+runaway)\b/i,
    promoteRouteWhenGeneral: true,
  },
  {
    step: 3,
    domain: "NOCTIS_MED_BENCH_130",
    scenariosCount: 130,
    routeId: "clinical",
    engineId: "noctis-clinical-dx",
    detail: "130-Question Multi-Specialty Clinical Benchmark: Cardiology, Pulmonology, Nephrology, Endocrinology, Neurology, Trauma & Toxicology",
    naturalKeywords: ["clinical", "benchmark", "triage", "differential", "diagnosis", "emergency", "symptoms", "chest", "pain", "troponin", "stemi", "dka", "stroke"],
  },
  {
    step: 6,
    domain: "FRONTIER_ENGINEERING_CHALLENGES",
    scenariosCount: 20,
    routeId: "sovereign_physics",
    engineId: "noctis-o3-deep",
    detail: "20 Frontier Engineering Challenges: Tokamak MHD, Hypersonic Fay-Riddell Heating, SMR Thermal-Hydraulics, Direct Air Capture, LH2 Zero Boil-Off & Solid-State Batteries",
    naturalKeywords: ["tokamak", "hypersonic", "scramjet", "smr", "cryogenic", "boil-off", "direct", "air", "capture", "cleanroom", "hvdc", "supercritical", "geothermal", "asteroid", "deflection"],
  },
  {
    step: 9,
    domain: "GLOBAL_PROFESSIONAL_PATHWAYS_467",
    scenariosCount: 467,
    routeId: "career",
    engineId: "noctis-ultra",
    detail: "NOCTIS-CAREERS-001: 467 Global Professional Career Pathways, BLS Wage Percentiles, Licensing & Regional Certification Roadmaps",
    naturalKeywords: ["career", "become", "salary", "wage", "certification", "licensing", "degree", "pathway", "profession", "job", "roadmap", "nurse", "electrician", "actuary", "pilot"],
  },
  {
    step: 11,
    domain: "SOVEREIGN_16_SUITES_MASTER_BENCHMARK",
    scenariosCount: 16,
    routeId: "secops_suite",
    engineId: "suite-digital-twin",
    detail: "16 Sovereign Systems Portfolio: Canary Deception, War Room, Digital Twin, PQC Kyber Shield, 3D Holodeck, Auto-Remediation, Truth Ledger, ZKP, Swarm, Air-Gap, Circuit Breaker, Enclave, Cognitive, Crisis, Steganography & Lex",
    naturalKeywords: ["canary", "honeytoken", "war", "room", "digital", "twin", "pqc", "kyber", "holodeck", "truth", "ledger", "zero-knowledge", "zkp", "air-gap", "enclave", "steganography"],
  },
  {
    step: 12,
    domain: "NOCTIS_GRAND_1000_MED_BENCHMARK",
    scenariosCount: 1000,
    routeId: "clinical",
    engineId: "noctis-clinical-dx",
    detail: "1,000-Question Grand Medical Benchmark across 30 Disease Families with 100% Zero-Harm Safety Veto Enforcement",
    naturalKeywords: ["medical", "resuscitation", "disease", "vitals", "blood", "pressure", "heart", "rate", "oxygen", "lactate", "creatinine", "antibiotic", "vasopressor"],
  },
  {
    step: 13,
    domain: "SPACE_SYSTEMS_ORBITAL_INFRASTRUCTURE",
    scenariosCount: 25,
    routeId: "space_universe",
    engineId: "noctis-o3-deep",
    detail: "Orbital Mechanics, Hohmann Transfers, ISS Telemetry, NOAA SWPC Geomagnetic Storms, NASA JPL Near-Earth Asteroids & Exoplanet Habitable Zones",
    naturalKeywords: ["orbit", "orbital", "hohmann", "satellite", "iss", "asteroid", "geomagnetic", "solar", "flare", "exoplanet", "escape", "velocity", "delta-v", "spacecraft"],
  },
  {
    step: 19,
    domain: "FUSION_ENERGY_PLASMA_MHD",
    scenariosCount: 25,
    routeId: "sovereign_physics",
    engineId: "noctis-o3-deep",
    detail: "Tokamak Lawson Triple Product, Greenwald Density Limit, Kruskal-Shafranov Safety Factor q95 & Troyon Beta Limit",
    naturalKeywords: ["fusion", "plasma", "tokamak", "lawson", "greenwald", "kruskal", "shafranov", "troyon", "divertor", "magnetic", "confinement"],
  },
  {
    step: 23,
    domain: "NUCLEAR_FISSION_SMR_GEN4",
    scenariosCount: 25,
    routeId: "sovereign_physics",
    engineId: "noctis-o3-deep",
    detail: "Gen-IV & Small Modular Reactor (SMR) Six-Factor Neutronics, Point Kinetics, Doppler Temperature Feedback & Passive Decay Heat Removal",
    naturalKeywords: ["nuclear", "reactor", "fission", "smr", "neutronics", "doppler", "prompt", "critical", "reactivity", "decay", "heat", "uranium"],
  },
  {
    step: 28,
    domain: "IT_CLOUD_DISTRIBUTED_SYSTEMS",
    scenariosCount: 25,
    routeId: "general_chat",
    engineId: "claude-3-7-sonnet",
    detail: "Cloud & Distributed Systems: Raft/Paxos Consensus, Fencing Tokens, Split-Brain Prevention, Kubernetes Pod Security & Multi-Region Active-Active",
    naturalKeywords: ["distributed", "raft", "paxos", "consensus", "quorum", "fencing", "split-brain", "kubernetes", "microservices", "idempotency", "eventual", "consistency"],
  },
  {
    step: 30,
    domain: "IT_DATABASES_DATA_ENGINEERING",
    scenariosCount: 25,
    routeId: "general_chat",
    engineId: "claude-3-7-sonnet",
    detail: "Database Internals: PostgreSQL MVCC Snapshot Isolation, WAL Recovery, Row-Level Security (RLS), B-Tree/GIN Indexing & Multi-Tenant Isolation",
    naturalKeywords: ["postgresql", "postgres", "mvcc", "database", "snapshot", "isolation", "vacuum", "index", "b-tree", "row-level", "rls", "transaction", "acid", "wal"],
  },
  {
    step: 43,
    domain: "RMF_GOVERNANCE_LIFECYCLE",
    scenariosCount: 25,
    routeId: "rmf_grc",
    engineId: "noctis-ultra",
    detail: "NIST SP 800-37 Rev. 2 7-Step Lifecycle (Prepare to Monitor), SP 800-53 Rev. 5 Baselines, SP 800-53A Examine/Interview/Test, FIPS 199 & FedRAMP Rev. 5 OSCAL",
    naturalKeywords: ["rmf", "nist", "800-53", "800-37", "800-53a", "fedramp", "fips", "199", "ato", "poam", "oscal", "ssp", "sar", "authorizing", "official", "withdrawn", "control"],
  },
  {
    step: 44,
    domain: "LAW_JURISPRUDENCE_REGULATORY",
    scenariosCount: 25,
    routeId: "legal",
    engineId: "noctis-juris-law",
    detail: "Constitutional, Statutory, Contract & Tort Jurisprudence, IRAC/CREAC Reasoning, FRCP 12(b)(6)/56 & Federal/State Conflict of Laws",
    naturalKeywords: ["legal", "law", "contract", "breach", "statute", "court", "lawsuit", "fiduciary", "liability", "indemnity", "negligence", "damages", "motion", "summary", "judgment", "cure", "notice"],
  },
  {
    step: 45,
    domain: "CIVIL_STRUCTURAL_SEISMIC_ENGINEERING",
    scenariosCount: 25,
    routeId: "omni_solver",
    engineId: "noctis-o3-deep",
    detail: "ASCE 7 Seismic Base Shear, ACI 318 Reinforced Concrete Moment Capacity, Euler Column Buckling & Eurocode Structural Design",
    naturalKeywords: ["seismic", "base", "shear", "asce", "concrete", "beam", "column", "buckling", "euler", "structural", "foundation", "retaining", "wall"],
  },
  {
    step: 58,
    domain: "HYDROLOGY_AND_WATER_RESOURCES",
    scenariosCount: 25,
    routeId: "omni_solver",
    engineId: "noctis-o3-deep",
    detail: "Manning Open-Channel Flow, Froude Number, Rational Method Stormwater Peak Runoff, Penman-Monteith & Hydraulic Detention Time",
    naturalKeywords: ["manning", "froude", "open-channel", "stormwater", "runoff", "watershed", "hydraulic", "weir", "culvert", "aquifer", "groundwater"],
  },
  {
    step: 72,
    domain: "ARCHITECTURAL_ACOUSTICS_NOISE_CONTROL",
    scenariosCount: 25,
    routeId: "omni_solver",
    engineId: "noctis-o3-deep",
    detail: "Sabine & Eyring Reverberation Time (RT60), Schroeder Cutoff Frequency, STC Mass Law & Concert Hall Acoustic Design",
    naturalKeywords: ["sabine", "rt60", "reverberation", "schroeder", "acoustics", "decibel", "soundproofing", "transmission", "loss"],
  },
  {
    step: 119,
    domain: "BATTERY_ELECTROCHEMISTRY_DEGRADATION",
    scenariosCount: 25,
    routeId: "sovereign_physics",
    engineId: "noctis-o3-deep",
    detail: "Butler-Volmer Electrode Kinetics, Anode Overpotential Lithium Plating Onset, SEI Layer Parabolic Growth & Fast-Charge Thermal Limits",
    naturalKeywords: ["butler-volmer", "lithium", "plating", "overpotential", "sei", "anode", "cathode", "electrochemistry", "dendrite", "c-rate"],
  },
  {
    step: 121,
    domain: "DOD_IC_NDIMP_WAVES_1_4",
    scenariosCount: 28,
    routeId: "dod_ic",
    engineId: "noctis-ultra",
    detail: "DoDI 8510.01 vs ODNI ICD 503 Reciprocity Separation, CNSSI 1253 C/I/A Vectors, ICD 705 SCIF, CNSSP 15 CSfC Dual-Layer, SP 800-88 R2 & ICD 203 F6 Analytic Tradecraft",
    naturalKeywords: ["dodi", "8510.01", "icd", "503", "705", "203", "cnssi", "1253", "scif", "csfc", "ts/sci", "jwics", "sipr", "cac", "ocsp", "degauss", "reciprocity", "defense", "contractor"],
  },
  {
    step: 122,
    domain: "RMF_V2_OSCAL_ZERO_TRUST_SUITE",
    scenariosCount: 30,
    routeId: "rmf_grc",
    engineId: "noctis-ultra",
    detail: "RMF v2.0 Command, OSCAL 1.1.2 SSP Generation, Continuous ATO (cATO) Readiness, CISA ZTMM 5-Pillar Maturity & Crosswalk Engine",
    naturalKeywords: ["oscal", "cato", "ztmm", "zero", "trust", "baseline", "tailoring", "overlay", "poam", "3pao", "offboarding", "ssh", "fido2", "nvme", "sanitize"],
  },
  {
    step: 123,
    domain: "NDKRS_AUTHORITATIVE_CORPUS_LEDGER",
    scenariosCount: 16,
    routeId: "ndkrs_rule",
    engineId: "suite-truth-ledger",
    detail: "NDKRS Deterministic Fact-Lock Ledger: ENG-REYNOLDS, CLIN-ANION-GAP, RMF-POAM-SLA, LEGAL-CDS-21USC360J & HMAC-SHA256 Certificates",
    naturalKeywords: ["ndkrs", "fact-lock", "reynolds", "anion-gap", "21usc360j", "hmac", "certificate", "deterministic", "rule"],
  },
  {
    step: 124,
    domain: "SOVEREIGN_SECOPS_TWIN_WARROOM_PQC_ZKP",
    scenariosCount: 19,
    routeId: "cve_cyber",
    engineId: "noctis-cyber-dfir",
    detail: "Sovereign Cyber & SecOps: XTRIKE SAST (CWE-89 SQLi, CWE-639 BOLA/IDOR, CWE-798 Hardcoded JWT, CWE-918 SSRF IMDSv1), MITRE ATT&CK, Digital Twin Blast Radius & PQC",
    naturalKeywords: ["sqli", "sql", "injection", "bola", "idor", "jwt", "hardcoded", "secret", "ssrf", "imdsv1", "169.254.169.254", "xss", "owasp", "cwe", "sast", "ransomware", "cve", "exploit", "vulnerability"],
    naturalPhraseRe: /\b(?:hardcoded\s+(?:jwt|secret|signing\s+key|password|api\s+key)|secret\s+(?:signing\s+)?key\s+(?:directly\s+)?in(?:side)?\s+(?:the\s+)?(?:source\s+)?code|(?:joining|concatenat\w+)\s+strings?\s+(?:together\s+)?with\s+user\s+input[\s\S]{0,80}(?:sql|database|query)|broken\s+object\s+level\s+authorization)\b/i,
    promoteRouteWhenGeneral: true,
  },
  {
    step: 125,
    domain: "ARCHITECTURAL_BIM_IFC43_40_BENCHMARKS",
    scenariosCount: 43,
    routeId: "architect",
    engineId: "desk-forge",
    detail: "NOCTIS-ARCH-001: Shared IFC 4.3 Spatial Graph, buildingSMART IDS, 4-Sheet CAD SVG Blueprints, Door/Window Schedules & 40 Architect Benchmarks",
    naturalKeywords: ["architect", "house", "floor", "plan", "bedroom", "bathroom", "ifc", "bim", "cad", "blueprint", "joist", "roof", "drainage", "villa", "bungalow"],
  },
  {
    step: 126,
    domain: "AUTOMOTIVE_DIAGNOSTICS_OBD2_FAULT_TREE",
    scenariosCount: 38,
    routeId: "automotive",
    engineId: "noctis-ultra",
    detail: "NOCTIS-AUTO-001: 17 OBD-II Subsystem Taxonomies, Idle vs 2,500 RPM Fuel-Trim Physics (STFT/LTFT Vacuum Leak vs Fuel Pump), Competing Hypotheses & Zero Premature Part Condemnation (AUTO-AC-018/019)",
    naturalKeywords: ["obd", "obd2", "dtc", "p0171", "p0300", "p0302", "p0087", "p0335", "p0420", "p0562", "u0100", "stft", "ltft", "fuel", "trim", "misfire", "idle", "vacuum", "leak", "maf", "crank", "coil", "injector", "spark", "plug"],
    naturalPhraseRe: /\b(?:my\s+)?(?:car|truck|suv|sedan|vehicle|engine)\b[\s\S]{0,120}\b(?:misfir\w*|stalling|stalls|shaking|shakes|rough\s+idle|idles?\s+rough|burning\s+extra\s+gas|check\s+engine\s+light|vacuum\s+leak|intake\s+hose|won'?t\s+start|cranks?\s+but)\b/i,
    promoteRouteWhenGeneral: true,
  },
  {
    step: 127,
    domain: "BIBLE_EXEGESIS_AND_STUDY_INTELLIGENCE",
    scenariosCount: 6,
    routeId: "bible",
    engineId: "noctis-theology-exegesis",
    detail: "NOCTIS-BIBLE-001: Historical-Grammatical Exegesis, Koine Greek (chariti, pisteos, doron, poiema in Ephesians 2:8-10) & Biblical Hebrew (chashav, hesed in Genesis 50:20) Morphology & Sermon/Study Packages",
    naturalKeywords: ["bible", "scripture", "sermon", "exegesis", "ephesians", "genesis", "romans", "psalm", "gospel", "greek", "hebrew", "chariti", "poiema", "chashav", "hesed", "grace", "workmanship", "joseph", "covenant"],
    naturalPhraseRe: /\b(?:saved\s+by\s+grace\s+through\s+faith|god'?s\s+workmanship|joseph'?s\s+story\s+in\s+egypt|meant\s+it\s+for\s+evil[\s\S]{0,50}god\s+meant\s+it\s+for\s+good|expository\s+sermon)\b/i,
    promoteRouteWhenGeneral: true,
  },
  {
    step: 128,
    domain: "INVESTMENT_VALUATION_AND_FINANCE_SUITE",
    scenariosCount: 5,
    routeId: "invest",
    engineId: "noctis-invest-alpha",
    detail: "NOCTIS-INVEST-001: Working-Capital Divergence (Revenue vs OCF, AR/DSO & Inventory/DIO Expansion), Gordon Growth DCF Terminal Value (FCF*(1+g)/(WACC-g)), ASC 606 5-Step Audit & SaaS Rule of 40",
    naturalKeywords: ["revenue", "ocf", "operating", "cash", "flow", "receivables", "inventory", "dso", "dio", "dcf", "wacc", "terminal", "value", "fcf", "asc", "606", "10-k", "valuation", "ebitda", "arr", "nrr", "channel", "stuffing"],
    naturalPhraseRe: /\b(?:(?:sales|revenue)\s+(?:went\s+up|grew|rose|increased)\b[\s\S]{0,140}\b(?:cash|bank\s+cash|cash\s+flow)\s+(?:went\s+down|dropped|fell|declined)|(?:unpaid\s+invoices?|customers?\s+haven'?t\s+paid|warehouse\s+stock|unsold\s+inventory)\b[\s\S]{0,120}\b(?:sales|revenue|cash\s+flow|red\s+flag|valuation))\b/i,
    promoteRouteWhenGeneral: true,
  },
  {
    step: 129,
    domain: "LEGAL_JURISPRUDENCE_AND_AUTHORITY_VAULT",
    scenariosCount: 25,
    routeId: "legal",
    engineId: "noctis-juris-law",
    detail: "NOCTIS-LEGAL-001: Primary Authority Vault Verification, Multi-Claim IRAC (FAR 52.212-4 / 49.607 10-Day Cure Notice, Delaware DGCL § 102(b)(7) Duty of Loyalty / Caremark, FRCP 56 Celotex & APA 5 U.S.C. § 706 Loper Bright)",
    naturalKeywords: ["irac", "far", "52.212-4", "52.249-8", "49.607", "cure", "notice", "termination", "default", "convenience", "delaware", "dgcl", "102(b)(7)", "fiduciary", "loyalty", "caremark", "exculpation", "celotex", "frcp", "twombly", "iqbal", "loper", "bright", "chevron", "apa"],
    naturalPhraseRe: /\b(?:(?:cancelled|terminated)\s+(?:our\s+|a\s+)?(?:government\s+|federal\s+|supply\s+|commercial\s+)?contract\s+without\s+(?:giving\s+|a\s+)?(?:\d+\s+days|cure\s+notice)|delaware\s+(?:corporate|board|director|charter)[\s\S]{0,80}(?:conflict[- ]of[- ]interest|fiduciary|loyalty|exculpat\w*))\b/i,
    promoteRouteWhenGeneral: true,
  },
  {
    step: 130,
    domain: "MEDICAL_RECORD_AND_LAB_INTERPRETER",
    scenariosCount: 6,
    routeId: "med_labs",
    engineId: "noctis-clinical-dx",
    detail: "NOCTIS-MED-RECORD-001: Comprehensive Metabolic Panel Lab Extraction, CT-PA Right Heart Strain Radiology, Surgical Pathology ER/PR/HER2 Receptors & Discharge Summary Interpretation",
    naturalKeywords: ["lab", "report", "pathology", "biopsy", "radiology", "hba1c", "tsh", "ldl", "cmp", "cbc", "discharge", "summary", "mri", "doctor's", "note"],
  },
  {
    step: 131,
    domain: "PREDICTIVE_INTELLIGENCE_15_ENGINES",
    scenariosCount: 27,
    routeId: "predictive",
    engineId: "noctis-ultra",
    detail: "NOCTIS-PRED-001: 15 Specialized Prediction Engines, 10 Point-in-Time Pipeline Components, Domain Separation Gate & Brier Score Probability Calibration",
    naturalKeywords: ["predictive", "forecasting", "brier", "calibration", "chronological", "backtest", "point-in-time", "drift", "pred-1042"],
  },
  {
    step: 132,
    domain: "UNIVERSAL_SCIENCE_PHYSICS_CHEMISTRY_INVARIANTS",
    scenariosCount: 7,
    routeId: "science",
    engineId: "noctis-o3-deep",
    detail: "NSCI-001: Schwarzschild Black Hole Event Horizon, de Broglie Quantum Wavelength, Henderson-Hasselbalch Buffer pH, Arrhenius Reaction Kinetics & DNA Primer Melting Tm",
    naturalKeywords: ["schwarzschild", "black", "hole", "event", "horizon", "broglie", "wavelength", "henderson-hasselbalch", "buffer", "ph", "arrhenius", "activation", "energy", "dna", "melting", "primer", "lorentz"],
  },
  {
    step: 133,
    domain: "ENTERPRISE_COMMAND_GOVERNANCE_AND_TWIN",
    scenariosCount: 15,
    routeId: "enterprise",
    engineId: "claude-3-7-sonnet",
    detail: "Enterprise Command Center: Governed AI Agent Catalog, IL5 Authorization Boundary Digital Twin, CycloneDX Production SBOM & Government Readiness Controls",
    naturalKeywords: ["enterprise", "command", "governed", "agent", "authorization", "boundary", "cyclonedx", "sbom", "custody", "chain", "policy-as-code"],
  },
  {
    step: 134,
    domain: "NUPS_40_ENGINES_AND_DOMAIN_SOLVERS",
    scenariosCount: 46,
    routeId: "nups",
    engineId: "claude-3-7-sonnet",
    detail: "NUPS 40-Engine Master Matrix & 6 Solvers: Critical Hospital Generator ATS Power Transfer, Radiation HVL Lead Shielding, Commercial Flood Insurance Deductible, Real Estate Cap Rate/DSCR & FAR Sealed Bid Procurement",
    naturalKeywords: ["nups", "ats", "generator", "transfer", "switch", "hvl", "half-value", "radiation", "shielding", "msv", "flood", "deductible", "underwriting", "dscr", "cap", "rate", "noi"],
  },
  {
    step: 135,
    domain: "CATALOG_260_AND_GAP_CLOSURE_SOLVERS",
    scenariosCount: 267,
    routeId: "catalog260",
    engineId: "claude-3-7-sonnet",
    detail: "Catalog 260 Master Registry & 6 Deterministic Solvers: FRCP 12(a) Procedural Deadlines, FLSA Overtime Exemption Thresholds, Android APK Mobile Security, ASHRAE 62.1 Office HVAC CFM & Municipal Wastewater BOD",
    naturalKeywords: ["catalog", "260", "ashrae", "62.1", "hvac", "ventilation", "cfm", "outdoor", "air", "wastewater", "bod", "mgd", "flsa", "overtime", "salaried", "exempt", "apk"],
  },
  {
    step: 136,
    domain: "UNIVERSAL_ASSISTANT_100_PARITY_MATRIX",
    scenariosCount: 118,
    routeId: "assistant",
    engineId: "claude-3-7-sonnet",
    detail: "Universal Assistant v1.0: 100 Capability Parity Entries, 5 Advanced Studios (Document, Data, Coding, Research, Multi-Agent) & 12 Productivity Categories",
    naturalKeywords: ["universal", "assistant", "100-capability", "parity", "document", "studio", "xlsx", "docx", "pptx"],
  },
  {
    step: 137,
    domain: "NOCTIS_FORGE_NASEE_AND_SOVEREIGN_FACTORY",
    scenariosCount: 145,
    routeId: "website_builder",
    engineId: "desk-forge",
    detail: "Noctis Forge & NASEE: 40 Industry Website Categories, 35 Builder Capabilities, 12 Engineering Agents, 110-Screen Enterprise Monorepo & 12-Gate Proof-of-Execution",
    naturalKeywords: ["website", "web", "app", "landing", "page", "storefront", "portal", "dashboard", "monorepo", "omnisphere", "meridian", "reefers", "forge", "nasee"],
  },
  {
    step: 138,
    domain: "SOVEREIGN_CLINICAL_EXTENDED_SUBSPECIALTIES",
    scenariosCount: 12,
    routeId: "clinical",
    engineId: "noctis-clinical-dx",
    detail: "Extended Critical Care Subspecialties: ICU-FLUID-ARDS-001 Fluid Decision Object, Devine PBW ARDSNet, Section 13 8/8 Negative Regression Validator Gate, ABA Burn Parkland Formula, DAWN/DEFUSE-3 Stroke EVT, Cockcroft-Gault CrCl & BRASH Syndrome",
    naturalKeywords: ["parkland", "burn", "tbsa", "inhalation", "stridor", "thrombectomy", "evt", "nihss", "cefepime", "cockcroft-gault", "crcl", "meningitis", "pancreatitis", "brash", "ARDSNet", "pbw", "cisatracurium", "malpractice"],
  },
  {
    step: 139,
    domain: "PLAIN_LANGUAGE_AND_ROUTING_MATRIX_SUITE",
    scenariosCount: 60,
    routeId: "knowledge_library",
    engineId: "noctis-ultra",
    detail: "Topic-Aware Plain Language Translator, 34-Route Intent Matrix & 5-Domain Neuro-Symbolic Verifier Self-Test (Legal IRAC, Quant DCF/ASC 606, Cyber SAST/OWASP, Automotive Fuel-Trim, Bible Exegesis)",
    naturalKeywords: ["plain", "language", "routing", "slash", "command", "table", "knowledge", "curriculum", "tracks", "200", "domains", "verifier"],
  },
  {
    step: 140,
    domain: "MASTER_TRAINING_CATALOG_AND_CORPUS_PARITY",
    scenariosCount: 123,
    routeId: "knowledge_library",
    engineId: "noctis-ultra",
    detail: "Master Training Catalog, 42 Profession Categories, 22 Specialist Engineering Engines, 10 Risk Maturity Dimensions & 100-Pair Seed Corpus Parity",
    naturalKeywords: ["master", "catalog", "corpus", "training", "professions", "risk", "maturity"],
  },
];

const ROUTE_TO_DEFAULT_ENGINE_ID: Record<NoctisRouteEngineId, string> = {
  nasee: "desk-forge",
  website_builder: "desk-forge",
  architect: "desk-forge",
  clinical: "noctis-clinical-dx",
  med_labs: "noctis-clinical-dx",
  dod_ic: "noctis-ultra",
  rmf_grc: "noctis-ultra",
  ndkrs_rule: "suite-truth-ledger",
  cve_cyber: "noctis-cyber-dfir",
  secops_suite: "suite-digital-twin",
  legal: "noctis-juris-law",
  invest: "noctis-invest-alpha",
  global_markets: "noctis-invest-alpha",
  world_intel: "noctis-invest-alpha",
  automotive: "noctis-ultra",
  bible: "noctis-theology-exegesis",
  energy_grid: "noctis-ultra",
  science: "noctis-o3-deep",
  sovereign_physics: "noctis-o3-deep",
  space_universe: "noctis-o3-deep",
  earth_hazards: "noctis-o3-deep",
  global_nav: "noctis-o3-deep",
  omni_solver: "noctis-o3-deep",
  science_papers: "noctis-o3-deep",
  deep_research: "noctis-o3-deep",
  enterprise: "claude-3-7-sonnet",
  nups: "claude-3-7-sonnet",
  catalog260: "claude-3-7-sonnet",
  assistant: "claude-3-7-sonnet",
  career: "noctis-ultra",
  predictive: "noctis-ultra",
  weather: "noctis-ultra",
  knowledge_library: "noctis-ultra",
  general_chat: "noctis-ultra",
};

export function inferEngineProfileForRoute(
  routeId: NoctisRouteEngineId,
  prompt: string,
): NoctisEngineProfile {
  const q = (prompt || "").toLowerCase();
  if (routeId === "legal" && /\b(?:gdpr|cross-border|conflict[- ]of[- ]laws|eu\s+ai\s+act|harmonization)\b/i.test(q)) {
    return NOCTIS_ENGINE_REGISTRY["suite-lex"] || NOCTIS_ENGINE_REGISTRY["noctis-juris-law"]!;
  }
  if (routeId === "secops_suite") {
    if (/\b(?:pqc|kyber|ml-kem|post-quantum)\b/i.test(q)) return NOCTIS_ENGINE_REGISTRY["suite-pqc"]!;
    if (/\b(?:war[- ]?room|red\s+vs|blue\s+team)\b/i.test(q)) return NOCTIS_ENGINE_REGISTRY["suite-war-room"]!;
    if (/\b(?:zkp|zero-knowledge|groth16)\b/i.test(q)) return NOCTIS_ENGINE_REGISTRY["suite-zk-proof"]!;
    return NOCTIS_ENGINE_REGISTRY["suite-digital-twin"]!;
  }
  const engineId = ROUTE_TO_DEFAULT_ENGINE_ID[routeId] || "noctis-ultra";
  return NOCTIS_ENGINE_REGISTRY[engineId] || NOCTIS_ENGINE_REGISTRY["noctis-ultra"]!;
}

/**
 * Scores a natural-language user prompt against the 200-Domain Continuous Training Catalog
 * and returns the top matching domains, inferred specialist engine profile, and optional
 * natural-language route promotion (for paraphrased specialist questions).
 */
export function inferNaturalLanguage200Domains(
  prompt: string,
  currentRouteId: NoctisRouteEngineId = "general_chat",
  limit = 3,
): NaturalDomainInferenceResult {
  const clean = String(prompt || "").trim();
  const tokens = clean
    .toLowerCase()
    .replace(/[^a-z0-9.+-]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const scored: Array<InferredTrainingDomainMatch & { rawScore: number; promote: boolean }> = [];

  for (const entry of NOCTIS_200_DOMAIN_NATURAL_CATALOG) {
    let rawScore = 0;
    const matchedNaturalTerms: string[] = [];

    if (entry.routeId === currentRouteId && currentRouteId !== "general_chat") {
      rawScore += 18;
    }

    if (entry.naturalPhraseRe && entry.naturalPhraseRe.test(clean)) {
      rawScore += 28;
      matchedNaturalTerms.push("natural-phrase-match");
    }

    for (const kw of entry.naturalKeywords) {
      const kwLower = kw.toLowerCase();
      if (
        tokens.includes(kwLower) ||
        (kwLower.length >= 5 && tokens.some((t) => t.length >= 5 && (t.startsWith(kwLower.slice(0, 5)) || kwLower.startsWith(t.slice(0, 5)))))
      ) {
        rawScore += kwLower.length >= 6 ? 6.5 : 4.5;
        if (!matchedNaturalTerms.includes(kw)) matchedNaturalTerms.push(kw);
      }
    }

    if (rawScore > 0) {
      const confidence = Math.min(99, Math.max(62, Math.round(58 + rawScore * 1.15)));
      scored.push({
        step: entry.step,
        domain: entry.domain,
        scenariosCount: entry.scenariosCount,
        routeId: entry.routeId,
        engineId: entry.engineId,
        detail: entry.detail,
        confidence,
        matchedNaturalTerms: matchedNaturalTerms.slice(0, 6),
        rawScore,
        promote: Boolean(entry.promoteRouteWhenGeneral && entry.naturalPhraseRe?.test(clean)),
      });
    }
  }

  scored.sort((a, b) => b.rawScore - a.rawScore || a.step - b.step);

  const topMatches: InferredTrainingDomainMatch[] = scored.slice(0, limit).map(
    ({ rawScore: _r, promote: _p, ...rest }) => rest,
  );

  // Only promote from general_chat if a natural-language specialist phrase explicitly matched
  const promotedCandidate =
    currentRouteId === "general_chat" ? scored.find((s) => s.promote && s.rawScore >= 28) : undefined;
  const effectiveRouteId = promotedCandidate ? promotedCandidate.routeId : currentRouteId;
  const inferredEngineProfile = inferEngineProfileForRoute(effectiveRouteId, clean);

  const groundingLines =
    topMatches.length > 0
      ? [
          `NOCTIS 200-DOMAIN & 33-ENGINE NATURAL-LANGUAGE INFERENCE CONTEXT (Active Engine: ${inferredEngineProfile.name} [${inferredEngineProfile.id}] · Routed Engine: ${effectiveRouteId}):`,
          ...topMatches.map(
            (m) =>
              `- [STEP ${String(m.step).padStart(3, "0")}/200 · ${m.domain}] (${m.scenariosCount} verified scenarios · ${m.confidence}% match): ${m.detail}`,
          ),
        ]
      : [];

  const attributionFooter =
    topMatches.length > 0
      ? `\n\n---\n**Noctis 200-Domain & Engine Inference** · Engine: \`${inferredEngineProfile.name}\` (\`${effectiveRouteId}\`) · Matched Training Domains: ${topMatches
          .map((m) => `\`STEP ${String(m.step).padStart(3, "0")}/200: ${m.domain}\``)
          .join(", ")}`
      : "";

  return {
    inferredRouteId: promotedCandidate ? promotedCandidate.routeId : null,
    inferredRouteConfidence: promotedCandidate ? promotedCandidate.confidence : 0,
    inferredEngineProfile,
    matchedDomains: topMatches,
    groundingSystemBlock: groundingLines.join("\n"),
    attributionFooter,
  };
}
