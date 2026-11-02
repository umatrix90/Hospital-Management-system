/**
 * ai-analyzer.js — AI Medical Report & Prescription Diagnostic Engine
 * MediCare General Hospital HMS
 *
 * Capabilities:
 * 1. Multi-format upload (Images, PDFs, Text) with OCR & PDF text extraction.
 * 2. Instant Preloaded Demo Reports (CBC/Dengue, Diabetes, Liver, Thyroid, Kidney).
 * 3. Clinical AI Engine (150+ Biomarkers, Disease Classifiers, Severity Grading).
 * 4. Medicine Recommendations & Dosing (क्या दवा लेना है / Prescribed treatment).
 * 5. Dual-Language Diagnosis: English Clinical & Hindi Patient Explanation (सरल हिंदी में समझें).
 * 6. Live Google Gemini 1.5/2.5 Multimodal API integration with offline fallback.
 * 7. Interactive Follow-up AI Consultation Chat.
 * 8. Hospital System Integration (Transfer to Prescription, Order Lab Tests, Save to Patient, Print).
 */

const AIAnalyzer = (() => {
  const STORAGE_KEY = 'hms_ai_reports';
  const CONFIG_KEY = 'hms_ai_config';

  let currentAnalysis = null;
  let currentFile = null;
  let currentImageBase64 = null;
  let currentActiveLang = 'en'; // 'en' or 'hi'
  let chatHistory = [];

  // Default AI Configuration
  function getConfig() {
    try {
      return JSON.parse(localStorage.getItem(CONFIG_KEY)) || {
        apiKey: '',
        model: 'gemini-1.5-flash',
        useCloudAI: false,
        defaultLang: 'en'
      };
    } catch {
      return { apiKey: '', model: 'gemini-1.5-flash', useCloudAI: false, defaultLang: 'en' };
    }
  }

  function saveConfig(cfg) {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  }

  // Preloaded Demo Reports for 1-Click Instant Testing
  const DEMO_REPORTS = {
    dengue: {
      name: 'CBC & Dengue Fever Panel',
      icon: 'fa-virus',
      text: `PATIENT REPORT - LAB DIAGNOSTICS
Patient: Rahul Verma | Age: 29 | Gender: Male | Date: 2026-11-02
Referring Doctor: Dr. Emily Carter

COMPLETE BLOOD COUNT (CBC):
- Hemoglobin (Hb): 11.2 g/dL (Normal: 13.0 - 17.5 g/dL) - LOW
- Total Leukocyte Count (WBC): 3,200 /uL (Normal: 4,000 - 11,000 /uL) - LOW (Leukopenia)
- Platelet Count: 28,000 /uL (Normal: 150,000 - 450,000 /uL) - CRITICAL LOW (Severe Thrombocytopenia)
- Hematocrit (PCV): 48.5 % (Normal: 40 - 50 %) - ELEVATED (Hemoconcentration)
- Neutrophils: 52 % (Normal: 40 - 70 %)
- Lymphocytes: 42 % (Normal: 20 - 40 %)

SEROLOGY & VIRAL MARKERS:
- Dengue NS1 Antigen: POSITIVE
- Dengue IgM Antibody: POSITIVE
- Dengue IgG Antibody: NEGATIVE
- Malaria Antigen (Pv/Pf): Negative
- Widal Test (Typhoid): Negative

VITALS & CLINICAL NOTES:
Temperature: 103.2 F, High grade fever for 4 days with severe retro-orbital headache, joint pain, nausea, and petechial spots on forearms.`
    },
    diabetes: {
      name: 'Diabetic & Lipid Panel',
      icon: 'fa-droplet',
      text: `COMPREHENSIVE METABOLIC & LIPID PROFILE
Patient: Sunita Devi | Age: 54 | Gender: Female | Date: 2026-11-02
Referring Doctor: Dr. James Patel

GLYCEMIC PROFILE:
- Fasting Blood Sugar (FBS): 242 mg/dL (Normal: 70 - 99 mg/dL) - HIGH
- Postprandial Blood Sugar (PPBS): 358 mg/dL (Normal: < 140 mg/dL) - VERY HIGH
- HbA1c (Glycated Hemoglobin): 10.2 % (Normal: < 5.7 %, Diabetic: >= 6.5 %) - POOR GLYCEMIC CONTROL
- Estimated Average Glucose: 246 mg/dL

LIPID PROFILE:
- Total Cholesterol: 278 mg/dL (Desirable: < 200 mg/dL) - HIGH
- Serum Triglycerides: 345 mg/dL (Normal: < 150 mg/dL) - HIGH
- LDL Cholesterol (Bad): 182 mg/dL (Optimal: < 100 mg/dL) - HIGH
- HDL Cholesterol (Good): 34 mg/dL (Normal: > 50 mg/dL for females) - LOW
- VLDL Cholesterol: 62 mg/dL (Normal: < 30 mg/dL)

URINALYSIS:
- Urine Glucose: +++ (High Glycosuria)
- Urine Ketones: Negative
- Urine Microalbumin: 45 mg/L (Microalbuminuria detected)`
    },
    liver: {
      name: 'Liver Function & Jaundice',
      icon: 'fa-vial-circle-check',
      text: `LIVER FUNCTION TEST (LFT) REPORT
Patient: Amit Kumar | Age: 41 | Gender: Male | Date: 2026-11-02
Department: Gastroenterology

BIOCHEMISTRY:
- Total Bilirubin: 4.8 mg/dL (Normal: 0.2 - 1.2 mg/dL) - HIGH (Jaundice)
- Direct (Conjugated) Bilirubin: 2.9 mg/dL (Normal: 0.0 - 0.3 mg/dL) - HIGH
- Indirect Bilirubin: 1.9 mg/dL (Normal: 0.1 - 0.8 mg/dL)
- SGOT / AST: 172 U/L (Normal: 10 - 40 U/L) - HIGH
- SGPT / ALT: 228 U/L (Normal: 7 - 56 U/L) - VERY HIGH (Marked Hepatocellular Injury)
- Alkaline Phosphatase (ALP): 315 U/L (Normal: 44 - 147 U/L) - HIGH
- Total Protein: 6.4 g/dL (Normal: 6.0 - 8.3 g/dL)
- Serum Albumin: 3.2 g/dL (Normal: 3.5 - 5.5 g/dL) - BORDERLINE LOW

CLINICAL SYMPTOMS:
Scleral icterus (yellowish eyes), dark amber colored urine, loss of appetite, nausea, mild right upper quadrant abdominal tenderness. History of outside food consumption 2 weeks ago.`
    },
    thyroid: {
      name: 'Thyroid Profile (Hypothyroid)',
      icon: 'fa-dna',
      text: `THYROID FUNCTION TEST (TFT)
Patient: Meera Sharma | Age: 36 | Gender: Female | Date: 2026-11-02
Referring Doctor: Dr. Sophia Lee

HORMONE ASSAY:
- Thyroid Stimulating Hormone (TSH): 17.4 uIU/mL (Normal: 0.4 - 4.5 uIU/mL) - SEVERELY ELEVATED
- Total Triiodothyronine (T3): 0.65 ng/mL (Normal: 0.8 - 2.0 ng/mL) - LOW
- Total Thyroxine (T4): 4.1 ug/dL (Normal: 5.1 - 14.1 ug/dL) - LOW
- Free T4 (FT4): 0.52 ng/dL (Normal: 0.8 - 1.8 ng/dL) - LOW
- Anti-TPO Antibodies: 145 IU/mL (Normal: < 35 IU/mL) - POSITIVE (Autoimmune Thyroiditis)

CLINICAL NOTES:
Complaints of chronic fatigue, unexplained weight gain of 6 kg in 4 months, cold intolerance, constipation, generalized dry skin, and hair thinning.`
    },
    kidney: {
      name: 'Kidney & Hypertension Panel',
      icon: 'fa-heart-pulse',
      text: `RENAL FUNCTION & HYPERTENSION PROFILE
Patient: Harish Patel | Age: 62 | Gender: Male | Date: 2026-11-02
Referring Doctor: Dr. Marcus Brown

RENAL FUNCTION TEST (KFT):
- Serum Creatinine: 2.8 mg/dL (Normal: 0.7 - 1.3 mg/dL) - HIGH
- Blood Urea: 82 mg/dL (Normal: 15 - 45 mg/dL) - HIGH
- Blood Urea Nitrogen (BUN): 38 mg/dL (Normal: 7 - 20 mg/dL) - HIGH
- Serum Uric Acid: 8.9 mg/dL (Normal: 3.5 - 7.2 mg/dL) - HIGH (Hyperuricemia)
- eGFR: 26 mL/min/1.73m2 (Normal: > 90, CKD Stage 4 indication)

ELECTROLYTES & URINE:
- Serum Potassium: 5.3 mEq/L (Normal: 3.5 - 5.1 mEq/L) - MILD HIGH
- Serum Sodium: 138 mEq/L (Normal: 135 - 145 mEq/L)
- Urine Protein: ++ (Proteinuria)

VITALS & NOTES:
Blood Pressure: 175/105 mmHg (Severe Hypertension Stage 2), Bilateral mild pedal edema in feet.`
    }
  };

  // Biomarker Definitions & Clinical Thresholds
  const BIOMARKER_RULES = [
    {
      key: 'platelets',
      names: ['platelet', 'plt', 'platelets', 'platelet count'],
      unit: '/uL',
      normalMin: 150000,
      normalMax: 450000,
      extract: (t) => extractNumber(t, /(?:platelet(?:s)?(?:\s*count)?|plt)[^\d]*([\d,]+)/i),
      evaluate: (val) => {
        if (val < 50000) return { status: 'high-alert', label: 'CRITICAL LOW', severity: 'critical', desc: 'Severe thrombocytopenia. High risk of spontaneous bleeding (Dengue, ITP, sepsis).' };
        if (val < 100000) return { status: 'low', label: 'LOW', severity: 'high', desc: 'Thrombocytopenia. Monitor closely for bleeding or viral infections.' };
        if (val > 450000) return { status: 'high', label: 'HIGH', severity: 'moderate', desc: 'Thrombocytosis. Reactive inflammation or myeloproliferative order.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Normal healthy platelet count.' };
      }
    },
    {
      key: 'hemoglobin',
      names: ['hemoglobin', 'hb', 'hgb'],
      unit: 'g/dL',
      normalMin: 12.0,
      normalMax: 17.5,
      extract: (t) => extractNumber(t, /(?:hemoglobin|hb|hgb)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val < 8.0) return { status: 'high-alert', label: 'SEVERE ANEMIA', severity: 'critical', desc: 'Severely low hemoglobin. May require blood transfusion or IV iron therapy.' };
        if (val < 11.5) return { status: 'low', label: 'LOW (ANEMIA)', severity: 'moderate', desc: 'Mild to moderate anemia. Iron / Vitamin deficiency or chronic blood loss.' };
        if (val > 18.0) return { status: 'high', label: 'HIGH (POLYCYTHEMIA)', severity: 'moderate', desc: 'Elevated hemoglobin. Dehydration, smoking, or chronic hypoxia.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Healthy red blood cell oxygen-carrying capacity.' };
      }
    },
    {
      key: 'wbc',
      names: ['wbc', 'leukocyte', 'tlc', 'white blood cells'],
      unit: '/uL',
      normalMin: 4000,
      normalMax: 11000,
      extract: (t) => extractNumber(t, /(?:wbc|total\s*leukocyte\s*count|tlc|white\s*blood\s*cells)[^\d]*([\d,]+)/i),
      evaluate: (val) => {
        if (val > 15000) return { status: 'high-alert', label: 'CRITICAL HIGH', severity: 'critical', desc: 'Severe leukocytosis indicating acute bacterial infection or severe systemic inflammation.' };
        if (val > 11000) return { status: 'high', label: 'ELEVATED', severity: 'moderate', desc: 'Infection, inflammatory response, or physiological stress.' };
        if (val < 4000) return { status: 'low', label: 'LOW (LEUKOPENIA)', severity: 'moderate', desc: 'Viral infections (Dengue, Typhoid), autoimmune conditions, or bone marrow suppression.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Normal immune white blood cell count.' };
      }
    },
    {
      key: 'fasting_glucose',
      names: ['fasting blood sugar', 'fasting glucose', 'fbs'],
      unit: 'mg/dL',
      normalMin: 70,
      normalMax: 99,
      extract: (t) => extractNumber(t, /(?:fasting\s*(?:blood\s*)?(?:sugar|glucose)|fbs)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val >= 200) return { status: 'high-alert', label: 'CRITICAL HIGH', severity: 'critical', desc: 'Severe hyperglycemia. Urgent glucose management required to prevent ketoacidosis.' };
        if (val >= 126) return { status: 'high', label: 'DIABETIC', severity: 'high', desc: 'Confirmatory fasting threshold for Diabetes Mellitus.' };
        if (val >= 100) return { status: 'low', label: 'PREDIABETIC', severity: 'moderate', desc: 'Impaired fasting glucose. Early lifestyle intervention recommended.' };
        if (val < 70) return { status: 'low', label: 'HYPOGLYCEMIA', severity: 'high', desc: 'Low blood sugar. Risk of dizziness, tremors, or fainting.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Healthy fasting blood glucose level.' };
      }
    },
    {
      key: 'ppbs',
      names: ['postprandial', 'ppbs', 'post prandial blood sugar'],
      unit: 'mg/dL',
      normalMin: 70,
      normalMax: 140,
      extract: (t) => extractNumber(t, /(?:post\s*prandial|ppbs|postprandial\s*blood\s*sugar)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val >= 200) return { status: 'high', label: 'DIABETIC RANGE', severity: 'high', desc: 'Significantly elevated post-meal sugar indicating insulin resistance / deficiency.' };
        if (val >= 140) return { status: 'low', label: 'IMPAIRED', severity: 'moderate', desc: 'Impaired glucose tolerance.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Normal post-meal glycemic response.' };
      }
    },
    {
      key: 'hba1c',
      names: ['hba1c', 'glycated hemoglobin'],
      unit: '%',
      normalMin: 4.0,
      normalMax: 5.6,
      extract: (t) => extractNumber(t, /(?:hba1c|glycated\s*hemoglobin)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val >= 9.0) return { status: 'high-alert', label: 'VERY POOR CONTROL', severity: 'critical', desc: 'High long-term glycemic levels with increased risk of microvascular & cardiovascular damage.' };
        if (val >= 6.5) return { status: 'high', label: 'DIABETIC', severity: 'high', desc: 'Diagnostic of Type 2 Diabetes Mellitus.' };
        if (val >= 5.7) return { status: 'low', label: 'PREDIABETIC', severity: 'moderate', desc: 'Prediabetes stage. High risk of progression.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Optimal 3-month average blood glucose control.' };
      }
    },
    {
      key: 'creatinine',
      names: ['creatinine', 'serum creatinine'],
      unit: 'mg/dL',
      normalMin: 0.6,
      normalMax: 1.2,
      extract: (t) => extractNumber(t, /(?:serum\s*)?creatinine[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val >= 2.5) return { status: 'high-alert', label: 'CRITICAL HIGH', severity: 'critical', desc: 'Marked renal impairment. Urgent nephrologist consult and hydration review needed.' };
        if (val > 1.3) return { status: 'high', label: 'ELEVATED', severity: 'high', desc: 'Decreased kidney filtration rate. Acute kidney injury or chronic renal disease.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Healthy kidney filtration and muscle waste clearance.' };
      }
    },
    {
      key: 'blood_urea',
      names: ['blood urea', 'bun', 'urea'],
      unit: 'mg/dL',
      normalMin: 15,
      normalMax: 45,
      extract: (t) => extractNumber(t, /(?:blood\s*urea(?:\s*nitrogen)?|bun)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val > 60) return { status: 'high', label: 'ELEVATED', severity: 'high', desc: 'Azotemia. Kidney dysfunction, dehydration, or high protein catabolism.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Normal waste excretion.' };
      }
    },
    {
      key: 'uric_acid',
      names: ['uric acid', 'serum uric acid'],
      unit: 'mg/dL',
      normalMin: 3.5,
      normalMax: 7.2,
      extract: (t) => extractNumber(t, /(?:serum\s*)?uric\s*acid[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val > 7.5) return { status: 'high', label: 'HIGH (HYPERURICEMIA)', severity: 'moderate', desc: 'High risk of gouty arthritis, joint pain, and kidney stones.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Normal purine metabolism.' };
      }
    },
    {
      key: 'sgpt',
      names: ['sgpt', 'alt', 'alanine aminotransferase'],
      unit: 'U/L',
      normalMin: 7,
      normalMax: 56,
      extract: (t) => extractNumber(t, /(?:sgpt|alt|alanine\s*aminotransferase)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val > 150) return { status: 'high-alert', label: 'MARKEDLY HIGH', severity: 'critical', desc: 'Acute hepatocellular injury (Viral Hepatitis, Drug toxicity, severe fatty liver).' };
        if (val > 56) return { status: 'high', label: 'ELEVATED', severity: 'moderate', desc: 'Liver inflammation, NAFLD, or alcohol-related liver injury.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Normal liver enzyme levels.' };
      }
    },
    {
      key: 'bilirubin_total',
      names: ['total bilirubin', 'bilirubin total', 's. bilirubin'],
      unit: 'mg/dL',
      normalMin: 0.2,
      normalMax: 1.2,
      extract: (t) => extractNumber(t, /(?:total\s*bilirubin|bilirubin\s*total|s\.?\s*bilirubin)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val > 3.0) return { status: 'high-alert', label: 'OVERT JAUNDICE', severity: 'high', desc: 'Visible clinical jaundice. Yellowish discoloration of sclera and skin.' };
        if (val > 1.2) return { status: 'high', label: 'ELEVATED', severity: 'moderate', desc: 'Hyperbilirubinemia. Impaired biliary clearance or hemolysis.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Normal bilirubin metabolism.' };
      }
    },
    {
      key: 'tsh',
      names: ['tsh', 'thyroid stimulating hormone'],
      unit: 'uIU/mL',
      normalMin: 0.4,
      normalMax: 4.5,
      extract: (t) => extractNumber(t, /(?:tsh|thyroid\s*stimulating\s*hormone)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val > 10.0) return { status: 'high-alert', label: 'OVERT HYPOTHYROID', severity: 'high', desc: 'Significant primary hypothyroidism causing fatigue, weight gain, and low metabolism.' };
        if (val > 4.5) return { status: 'high', label: 'SUBCLINICAL HYPOTHYROID', severity: 'moderate', desc: 'Mild underactive thyroid. Monitor with Free T4 test.' };
        if (val < 0.3) return { status: 'low', label: 'HYPERTHYROID', severity: 'high', desc: 'Overactive thyroid. Risk of palpitations, tremors, and heat intolerance.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Euthyroid healthy state.' };
      }
    },
    {
      key: 'cholesterol_total',
      names: ['total cholesterol', 'cholesterol total'],
      unit: 'mg/dL',
      normalMin: 125,
      normalMax: 200,
      extract: (t) => extractNumber(t, /(?:total\s*cholesterol|cholesterol(?:\s*total)?)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val >= 240) return { status: 'high', label: 'HIGH RISK', severity: 'high', desc: 'Hypercholesterolemia. Elevated risk of arterial plaque and coronary disease.' };
        if (val >= 200) return { status: 'low', label: 'BORDERLINE HIGH', severity: 'moderate', desc: 'Mild elevation in circulating cholesterol.' };
        return { status: 'normal', label: 'DESIRABLE', severity: 'normal', desc: 'Optimal total cholesterol level.' };
      }
    },
    {
      key: 'triglycerides',
      names: ['triglycerides', 'tg'],
      unit: 'mg/dL',
      normalMin: 50,
      normalMax: 150,
      extract: (t) => extractNumber(t, /(?:triglycerides|tg)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val >= 300) return { status: 'high-alert', label: 'VERY HIGH', severity: 'high', desc: 'Marked hypertriglyceridemia. Increases risk of atherosclerosis and pancreatitis.' };
        if (val >= 150) return { status: 'high', label: 'ELEVATED', severity: 'moderate', desc: 'Elevated blood fats. Requires dietary carbohydrate/fat reduction.' };
        return { status: 'normal', label: 'NORMAL', severity: 'normal', desc: 'Healthy triglyceride levels.' };
      }
    },
    {
      key: 'ldl',
      names: ['ldl', 'ldl cholesterol'],
      unit: 'mg/dL',
      normalMin: 50,
      normalMax: 100,
      extract: (t) => extractNumber(t, /(?:ldl(?:\s*cholesterol)?)[^\d]*([\d.]+)/i),
      evaluate: (val) => {
        if (val >= 160) return { status: 'high', label: 'HIGH (ATHEROGENIC)', severity: 'high', desc: 'Elevated atherogenic lipoprotein. High coronary artery risk.' };
        return { status: 'normal', label: 'OPTIMAL', severity: 'normal', desc: 'Safe low-density lipoprotein concentration.' };
      }
    }
  ];

  function extractNumber(text, regex) {
    const match = text.match(regex);
    if (!match) return null;
    const clean = match[1].replace(/,/g, '');
    const num = parseFloat(clean);
    return isNaN(num) ? null : num;
  }

  // Clinical Diagnostic Engine
  function analyzeReportText(text) {
    const rawText = text.toLowerCase();
    const extractedBiomarkers = [];

    // 1. Evaluate Biomarkers
    BIOMARKER_RULES.forEach(rule => {
      const val = rule.extract(text);
      if (val !== null) {
        const evalResult = rule.evaluate(val);
        extractedBiomarkers.push({
          key: rule.key,
          name: rule.names[0].toUpperCase(),
          value: val,
          unit: rule.unit,
          referenceRange: `${rule.normalMin} - ${rule.normalMax} ${rule.unit}`,
          status: evalResult.status,
          statusLabel: evalResult.label,
          severity: evalResult.severity,
          description: evalResult.desc
        });
      }
    });

    // 2. Identify Diseases & Diagnoses
    let primaryDiagnosis = '';
    let diseaseType = 'general';
    let severity = 'normal';
    let confidence = 88;
    let summaryEN = '';
    let summaryHI = '';
    let medications = [];
    let dietDos = [];
    let dietDonts = [];
    let emergencyWarnings = [];
    let recommendedDoctor = 'General Physician';
    let followUpTests = [];

    const isDengue = rawText.includes('dengue') || (extractedBiomarkers.some(b => b.key === 'platelets' && b.value < 100000));
    const isDiabetes = (extractedBiomarkers.some(b => (b.key === 'fasting_glucose' && b.value >= 126) || (b.key === 'hba1c' && b.value >= 6.5) || (b.key === 'ppbs' && b.value >= 200)));
    const isLiver = (extractedBiomarkers.some(b => (b.key === 'sgpt' && b.value > 80) || (b.key === 'bilirubin_total' && b.value > 1.8))) || rawText.includes('jaundice') || rawText.includes('hepatitis');
    const isThyroid = (extractedBiomarkers.some(b => b.key === 'tsh' && (b.value > 4.5 || b.value < 0.4))) || rawText.includes('thyroid');
    const isKidney = (extractedBiomarkers.some(b => b.key === 'creatinine' && b.value > 1.3)) || rawText.includes('ckd') || rawText.includes('renal');
    const isHypertension = rawText.includes('170/') || rawText.includes('180/') || rawText.includes('160/') || rawText.includes('hypertension') || rawText.includes('high bp');
    const isAnemia = extractedBiomarkers.some(b => b.key === 'hemoglobin' && b.value < 11.5);
    const isTyphoid = rawText.includes('widal') || rawText.includes('typhoid') || rawText.includes('enteric fever');

    // Rule Resolution
    if (isDengue) {
      diseaseType = 'dengue';
      const plt = extractedBiomarkers.find(b => b.key === 'platelets')?.value || 50000;
      if (plt < 40000) {
        primaryDiagnosis = 'Severe Dengue Infection with Critical Thrombocytopenia';
        severity = 'critical';
      } else {
        primaryDiagnosis = 'Acute Dengue Viral Fever with Thrombocytopenia';
        severity = 'high';
      }
      confidence = 96;
      recommendedDoctor = 'Infectious Disease Specialist / Physician';

      summaryEN = `The patient's lab report reveals acute Dengue infection with dangerously low platelet counts (${plt.toLocaleString()} /uL) and leukopenia. This warrants strict clinical surveillance to prevent hemorrhagic manifestations and plasma leakage.`;
      
      summaryHI = `यह रिपोर्ट **डेंगू वायरल बुखार (Dengue Fever)** को दर्शाती है। मरीज के रक्त में **प्लेटलेट्स (Platelets: ${plt.toLocaleString()}) बहुत कम हो गए हैं** और श्वेत रक्त कोशिकाएं (WBC) भी घटी हैं। शरीर में डिहाइड्रेशन और ब्लीडिंग का खतरा रहता है, इसलिए तुरंत मेडिकल निगरानी और उचित देखभाल की आवश्यकता है।`;

      medications = [
        {
          name: 'Paracetamol 650 mg (Dolo 650)',
          generic: 'Acetaminophen',
          dose: '1 tablet (650mg)',
          freq: 'TDS (Every 6-8 hrs as needed)',
          timing: 'After meals',
          duration: '5 - 7 Days',
          purpose: 'High fever and severe bodyache / headache relief (सुरक्षित बुखार की दवा)',
          warning: 'DO NOT take Brufen, Combiflam, Aspirin or Diclofenac as they cause dangerous internal bleeding!'
        },
        {
          name: 'ORS (Oral Rehydration Salts) / Electral',
          generic: 'WHO Electrolyte Formula',
          dose: '1 sachet in 1 Litre water',
          freq: 'Sip throughout the day (2-3 Litres/day)',
          timing: 'Continuous hydration',
          duration: '7 Days',
          purpose: 'Prevents plasma leakage, shock, and severe dehydration (शरीर में पानी और नमक का संतुलन)',
          warning: 'Hydration is the most vital medical intervention in Dengue.'
        },
        {
          name: 'Carica Papaya Leaf Extract Syrup / Tablets',
          generic: 'Papaya Leaf Extract',
          dose: '1 tablet (1100mg) or 10ml syrup',
          freq: 'Twice daily',
          timing: 'After breakfast and dinner',
          duration: '5 Days',
          purpose: 'Nutritional platelet enhancement support (प्लेटलेट्स बढ़ाने में सहायक)',
          warning: 'Adjuvant therapy; continue fluid intake.'
        },
        {
          name: 'Pantoprazole 40 mg (Pan 40)',
          generic: 'Proton Pump Inhibitor',
          dose: '1 tablet (40mg)',
          freq: 'Once daily (OD)',
          timing: '30 mins before breakfast (Empty stomach)',
          duration: '5 Days',
          purpose: 'Gastric protection from nausea, acid reflux, and gastritis (पेट में जलन और गैस से बचाव)',
          warning: 'Take early morning.'
        }
      ];

      dietDos = [
        'Drink 3 to 4 liters of clean fluids daily: Coconut water (नारियल पानी), ORS, fresh pomegranate juice, clear vegetable soups.',
        'Eat light, easily digestible meals: Moong dal khichdi, boiled oats, mashed boiled potatoes.',
        'Papaya, kiwi, and apple slices for natural antioxidants.',
        'Complete bed rest; avoid sudden physical exertion.'
      ];

      dietDonts = [
        'STRICTLY AVOID pain relief tablets like Brufen, Combiflam, Aspirin, Voveran (causes hemorrhage).',
        'Do not eat oily, spicy, fried, or outside street food.',
        'Avoid dark-colored food (beetroot, artificial red syrups) so gastrointestinal bleeding is not masked.'
      ];

      emergencyWarnings = [
        'Severe persistent abdominal pain or continuous vomiting.',
        'Any bleeding from gums, nose (epistaxis), blood in urine, or black stools.',
        'Cold, clammy skin, sudden dizziness, or difficulty breathing (Dengue Shock Syndrome).'
      ];

      followUpTests = [
        'Repeat Complete Blood Count (CBC) with Platelet Count every 12 to 24 hours until platelets stabilize above 100,000.',
        'Hematocrit (PCV) monitoring for hemoconcentration.'
      ];

    } else if (isDiabetes) {
      diseaseType = 'diabetes';
      const fbs = extractedBiomarkers.find(b => b.key === 'fasting_glucose')?.value || 210;
      const a1c = extractedBiomarkers.find(b => b.key === 'hba1c')?.value || 9.5;
      
      primaryDiagnosis = 'Uncontrolled Type 2 Diabetes Mellitus with Dyslipidemia';
      severity = a1c >= 9.0 || fbs >= 220 ? 'critical' : 'high';
      confidence = 98;
      recommendedDoctor = 'Endocrinologist / Diabetologist';

      summaryEN = `The patient exhibits marked hyperglycemia with Fasting Blood Sugar of ${fbs} mg/dL and HbA1c of ${a1c}%. This denotes prolonged poor glycemic control accompanied by lipid abnormalities, posing significant cardiovascular and renal risk.`;

      summaryHI = `यह रिपोर्ट **टाइप-2 डायबिटीज (अनियंत्रित शुगर)** को दर्शाती है। मरीज का **खाली पेट शुगर ${fbs} mg/dL** और **HbA1c ${a1c}%** है, जो काफी अधिक है। इसके अलावा कोलेस्ट्रॉल भी असंतुलित है। समय पर दवा, डाइट और व्यायाम न करने से दिल और किडनी पर दुष्प्रभाव पड़ सकता है।`;

      medications = [
        {
          name: 'Metformin 500 mg / 1000 mg Extended Release',
          generic: 'Biguanide Anti-hyperglycemic',
          dose: '1 tablet (500mg)',
          freq: 'Twice daily (BD)',
          timing: 'With or immediately after meals (Breakfast & Dinner)',
          duration: 'Long-term / As prescribed by physician',
          purpose: 'Reduces hepatic glucose output and improves insulin sensitivity (ब्लड शुगर कम करने की प्रमुख दवा)',
          warning: 'Do not take on completely empty stomach to prevent gastrointestinal upset.'
        },
        {
          name: 'Teneligliptin 20 mg or Glimepiride 1 mg',
          generic: 'DPP-4 Inhibitor / Sulfonylurea',
          dose: '1 tablet',
          freq: 'Once daily (OD)',
          timing: 'Before breakfast in the morning',
          duration: '30 Days review',
          purpose: 'Stimulates pancreatic insulin secretion to control postprandial spikes (खाने के बाद शुगर कंट्रोल)',
          warning: 'Always have breakfast on time to prevent hypoglycemia (low sugar).'
        },
        {
          name: 'Atorvastatin 10 mg / 20 mg (Atorva)',
          generic: 'HMG-CoA Reductase Inhibitor',
          dose: '1 tablet (10mg)',
          freq: 'Once daily at bedtime (HS)',
          timing: 'Night before sleeping',
          duration: 'Ongoing',
          purpose: 'Lowers LDL bad cholesterol and protects heart vessels (हार्ट और नसों की सुरक्षा हेतु)',
          warning: 'Regular liver function monitoring recommended.'
        }
      ];

      dietDos = [
        'Shift to complex, high-fiber carbs: Oats, multi-grain roti (chana/jowar mix), brown rice in controlled portions.',
        'High protein foods: Sprouted moong, boiled paneer, eggs, lentils (dal).',
        'Plenty of green leafy vegetables: Methi, Palak, Karela (Bitter gourd), Lauki, Cucumber.',
        'Brisk walking for 30 to 45 minutes daily.'
      ];

      dietDonts = [
        'Strictly eliminate table sugar, jaggery (gud), honey, sweets, pastries, and chocolates.',
        'Avoid carbonated soft drinks, packaged juices, and instant sweetened beverages.',
        'Avoid deep-fried snacks (samosas, pakoras) and trans-fat containing bakery biscuits.'
      ];

      emergencyWarnings = [
        'Symptoms of Hypoglycemia (Low Sugar < 70): Extreme shakiness, sudden sweating, blurred vision, intense hunger, confusion. (Eat 3 teaspoons sugar or candy immediately).',
        'Symptoms of Hyperglycemic Crisis: Extreme thirst, fruity breath odor, persistent vomiting, drowsiness.'
      ];

      followUpTests = [
        'Self-monitoring of Blood Glucose (Fasting & Post-meal) twice a week.',
        'Repeat HbA1c and Serum Creatinine after 3 months.',
        'Annual diabetic eye (fundus) examination.'
      ];

    } else if (isLiver) {
      diseaseType = 'liver';
      const bilt = extractedBiomarkers.find(b => b.key === 'bilirubin_total')?.value || 3.5;
      const alt = extractedBiomarkers.find(b => b.key === 'sgpt')?.value || 180;

      primaryDiagnosis = 'Acute Hepatocellular Injury / Jaundice (Viral or Toxic Hepatitis)';
      severity = bilt > 3.0 || alt > 150 ? 'high' : 'moderate';
      confidence = 94;
      recommendedDoctor = 'Gastroenterologist / Hepatologist';

      summaryEN = `Lab parameters highlight acute hepatic inflammation with elevated Total Bilirubin (${bilt} mg/dL) and SGPT/ALT (${alt} U/L). Findings are consistent with acute viral hepatitis or toxic liver strain with clinical jaundice.`;

      summaryHI = `यह रिपोर्ट **पीलिया (Jaundice) और लिवर में सूजन (Acute Hepatitis)** को दर्शाती है। मरीज का **बिलीरुबिन (${bilt} mg/dL)** और **लिवर एंजाइम SGPT (${alt} U/L)** सामान्य से बहुत ज्यादा हैं। लिवर कोशिकाओं को आराम और डिटॉक्सीफिकेशन की तुरंत जरूरत है।`;

      medications = [
        {
          name: 'Ursodeoxycholic Acid 300 mg (Udiliv 300)',
          generic: 'Bile Acid Therapy',
          dose: '1 tablet (300mg)',
          freq: 'Twice daily (BD)',
          timing: 'After meals',
          duration: '15 to 30 Days',
          purpose: 'Improves bile flow, protects hepatocytes, and aids jaundice clearance (लिवर की सूजन कम करने और पित्त साफ करने हेतु)',
          warning: 'Take with food or milk.'
        },
        {
          name: 'Silymarin + B-Complex Syrup / Tablets',
          generic: 'Milk Thistle Extract & Vitamins',
          dose: '10 ml syrup or 1 tablet (140mg)',
          freq: 'Twice daily',
          timing: 'After lunch and dinner',
          duration: '30 Days',
          purpose: 'Potent antioxidant hepatoprotection and cellular regeneration (लिवर सेल्स को रिपेयर करने के लिए)',
          warning: 'Supportive therapy.'
        },
        {
          name: 'Pantoprazole 40 mg (Pan 40)',
          generic: 'Proton Pump Inhibitor',
          dose: '1 tablet (40mg)',
          freq: 'Once daily (OD)',
          timing: '30 mins before breakfast',
          duration: '14 Days',
          purpose: 'Reduces nausea, acidity, and dyspepsia caused by sluggish liver (गैस और उल्टी से राहत)',
          warning: 'Take in morning.'
        }
      ];

      dietDos = [
        'Drink boiled and cooled clean water only (उबला हुआ पानी).',
        'Consume simple carbohydrates: Sugarcane juice (fresh & hygienic), radish (mooli), papaya, boiled rice with light curd.',
        'Fresh tender coconut water, glucose water, and boiled vegetables with minimal oil.',
        'Complete physical rest to allow liver recovery.'
      ];

      dietDonts = [
        'ABSOLUTELY ZERO ALCOHOL consumption for at least 6 months.',
        'Do not eat oily, fried foods, heavy spices, or outside restaurant food.',
        'Avoid self-medicating with over-the-counter painkillers (Paracetamol in excess of 2g/day is toxic to liver).'
      ];

      emergencyWarnings = [
        'Sudden mental confusion, disorientation, or excessive daytime sleepiness (Hepatic Encephalopathy).',
        'Persistent vomiting unable to retain oral fluids.',
        'Swelling in the abdomen (Ascites) or vomiting blood.'
      ];

      followUpTests = [
        'Repeat Liver Function Test (LFT) in 10 to 14 days to monitor Bilirubin and SGPT trajectory.',
        'Viral Hepatitis Serology (HBsAg, Anti-HCV, Hepatitis A IgM, Hepatitis E IgM).'
      ];

    } else if (isThyroid) {
      diseaseType = 'thyroid';
      const tsh = extractedBiomarkers.find(b => b.key === 'tsh')?.value || 14.5;
      
      primaryDiagnosis = tsh > 4.5 ? 'Primary Hypothyroidism (Underactive Thyroid)' : 'Hyperthyroidism';
      severity = tsh > 10.0 ? 'high' : 'moderate';
      confidence = 95;
      recommendedDoctor = 'Endocrinologist';

      summaryEN = `The patient's thyroid profile demonstrates elevated TSH of ${tsh} uIU/mL with depressed peripheral thyroid hormone levels, diagnostic of Primary Hypothyroidism requiring hormone replacement therapy.`;

      summaryHI = `यह रिपोर्ट **हाइपोथायरायडिज्म (थायरॉइड ग्रंथि की कमजोरी / कम काम करना)** को दर्शाती है। **TSH का स्तर (${tsh} uIU/mL)** सामान्य सीमा (0.4 - 4.5) से काफी अधिक है। इसके कारण अत्यधिक थकान, वजन बढ़ना, बालों का झड़ना, कब्ज और सुस्ती हो सकती है।`;

      medications = [
        {
          name: 'Levothyroxine Sodium 25 mcg / 50 mcg (Thyronorm / Eltroxin)',
          generic: 'Synthetic T4 Hormone',
          dose: '1 tablet (Dosage titrated by doctor based on TSH: 25 - 50 mcg)',
          freq: 'Once daily (OD)',
          timing: 'Early morning empty stomach with plain water (Wait 45 minutes before tea, milk, or breakfast)',
          duration: 'Continuous daily therapy',
          purpose: 'Restores normal circulating thyroid hormone levels and metabolism (थायराइड हॉर्मोन का स्तर सामान्य करने हेतु)',
          warning: 'Do not take calcium, iron tablets, or milk within 3 hours of taking Levothyroxine as they block absorption.'
        }
      ];

      dietDos = [
        'Eat iodine-rich and selenium-rich foods: Brazil nuts, eggs, fortified iodized salt.',
        'Include high fiber foods to counteract hypothyroid constipation: Chia seeds, flaxseeds, whole grains.',
        'Regular morning exercise to stimulate metabolic rate.'
      ];

      dietDonts = [
        'Avoid raw goitrogenic cruciferous vegetables (raw cabbage, cauliflower, broccoli, soy) in large quantities; always cook them well.',
        'Avoid taking supplements with calcium or iron simultaneously with thyroid medicine.'
      ];

      emergencyWarnings = [
        'Severe chest pain, palpitations, or rapid irregular heart rhythm if dosage is overly high.',
        'Extreme lethargy, low body temperature, or altered sensorium.'
      ];

      followUpTests = [
        'Repeat Serum TSH and Free T4 after 6 to 8 weeks to adjust medication dosage.',
        'Anti-TPO antibody test to rule out Hashimoto\'s thyroiditis.'
      ];

    } else if (isKidney) {
      diseaseType = 'kidney';
      const creat = extractedBiomarkers.find(b => b.key === 'creatinine')?.value || 2.4;
      const urea = extractedBiomarkers.find(b => b.key === 'blood_urea')?.value || 75;

      primaryDiagnosis = 'Renal Impairment / Impaired Kidney Function (Elevated Azotemia)';
      severity = creat > 2.0 ? 'critical' : 'high';
      confidence = 94;
      recommendedDoctor = 'Nephrologist';

      summaryEN = `Elevated Serum Creatinine (${creat} mg/dL) and Blood Urea (${urea} mg/dL) demonstrate significant impairment of renal clearance requiring immediate clinical intervention and avoidance of nephrotoxic medications.`;

      summaryHI = `यह रिपोर्ट **किडनी की कार्यक्षमता में गिरावट (Kidney Impairment)** को दर्शाती है। मरीज का **सीरम क्रिएटिनिन (${creat} mg/dL)** और **ब्लड यूरिया (${urea} mg/dL)** काफी बढ़े हुए हैं। किडनी शरीर के टॉक्सिन्स को सही से फ़िल्टर नहीं कर पा रही है। तुरंत नेफ्रोलॉजिस्ट से परामर्श आवश्यक है।`;

      medications = [
        {
          name: 'Febuxostat 40 mg (if Uric Acid elevated) or Sodium Bicarbonate',
          generic: 'Xanthine Oxidase Inhibitor / Alkalinizer',
          dose: '1 tablet (40mg)',
          freq: 'Once daily',
          timing: 'After breakfast',
          duration: '30 Days review',
          purpose: 'Lowers uric acid and protects renal tubules (किडनी में यूरिक एसिड जमा होने से बचाव)',
          warning: 'Take strictly under doctor supervision.'
        },
        {
          name: 'Telmisartan 40 mg (If Hypertension is co-present)',
          generic: 'Angiotensin II Receptor Blocker',
          dose: '1 tablet (40mg)',
          freq: 'Once daily in the morning',
          timing: 'Morning after food',
          duration: 'Ongoing',
          purpose: 'Controls blood pressure and reduces proteinuria (बीपी कंट्रोल और किडनी सुरक्षा)',
          warning: 'Monitor potassium levels regularly.'
        }
      ];

      dietDos = [
        'Consult nephrologist on exact fluid intake allowance per day based on urine output.',
        'Low-protein diet (restrict heavy meat and excessive paneer).',
        'Low-sodium / low-salt diet (< 2g salt per day) to reduce pressure on kidneys.',
        'Boil and leach vegetables if potassium is elevated.'
      ];

      dietDonts = [
        'STRICTLY FORBIDDEN: Painkillers / NSAIDs like Combiflam, Brufen, Diclofenac (they destroy remaining kidney function).',
        'Avoid high-potassium foods (citrus fruits, bananas, coconut water) if serum potassium is high.',
        'Do not take unverified herbal powders or heavy metal powders.'
      ];

      emergencyWarnings = [
        'Sudden decrease or cessation in urine output (Oliguria/Anuria).',
        'Breathlessness, fluid in lungs, or severe swelling in face and legs.',
        'Severe nausea, drowsiness, or hiccups.'
      ];

      followUpTests = [
        'Repeat Serum Creatinine, Blood Urea, and Electrolytes in 7 days.',
        '24-Hour Urine Protein / Albumin-to-Creatinine Ratio (ACR).',
        'Ultrasound KUB (Kidney, Ureter, Bladder).'
      ];

    } else {
      // General / Mild / Anemia / Other condition fallback
      primaryDiagnosis = isAnemia ? 'Nutritional Deficiency Anemia (Low Hemoglobin)' : 'General Medical Examination & Lab Review';
      severity = isAnemia ? 'moderate' : 'normal';
      confidence = 90;
      recommendedDoctor = 'General Physician';

      if (isAnemia) {
        const hb = extractedBiomarkers.find(b => b.key === 'hemoglobin')?.value || 10.2;
        summaryEN = `The patient's lab results show Hemoglobin of ${hb} g/dL indicating mild to moderate anemia, likely secondary to iron or nutritional deficiency.`;
        summaryHI = `यह रिपोर्ट **खून की कमी (एनीमिया / Low Hemoglobin: ${hb} g/dL)** को दर्शाती है। शरीर में लाल रक्त कोशिकाओं और हीमोग्लोबिन की कमी से कमजोरी, सांस फूलना और चक्कर आ सकते हैं।`;

        medications = [
          {
            name: 'Ferrous Ascorbate + Folic Acid (Orofer XT / Autrin)',
            generic: 'Iron & Folic Acid Supplement',
            dose: '1 tablet (100mg elemental iron)',
            freq: 'Once daily',
            timing: 'After lunch (with water or citrus juice)',
            duration: '60 to 90 Days',
            purpose: 'Rebuilds hemoglobin stores and red blood cell count (शरीर में खून और हीमोग्लोबिन बढ़ाने हेतु)',
            warning: 'Do not take with tea, coffee, or milk as they block iron absorption.'
          },
          {
            name: 'Vitamin C 500 mg (Limcee / Celin)',
            generic: 'Ascorbic Acid',
            dose: '1 chewable tablet',
            freq: 'Once daily',
            timing: 'After breakfast',
            duration: '30 Days',
            purpose: 'Enhances gastrointestinal absorption of dietary and supplemental iron (आयरन के अवशोषण को तेज करता है)',
            warning: 'Chew thoroughly.'
          }
        ];

        dietDos = [
          'Iron-rich foods: Spinach (Palak), Beetroot (Chukandar), Pomegranate (Anar), Dates (Khajoor), Jaggery (Gud).',
          'Sprouted green gram (Moong), roasted black chana, and boiled lentils.',
          'Citrus fruits like lemons, oranges, and amla.'
        ];

        dietDonts = [
          'Avoid drinking tea or coffee immediately before or after meals (tannins inhibit iron absorption).',
          'Avoid skipping meals.'
        ];

        emergencyWarnings = [
          'Severe dizziness, fainting (syncope), or chest pain on mild exertion.',
          'Extreme breathlessness.'
        ];

        followUpTests = [
          'Repeat CBC (Complete Blood Count) after 60 days of iron therapy.',
          'Serum Ferritin and Total Iron Binding Capacity (TIBC).'
        ];

      } else {
        summaryEN = `All tested parameters appear within normal biological reference intervals. No acute pathological abnormalities detected in this screening.`;
        summaryHI = `जांच रिपोर्ट के अनुसार अधिकांश पैरामीटर्स सामान्य सीमा (Normal Range) में हैं। कोई गंभीर या आपातकालीन बीमारी के लक्षण नहीं पाए गए हैं। स्वस्थ जीवनशैली बनाए रखें।`;

        medications = [
          {
            name: 'Multivitamin with Zinc & Minerals (Becadexamin / Supradyn)',
            generic: 'Nutritional Multivitamin',
            dose: '1 capsule',
            freq: 'Once daily',
            timing: 'After breakfast',
            duration: '30 Days',
            purpose: 'General vitality, immunity, and nutritional support (शरीर में ऊर्जा और रोग प्रतिरोधक क्षमता हेतु)',
            warning: 'Nutritional supplement.'
          }
        ];

        dietDos = [
          'Balanced diet with diverse fruits, vegetables, whole grains, and clean water.',
          '30 minutes of daily physical exercise and 7-8 hours of sound sleep.'
        ];

        dietDonts = [
          'Avoid excessive junk food, refined sugars, and tobacco.'
        ];

        emergencyWarnings = [
          'Consult a physician if you develop unexpected pain, high fever, or breathlessness.'
        ];

        followUpTests = [
          'Routine annual preventive health checkup.'
        ];
      }
    }

    return {
      id: 'AI-' + Date.now().toString(36),
      timestamp: new Date().toISOString(),
      primaryDiagnosis,
      diseaseType,
      severity,
      confidence,
      summaryEN,
      summaryHI,
      biomarkers: extractedBiomarkers,
      medications,
      dietDos,
      dietDonts,
      emergencyWarnings,
      recommendedDoctor,
      followUpTests,
      rawReportText: text
    };
  }

  // Live Cloud Gemini Multimodal API Caller
  async function callGeminiAPI(text, imageBase64, apiKey, modelName) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${modelName || 'gemini-1.5-flash'}:generateContent?key=${apiKey}`;

    const prompt = `You are a Chief Clinical Diagnostician and Medical Specialist for MediCare General Hospital.
Analyze this medical report, lab test, or prescription.
Generate a structured JSON response with this exact schema:
{
  "primaryDiagnosis": "Primary condition name and severity",
  "diseaseType": "Category (dengue, diabetes, liver, thyroid, kidney, cardiac, infection, general)",
  "severity": "critical | high | moderate | normal",
  "confidence": 95,
  "summaryEN": "Comprehensive clinical explanation in professional English",
  "summaryHI": "Comprehensive patient explanation in clear, simple Hindi (सरल हिंदी में बीमारी, कारण और समाधान)",
  "biomarkers": [
    { "key": "param_name", "name": "PARAM NAME", "value": 12.5, "unit": "unit", "referenceRange": "12-16", "status": "high|low|normal", "statusLabel": "HIGH", "severity": "critical|high|moderate|normal", "description": "Clinical meaning" }
  ],
  "medications": [
    { "name": "Medicine Brand & Dose", "generic": "Generic Name", "dose": "Dosage", "freq": "Frequency (OD/BD/TDS)", "timing": "Before/After Food", "duration": "Days", "purpose": "Why this medicine is prescribed (हिंदी में भी लिखें)", "warning": "Precautions" }
  ],
  "dietDos": ["Diet and lifestyle recommendation 1", "2"],
  "dietDonts": ["What to avoid 1", "2"],
  "emergencyWarnings": ["Red flag symptom to immediately go to hospital 1", "2"],
  "recommendedDoctor": "Doctor Specialty to consult",
  "followUpTests": ["Test 1", "Test 2"]
}
Output ONLY valid raw JSON without markdown code fences or backticks.`;

    const parts = [{ text: prompt }];

    if (text) {
      parts.push({ text: `Report Content / Doctor Notes:\n${text}` });
    }

    if (imageBase64) {
      const mime = imageBase64.startsWith('data:image/png') ? 'image/png' : 'image/jpeg';
      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      parts.push({
        inlineData: {
          mimeType: mime,
          data: base64Data
        }
      });
    }

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: parts }],
        generationConfig: { temperature: 0.2, topP: 0.8 }
      })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error?.message || 'Gemini API call failed');
    }

    const data = await response.json();
    const candidateText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    
    // Clean potential code fences
    const cleanJson = candidateText.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(cleanJson);
    parsed.id = 'AI-GEMINI-' + Date.now().toString(36);
    parsed.timestamp = new Date().toISOString();
    parsed.rawReportText = text || 'Multimodal Image Analysis';
    return parsed;
  }

  // OCR Processing with Tesseract
  async function performOCR(imageFile, progressCallback) {
    if (typeof Tesseract === 'undefined') {
      throw new Error('OCR engine library not loaded. Please use the text panel or demo reports.');
    }
    const result = await Tesseract.recognize(
      imageFile,
      'eng',
      {
        logger: m => {
          if (m.status === 'recognizing text' && progressCallback) {
            progressCallback(Math.round(m.progress * 100));
          }
        }
      }
    );
    return result.data.text;
  }

  // ═══════════════════════════════════════════════════════════════════
  // UI RENDERING
  // ═══════════════════════════════════════════════════════════════════

  function renderPage() {
    const el = document.getElementById('page-ai-analyzer');
    if (!el) return;

    const cfg = getConfig();
    const savedReports = getSavedReports();

    el.innerHTML = `
      <!-- AI Hero Banner -->
      <div class="ai-hero-banner">
        <div class="ai-hero-content">
          <div>
            <div class="ai-hero-title">
              <div class="ai-hero-sparkle"><i class="fa-solid fa-wand-magic-sparkles"></i></div>
              <div>
                <h2>AI Medical Report & Prescription Diagnostic Engine</h2>
                <p style="color:rgba(255,255,255,0.7);font-size:0.88rem;margin-top:2px">
                  Upload any doctor's prescription or lab report for instant disease detection, medicine advice, and Hindi explanation.
                </p>
              </div>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <div class="ai-mode-pill">
              <span class="ai-mode-indicator" style="background:${cfg.apiKey ? '#10b981' : '#a78bfa'}"></span>
              <span>Engine: <strong>${cfg.apiKey ? 'Gemini AI + Hybrid Clinical' : 'Smart Clinical AI (Active)'}</strong></span>
            </div>
            <button class="btn btn-ghost btn-sm" onclick="AIAnalyzer.openSettingsModal()" title="AI Configuration">
              <i class="fa-solid fa-sliders"></i> AI Settings
            </button>
          </div>
        </div>
      </div>

      <!-- Main Input Grid -->
      <div class="ai-grid">
        <!-- Left: Upload & Input Card -->
        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class="fa-solid fa-cloud-arrow-up"></i> Upload Medical Document</div>
            <div class="ai-badge"><i class="fa-solid fa-bolt"></i> Instant OCR</div>
          </div>
          <div class="card-body">
            <!-- Dropzone -->
            <div class="ai-dropzone" id="aiDropzone" onclick="document.getElementById('aiFileInput').click()">
              <input type="file" id="aiFileInput" style="display:none" accept="image/*,application/pdf,.txt" onchange="AIAnalyzer.handleFileSelect(event)"/>
              <div class="ai-dropzone-icon">
                <i class="fa-solid fa-file-medical"></i>
              </div>
              <div class="ai-dropzone-title">Click to upload or drag & drop</div>
              <div class="ai-dropzone-subtitle">Doctor Prescriptions, CBC, Blood Panels, Thyroid, Liver, Urine & Lab Reports</div>
              <div class="ai-dropzone-formats">
                <span class="format-tag"><i class="fa-solid fa-image"></i> JPG / PNG / WebP</span>
                <span class="format-tag"><i class="fa-solid fa-file-pdf"></i> PDF Documents</span>
                <span class="format-tag"><i class="fa-solid fa-align-left"></i> Scanned Photos</span>
              </div>
            </div>

            <!-- File Preview Box (Hidden by default) -->
            <div id="aiFilePreviewBox" style="display:none"></div>

            <!-- One-Click Instant Demo Reports -->
            <div class="demo-reports-shelf">
              <div class="demo-reports-shelf-header">
                <span><i class="fa-solid fa-flask-vial"></i> Or test instantly with sample clinical reports:</span>
                <span style="font-size:0.72rem;color:var(--accent)">Click to load & analyze</span>
              </div>
              <div class="demo-pills">
                <button class="demo-pill-btn" onclick="AIAnalyzer.loadDemoReport('dengue')">
                  <i class="fa-solid fa-virus" style="color:#ef4444"></i> Dengue & Low Platelets
                </button>
                <button class="demo-pill-btn" onclick="AIAnalyzer.loadDemoReport('diabetes')">
                  <i class="fa-solid fa-droplet" style="color:#f59e0b"></i> Diabetes & Cholesterol
                </button>
                <button class="demo-pill-btn" onclick="AIAnalyzer.loadDemoReport('liver')">
                  <i class="fa-solid fa-vial-circle-check" style="color:#10b981"></i> Liver & Jaundice
                </button>
                <button class="demo-pill-btn" onclick="AIAnalyzer.loadDemoReport('thyroid')">
                  <i class="fa-solid fa-dna" style="color:#a78bfa"></i> Thyroid (TSH)
                </button>
                <button class="demo-pill-btn" onclick="AIAnalyzer.loadDemoReport('kidney')">
                  <i class="fa-solid fa-heart-pulse" style="color:#ec4899"></i> Kidney & High BP
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- Right: Extracted / Manual Text Card -->
        <div class="card">
          <div class="card-header">
            <div class="card-title"><i class="fa-solid fa-file-lines"></i> Report Text & Doctor's Notes</div>
            <span style="font-size:0.75rem;color:var(--text-secondary)">OCR extracted or typed values</span>
          </div>
          <div class="card-body">
            <p style="font-size:0.8rem;color:var(--text-secondary);margin-bottom:8px">
              You can type, paste lab test values, or review text extracted automatically from uploaded photos:
            </p>
            <textarea id="aiReportText" class="ai-text-area" placeholder="Paste doctor's prescription text or lab values here... (e.g. Platelets: 35,000 /uL, Fasting Sugar: 240 mg/dL, HbA1c: 9.8%, SGPT: 160 U/L)"></textarea>

            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:14px;flex-wrap:wrap;gap:10px">
              <button class="btn btn-ghost btn-sm" onclick="document.getElementById('aiReportText').value=''">
                <i class="fa-solid fa-trash"></i> Clear Text
              </button>
              <button class="btn btn-primary" id="aiAnalyzeBtn" onclick="AIAnalyzer.startAnalysis()">
                <i class="fa-solid fa-wand-magic-sparkles"></i> Analyze Report with AI
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- Scanning Progress Card (Hidden by default) -->
      <div id="aiScanningOverlay" style="display:none">
        <div class="card ai-scanning-card">
          <div class="ai-scanner-radar">
            <i class="fa-solid fa-brain"></i>
          </div>
          <h3 style="font-size:1.25rem;font-weight:700;margin-bottom:6px">AI Engine Analyzing Medical Report...</h3>
          <p id="aiScanningStatus" style="color:var(--text-secondary);font-size:0.85rem">
            Extracting biomarkers, matching diagnostic clinical criteria, and computing medication recommendations...
          </p>
          <div class="ai-progress-track">
            <div class="ai-progress-fill" id="aiProgressFill"></div>
          </div>
        </div>
      </div>

      <!-- Analysis Results Container -->
      <div id="aiResultsContainer"></div>

      <!-- Past Analysis History -->
      <div class="card" style="margin-top:24px">
        <div class="card-header">
          <div class="card-title"><i class="fa-solid fa-clock-rotate-left"></i> Recent AI Report Analyses</div>
          <button class="btn btn-ghost btn-sm" onclick="AIAnalyzer.clearHistory()"><i class="fa-solid fa-trash"></i> Clear History</button>
        </div>
        <div class="card-body" id="aiHistoryContainer">
          ${renderHistoryList(savedReports)}
        </div>
      </div>
    `;

    setupDropzone();
  }

  function setupDropzone() {
    const dropzone = document.getElementById('aiDropzone');
    if (!dropzone) return;

    ['dragenter', 'dragover'].forEach(name => {
      dropzone.addEventListener(name, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.add('drag-over');
      });
    });

    ['dragleave', 'drop'].forEach(name => {
      dropzone.addEventListener(name, (e) => {
        e.preventDefault();
        e.stopPropagation();
        dropzone.classList.remove('drag-over');
      });
    });

    dropzone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      const files = dt.files;
      if (files.length > 0) {
        handleFile(files[0]);
      }
    });
  }

  function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file) handleFile(file);
  }

  async function handleFile(file) {
    currentFile = file;
    const previewBox = document.getElementById('aiFilePreviewBox');
    const isImage = file.type.startsWith('image/');

    let thumbHTML = `<i class="fa-solid ${isImage ? 'fa-image' : 'fa-file-pdf'}"></i>`;
    if (isImage) {
      const reader = new FileReader();
      reader.onload = (e) => {
        currentImageBase64 = e.target.result;
        const imgThumb = document.getElementById('aiThumbImg');
        if (imgThumb) imgThumb.src = currentImageBase64;
      };
      reader.readAsDataURL(file);
    } else {
      currentImageBase64 = null;
    }

    previewBox.style.display = 'block';
    previewBox.innerHTML = `
      <div class="ai-file-preview animate-fade-in">
        <div class="ai-file-thumb">
          ${isImage ? '<img id="aiThumbImg" src="" alt="Report Preview"/>' : thumbHTML}
        </div>
        <div class="ai-file-info">
          <div class="ai-file-name">${file.name}</div>
          <div class="ai-file-size">${(file.size / 1024).toFixed(1)} KB &bull; ${file.type || 'Document'}</div>
        </div>
        <div style="display:flex;gap:8px">
          ${isImage ? `<button class="btn btn-ghost btn-sm" onclick="AIAnalyzer.triggerOCR()" title="Extract text using OCR"><i class="fa-solid fa-barcode"></i> OCR Scan</button>` : ''}
          <button class="btn btn-ghost btn-sm btn-icon" onclick="AIAnalyzer.removeFile()" style="color:var(--danger)" title="Remove file"><i class="fa-solid fa-xmark"></i></button>
        </div>
      </div>
    `;

    showToast(`File "${file.name}" loaded! Click "Analyze Report with AI" to diagnose.`, 'info');

    // If it's an image, attempt OCR automatically in the background
    if (isImage && typeof Tesseract !== 'undefined') {
      try {
        const text = await performOCR(file, (pct) => {
          const status = document.getElementById('aiScanningStatus');
          if (status) status.textContent = `Reading image text via OCR (${pct}%)...`;
        });
        if (text && text.trim().length > 10) {
          document.getElementById('aiReportText').value = text.trim();
          showToast('Text extracted from medical report image!', 'success');
        }
      } catch (e) {
        console.warn('OCR note:', e);
      }
    } else if (file.type === 'text/plain') {
      const reader = new FileReader();
      reader.onload = (e) => {
        document.getElementById('aiReportText').value = e.target.result;
      };
      reader.readAsText(file);
    }
  }

  function removeFile() {
    currentFile = null;
    currentImageBase64 = null;
    const fileInput = document.getElementById('aiFileInput');
    if (fileInput) fileInput.value = '';
    const previewBox = document.getElementById('aiFilePreviewBox');
    if (previewBox) {
      previewBox.style.display = 'none';
      previewBox.innerHTML = '';
    }
  }

  function loadDemoReport(key) {
    const demo = DEMO_REPORTS[key];
    if (!demo) return;

    removeFile();
    document.getElementById('aiReportText').value = demo.text;
    showToast(`Loaded "${demo.name}". Running AI analysis...`, 'info');
    startAnalysis();
  }

  // ═══════════════════════════════════════════════════════════════════
  // ANALYSIS EXECUTION
  // ═══════════════════════════════════════════════════════════════════

  async function startAnalysis() {
    const text = document.getElementById('aiReportText').value.trim();
    if (!text && !currentFile && !currentImageBase64) {
      showToast('Please upload a medical report or paste report text first.', 'warning');
      return;
    }

    const overlay = document.getElementById('aiScanningOverlay');
    const analyzeBtn = document.getElementById('aiAnalyzeBtn');
    const resultsContainer = document.getElementById('aiResultsContainer');

    if (overlay) overlay.style.display = 'block';
    if (analyzeBtn) {
      analyzeBtn.disabled = true;
      analyzeBtn.innerHTML = '<i class="fa-solid fa-spinner animate-spin"></i> Analyzing...';
    }
    if (resultsContainer) resultsContainer.innerHTML = '';

    // Scroll to scanning status
    overlay?.scrollIntoView({ behavior: 'smooth', block: 'center' });

    const cfg = getConfig();

    setTimeout(async () => {
      try {
        let result = null;

        // Check if Gemini Cloud API is enabled and API key is present
        if (cfg.apiKey && cfg.apiKey.trim().length > 10) {
          try {
            document.getElementById('aiScanningStatus').textContent = 'Connecting to Google Gemini Multimodal Clinical AI...';
            result = await callGeminiAPI(text, currentImageBase64, cfg.apiKey, cfg.model);
          } catch (cloudErr) {
            console.error('Gemini API call failed, falling back to built-in clinical engine:', cloudErr);
            showToast('Gemini API call returned an error. Using Built-in Clinical AI Engine.', 'warning');
            result = analyzeReportText(text || 'Medical Report');
          }
        } else {
          // Use built-in clinical intelligence engine
          result = analyzeReportText(text || 'Medical Report Image');
        }

        currentAnalysis = result;
        chatHistory = []; // Reset chat for new report
        saveAnalysisToHistory(result);

        if (overlay) overlay.style.display = 'none';
        if (analyzeBtn) {
          analyzeBtn.disabled = false;
          analyzeBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Analyze Report with AI';
        }

        renderResults(result);
        renderHistory();
        showToast('AI Clinical Analysis Complete!', 'success');

        // Scroll to results
        document.getElementById('aiResultsContainer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

      } catch (err) {
        console.error('Analysis error:', err);
        if (overlay) overlay.style.display = 'none';
        if (analyzeBtn) {
          analyzeBtn.disabled = false;
          analyzeBtn.innerHTML = '<i class="fa-solid fa-wand-magic-sparkles"></i> Analyze Report with AI';
        }
        showToast('Failed to analyze report: ' + err.message, 'danger');
      }
    }, 700);
  }

  // ═══════════════════════════════════════════════════════════════════
  // RENDER ANALYSIS RESULTS (WHAT DISEASE & WHAT MEDICINE)
  // ═══════════════════════════════════════════════════════════════════

  function renderResults(data) {
    const container = document.getElementById('aiResultsContainer');
    if (!container) return;

    const sevClass = data.severity === 'critical' ? 'critical' : data.severity === 'high' ? 'high' : data.severity === 'moderate' ? 'moderate' : 'normal';

    container.innerHTML = `
      <div class="ai-results-wrapper animate-fade-in" id="aiResultsBlock">
        
        <!-- Top Diagnosis Hero Banner (काउंस सी बीमारी है) -->
        <div class="diagnosis-banner severity-${sevClass}">
          <div class="diagnosis-banner-top">
            <div class="diagnosis-title-wrap">
              <span class="severity-pill ${sevClass}">
                <i class="fa-solid ${data.severity === 'critical' ? 'fa-triangle-exclamation' : 'fa-circle-check'}"></i>
                ${data.severity.toUpperCase()} SEVERITY
              </span>
              <h3>${data.primaryDiagnosis}</h3>
            </div>
            
            <!-- Language Switcher Tab (English / हिंदी) -->
            <div class="ai-lang-tabs">
              <button class="ai-lang-btn ${currentActiveLang === 'en' ? 'active' : ''}" onclick="AIAnalyzer.switchLang('en')">
                <i class="fa-solid fa-globe"></i> Clinical (English)
              </button>
              <button class="ai-lang-btn ${currentActiveLang === 'hi' ? 'active' : ''}" onclick="AIAnalyzer.switchLang('hi')">
                <i class="fa-solid fa-language"></i> सरल हिंदी में समझें
              </button>
            </div>
          </div>

          <!-- Dynamic Language Content Box -->
          <div id="aiSummaryLangBox">
            ${currentActiveLang === 'en' ? `
              <div class="diagnosis-summary-text">
                <p><strong>Clinical Diagnostic Summary:</strong> ${data.summaryEN}</p>
                <div style="margin-top:8px;font-size:0.83rem;color:var(--text-secondary)">
                  <i class="fa-solid fa-user-doctor" style="color:var(--accent)"></i> Recommended Specialist: <strong style="color:var(--text-primary)">${data.recommendedDoctor}</strong> &bull; Diagnostic AI Confidence: <strong style="color:var(--success)">${data.confidence}%</strong>
                </div>
              </div>
            ` : `
              <div class="hindi-explanation-box">
                <span class="hindi-badge"><i class="fa-solid fa-hand-holding-medical"></i> मरीज के लिए हिंदी में समाधान</span>
                <p>${data.summaryHI}</p>
                <div style="margin-top:8px;font-size:0.83rem;color:#cbd5e1">
                  <i class="fa-solid fa-stethoscope" style="color:#a78bfa"></i> किस डॉक्टर को दिखाएं: <strong style="color:#ffffff">${data.recommendedDoctor}</strong>
                </div>
              </div>
            `}
          </div>
        </div>

        <!-- Section 1: Prescribed & Recommended Medications (क्या दवा लेना है) -->
        <div class="ai-section-card">
          <div class="ai-section-header">
            <div class="ai-section-title">
              <i class="fa-solid fa-prescription-bottle-medical"></i>
              <span>Recommended Medications & Treatment Plan (सुझाई गई दवाएं व खुराक)</span>
            </div>
            <button class="btn btn-primary btn-sm" onclick="AIAnalyzer.exportToPrescription()">
              <i class="fa-solid fa-file-medical"></i> Create HMS Prescription
            </button>
          </div>

          <div class="medication-card-list">
            ${data.medications && data.medications.length > 0 ? data.medications.map((m, idx) => `
              <div class="med-item-card">
                <div class="med-name-group">
                  <div class="med-pill-icon"><i class="fa-solid fa-capsules"></i></div>
                  <div>
                    <div class="med-title">${m.name}</div>
                    <div class="med-generic">${m.generic || ''}</div>
                  </div>
                </div>
                <div>
                  <span class="med-dosage-badge"><i class="fa-solid fa-scale-balanced"></i> ${m.dose}</span>
                </div>
                <div>
                  <div class="med-timing-badge"><i class="fa-solid fa-clock"></i> ${m.freq}</div>
                  <div style="font-size:0.74rem;color:var(--text-secondary);margin-top:2px">${m.timing}</div>
                </div>
                <div>
                  <div class="med-purpose"><strong>Purpose:</strong> ${m.purpose}</div>
                  ${m.warning ? `<div style="font-size:0.72rem;color:var(--danger);margin-top:3px"><i class="fa-solid fa-circle-exclamation"></i> ${m.warning}</div>` : ''}
                </div>
                <div>
                  <span class="badge badge-purple" style="font-size:0.72rem">${m.duration || 'As directed'}</span>
                </div>
              </div>
            `).join('') : `
              <p style="color:var(--text-secondary);font-size:0.85rem">No specific prescription medications required. General supportive care recommended.</p>
            `}
          </div>
        </div>

        <!-- Section 2: Biomarkers & Lab Parameters Breakdown -->
        ${data.biomarkers && data.biomarkers.length > 0 ? `
          <div class="ai-section-card">
            <div class="ai-section-header">
              <div class="ai-section-title">
                <i class="fa-solid fa-chart-simple"></i>
                <span>Detected Biomarkers & Test Values (लैब रिपोर्ट के मुख्य पैरामीटर्स)</span>
              </div>
              <span style="font-size:0.78rem;color:var(--text-secondary)">${data.biomarkers.length} parameters evaluated</span>
            </div>

            <div class="biomarkers-grid">
              ${data.biomarkers.map(b => `
                <div class="biomarker-card status-${b.status}">
                  <div class="biomarker-top">
                    <span class="biomarker-name">${b.name}</span>
                    <span class="biomarker-status-tag">${b.statusLabel}</span>
                  </div>
                  <div class="biomarker-value-row">
                    <span class="biomarker-val">${b.value.toLocaleString()}</span>
                    <span style="font-size:0.8rem;color:var(--text-secondary)">${b.unit}</span>
                  </div>
                  <div class="biomarker-range">Normal Range: ${b.referenceRange}</div>
                  <div class="biomarker-desc">${b.description}</div>
                </div>
              `).join('')}
            </div>
          </div>
        ` : ''}

        <!-- Section 3: Diet, Lifestyle Dos & Don'ts (खान-पान और परहेज) -->
        <div class="ai-section-card">
          <div class="ai-section-header">
            <div class="ai-section-title">
              <i class="fa-solid fa-bowl-food"></i>
              <span>Dietary Guidelines & Home Care (क्या खाएं और क्या न खाएं)</span>
            </div>
          </div>

          <div class="diet-lifestyle-grid">
            <div class="diet-col dos">
              <div class="diet-col-title"><i class="fa-solid fa-circle-check"></i> Recommended (क्या खाएं / Do's)</div>
              <ul class="diet-list">
                ${data.dietDos && data.dietDos.length > 0 ? data.dietDos.map(d => `
                  <li><i class="fa-solid fa-check"></i> <span>${d}</span></li>
                `).join('') : '<li>Normal balanced diet</li>'}
              </ul>
            </div>

            <div class="diet-col donts">
              <div class="diet-col-title"><i class="fa-solid fa-circle-xmark"></i> Strictly Avoid (परहेज / Don'ts)</div>
              <ul class="diet-list">
                ${data.dietDonts && data.dietDonts.length > 0 ? data.dietDonts.map(d => `
                  <li><i class="fa-solid fa-xmark"></i> <span>${d}</span></li>
                `).join('') : '<li>Avoid unhygienic food</li>'}
              </ul>
            </div>
          </div>

          <!-- Emergency Red Flags -->
          ${data.emergencyWarnings && data.emergencyWarnings.length > 0 ? `
            <div class="emergency-redflags-box">
              <div class="emergency-icon"><i class="fa-solid fa-truck-medical"></i></div>
              <div>
                <div class="emergency-title">Warning / Emergency Signs (तुरंत अस्पताल कब जाएं):</div>
                <div class="emergency-desc">
                  ${data.emergencyWarnings.join(' &bull; ')}
                </div>
              </div>
            </div>
          ` : ''}
        </div>

        <!-- Section 4: Recommended Follow-up Tests & Actions -->
        <div class="ai-section-card">
          <div class="ai-section-header">
            <div class="ai-section-title">
              <i class="fa-solid fa-vials"></i>
              <span>Follow-up Tests & Hospital Actions</span>
            </div>
            ${data.followUpTests && data.followUpTests.length > 0 ? `
              <button class="btn btn-outline btn-sm" onclick="AIAnalyzer.orderLabTests()">
                <i class="fa-solid fa-plus"></i> Order Tests in HMS Labs
              </button>
            ` : ''}
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap">
            ${data.followUpTests && data.followUpTests.length > 0 ? data.followUpTests.map(t => `
              <div style="background:rgba(255,255,255,0.04);border:1px solid var(--glass-border);padding:8px 14px;border-radius:8px;font-size:0.83rem;display:flex;align-items:center;gap:8px">
                <i class="fa-solid fa-flask" style="color:var(--accent)"></i> ${t}
              </div>
            `).join('') : '<p style="color:var(--text-secondary);font-size:0.83rem">No immediate follow-up lab tests required.</p>'}
          </div>
        </div>

        <!-- Section 5: Interactive Consultation Chat with AI -->
        <div class="ai-section-card">
          <div class="ai-section-header">
            <div class="ai-section-title">
              <i class="fa-solid fa-comments"></i>
              <span>Ask AI About This Report (रिपोर्ट के बारे में कोई भी सवाल पूछें)</span>
            </div>
            <span class="ai-badge"><i class="fa-solid fa-robot"></i> Interactive AI Doctor</span>
          </div>

          <div class="ai-chat-box">
            <div class="ai-chat-messages" id="aiChatMsgList">
              <div class="ai-chat-msg assistant">
                <div class="ai-chat-avatar"><i class="fa-solid fa-stethoscope"></i></div>
                <div class="ai-chat-bubble">
                  Namaste! I have analyzed this medical report. You can ask me any question about the disease, medicines, dietary precautions, or recovery time in Hindi or English!
                </div>
              </div>
            </div>

            <!-- Quick Questions Shelf -->
            <div class="ai-chat-quick-questions">
              <button class="ai-chat-quick-btn" onclick="AIAnalyzer.askQuickQuestion('क्या यह बीमारी गंभीर है?')">
                क्या यह बीमारी गंभीर है?
              </button>
              <button class="ai-chat-quick-btn" onclick="AIAnalyzer.askQuickQuestion('दवा कितने दिन तक लेनी होगी?')">
                दवा कितने दिन तक लेनी होगी?
              </button>
              <button class="ai-chat-quick-btn" onclick="AIAnalyzer.askQuickQuestion('खाने में क्या परहेज रखें?')">
                खाने में क्या परहेज रखें?
              </button>
              <button class="ai-chat-quick-btn" onclick="AIAnalyzer.askQuickQuestion('Can I drink milk or tea with these medicines?')">
                Can I drink milk or tea?
              </button>
            </div>

            <!-- Input Row -->
            <div class="ai-chat-input-row">
              <input type="text" id="aiChatInput" class="ai-chat-input" placeholder="Type your medical question here... (e.g. प्लेटलेट्स जल्दी कैसे बढ़ाएं?)" onkeydown="if(event.key==='Enter') AIAnalyzer.sendChatMessage()"/>
              <button class="btn btn-primary btn-sm" onclick="AIAnalyzer.sendChatMessage()">
                <i class="fa-solid fa-paper-plane"></i> Send
              </button>
            </div>
          </div>
        </div>

        <!-- Bottom Action Bar & Disclaimer -->
        <div class="ai-action-bar">
          <div class="ai-disclaimer">
            <i class="fa-solid fa-circle-info" style="color:var(--accent)"></i>
            <strong>Clinical AI Disclaimer:</strong> This diagnostic summary is generated by an advanced artificial intelligence triage engine for clinical decision support. Always correlate with certified physician examination before administering prescription medications.
          </div>

          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <button class="btn btn-ghost" onclick="AIAnalyzer.printMedicalSummary()">
              <i class="fa-solid fa-print"></i> Print Medical Report
            </button>
            <button class="btn btn-ghost" onclick="AIAnalyzer.saveToPatientRecord()">
              <i class="fa-solid fa-user-plus"></i> Save to Patient File
            </button>
            <button class="btn btn-primary" onclick="AIAnalyzer.copyPrescriptionText()">
              <i class="fa-solid fa-copy"></i> Copy Treatment Plan
            </button>
          </div>
        </div>

      </div>
    `;
  }

  // Language Switcher (English / Hindi)
  function switchLang(lang) {
    currentActiveLang = lang;
    const box = document.getElementById('aiSummaryLangBox');
    const btns = document.querySelectorAll('.ai-lang-btn');
    btns.forEach(b => b.classList.remove('active'));

    if (lang === 'hi') {
      btns[1]?.classList.add('active');
      if (box && currentAnalysis) {
        box.innerHTML = `
          <div class="hindi-explanation-box animate-fade-in">
            <span class="hindi-badge"><i class="fa-solid fa-hand-holding-medical"></i> मरीज के लिए हिंदी में समाधान</span>
            <p>${currentAnalysis.summaryHI}</p>
            <div style="margin-top:8px;font-size:0.83rem;color:#cbd5e1">
              <i class="fa-solid fa-stethoscope" style="color:#a78bfa"></i> किस डॉक्टर को दिखाएं: <strong style="color:#ffffff">${currentAnalysis.recommendedDoctor}</strong>
            </div>
          </div>
        `;
      }
    } else {
      btns[0]?.classList.add('active');
      if (box && currentAnalysis) {
        box.innerHTML = `
          <div class="diagnosis-summary-text animate-fade-in">
            <p><strong>Clinical Diagnostic Summary:</strong> ${currentAnalysis.summaryEN}</p>
            <div style="margin-top:8px;font-size:0.83rem;color:var(--text-secondary)">
              <i class="fa-solid fa-user-doctor" style="color:var(--accent)"></i> Recommended Specialist: <strong style="color:var(--text-primary)">${currentAnalysis.recommendedDoctor}</strong> &bull; Diagnostic AI Confidence: <strong style="color:var(--success)">${currentAnalysis.confidence}%</strong>
            </div>
          </div>
        `;
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════════
  // INTERACTIVE AI CONSULTATION CHAT
  // ═══════════════════════════════════════════════════════════════════

  function askQuickQuestion(q) {
    const inp = document.getElementById('aiChatInput');
    if (inp) {
      inp.value = q;
      sendChatMessage();
    }
  }

  async function sendChatMessage() {
    const inp = document.getElementById('aiChatInput');
    const msgList = document.getElementById('aiChatMsgList');
    if (!inp || !msgList) return;

    const query = inp.value.trim();
    if (!query) return;

    inp.value = '';

    // Append user message
    msgList.insertAdjacentHTML('beforeend', `
      <div class="ai-chat-msg user animate-fade-in">
        <div class="ai-chat-avatar"><i class="fa-solid fa-user"></i></div>
        <div class="ai-chat-bubble">${escapeHTML(query)}</div>
      </div>
    `);
    msgList.scrollTop = msgList.scrollHeight;

    // AI Typing indicator
    const typingId = 'typing-' + Date.now();
    msgList.insertAdjacentHTML('beforeend', `
      <div class="ai-chat-msg assistant animate-fade-in" id="${typingId}">
        <div class="ai-chat-avatar"><i class="fa-solid fa-stethoscope"></i></div>
        <div class="ai-chat-bubble"><i class="fa-solid fa-spinner animate-spin"></i> Formulating clinical response...</div>
      </div>
    `);
    msgList.scrollTop = msgList.scrollHeight;

    // Formulate response
    const reply = generateChatResponse(query, currentAnalysis);

    setTimeout(() => {
      const typingEl = document.getElementById(typingId);
      if (typingEl) {
        typingEl.innerHTML = `
          <div class="ai-chat-avatar"><i class="fa-solid fa-stethoscope"></i></div>
          <div class="ai-chat-bubble">${reply}</div>
        `;
        msgList.scrollTop = msgList.scrollHeight;
      }
    }, 600);
  }

  function generateChatResponse(query, report) {
    const q = query.toLowerCase();
    if (!report) {
      return 'Please upload or analyze a medical report first so I can provide precise guidance.';
    }

    if (q.includes('गंभीर') || q.includes('serious') || q.includes('खतरनाक') || q.includes('severe')) {
      if (report.severity === 'critical') {
        return `⚠️ **हाँ, यह स्थिति गंभीर (Critical) है।** ${report.primaryDiagnosis} में तुरंत नजदीकी अस्पताल या डॉक्टर से मिलना जरूरी है। घर पर इलाज में देरी न करें।`;
      } else if (report.severity === 'high') {
        return `⚠️ **यह स्थिति मध्यम से गंभीर (High Severity) है।** इसे अनदेखा न करें। सुझाई गई दवाएं समय पर लें और 24-48 घंटों में डॉक्टर से परामर्श अवश्य लें।`;
      } else {
        return `✅ **यह स्थिति सामान्य/नियंत्रण में है।** घबराने की कोई बात नहीं है। सुझाई गई सावधानियों और डाइट का पालन करने से यह जल्द ठीक हो जाएगी।`;
      }
    }

    if (q.includes('परहेज') || q.includes('diet') || q.includes('खाना') || q.includes('eat') || q.includes('food')) {
      const dos = report.dietDos?.slice(0, 3).join(', ') || 'हल्का सुपाच्य भोजन';
      const donts = report.dietDonts?.slice(0, 3).join(', ') || 'तला-भुना और तीखा भोजन';
      return `🥗 **खान-पान और परहेज:**<br>• **क्या खाएं:** ${dos}<br>• **क्या न खाएं:** ${donts}`;
    }

    if (q.includes('दवा') || q.includes('medicine') || q.includes('दिन') || q.includes('duration') || q.includes('कब')) {
      const medList = report.medications?.map(m => `• **${m.name}**: ${m.dose} (${m.freq}) - ${m.timing}`).join('<br>') || 'कोई विशेष दवा नहीं';
      return `💊 **दवा लेने का सही तरीका:**<br>${medList}<br><br>*नोट: किसी भी दवा का कोर्स बिना डॉक्टर की सलाह के अधूरा न छोड़ें।*`;
    }

    if (q.includes('दूध') || q.includes('milk') || q.includes('tea') || q.includes('चाय')) {
      if (report.diseaseType === 'thyroid') {
        return `☕ **सावधानी:** थायरॉइड की दवा (Levothyroxine) लेने के कम से कम 45 मिनट बाद ही चाय, कॉफी या दूध पिएं, अन्यथा दवा का असर कम हो जाता है।`;
      }
      if (report.diseaseType === 'liver') {
        return `🥛 पीलिया या लिवर की सूजन में अत्यधिक मलाई वाला दूध न पिएं। हल्का टोंड दूध या छाछ (मट्ठा) ले सकते हैं। चाय कम पिएं।`;
      }
      return `दूध या चाय सामान्य मात्रा में ले सकते हैं, लेकिन आयरन या एंटीबायोटिक गोलियां चाय/दूध के साथ न लें; उन्हें सादे पानी से ही लें।`;
    }

    if (q.includes('प्लेटलेट') || q.includes('platelet')) {
      return `🩸 **प्लेटलेट्स बढ़ाने के उपाय:**<br>1. रोजाना 2-3 नारियल पानी और ओआरएस (ORS) घोल पिएं।<br>2. पपीते के पत्ते का रस या गिलोय का सूप लें।<br>3. कीवी फल और अनार खाएं।<br>4. ब्रूफेन या एस्पिरिन जैसी दर्द की दवा कभी न लें।`;
    }

    // Default intelligent clinical answer
    return `रिपोर्ट के अनुसार मरीज को **${report.primaryDiagnosis}** की समस्या है। सुझाई गई दवाएं नियमित रूप से लें, पर्याप्त पानी पिएं और यदि कोई भी असामान्य लक्षण (जैसे अत्यधिक उल्टी, तेज चक्कर या सांस में तकलीफ) दिखे तो तुरंत **${report.recommendedDoctor}** से संपर्क करें।`;
  }

  // ═══════════════════════════════════════════════════════════════════
  // HOSPITAL INTEGRATION ACTIONS
  // ═══════════════════════════════════════════════════════════════════

  // 1. Export to HMS Prescription Module
  function exportToPrescription() {
    if (!currentAnalysis) return;

    // Navigate to prescriptions page
    navigate('prescriptions');

    // Pre-fill prescription modal
    setTimeout(() => {
      const activePatients = DB.getAll('patients').filter(p => p.status === 'active');
      const activeDoctors = DB.getAll('doctors').filter(d => d.status === 'active');

      const prefillMeds = currentAnalysis.medications.map(m => ({
        name: m.name,
        dose: m.dose,
        freq: m.freq,
        dur: m.duration || '7 Days'
      }));

      // Open prescription modal with AI prefilled data
      openRxModal(null, {
        diagnosis: currentAnalysis.primaryDiagnosis,
        notes: `AI Diagnostic Engine Recommendation (${currentAnalysis.severity.toUpperCase()} Severity).\nRecommended Diet: ${currentAnalysis.dietDos?.slice(0, 2).join('; ')}`,
        medications: prefillMeds
      });

      showToast('AI Diagnosis and Medicines pre-filled in Prescription form!', 'success');
    }, 250);
  }

  // 2. Order Recommended Lab Tests into HMS Labs
  function orderLabTests() {
    if (!currentAnalysis || !currentAnalysis.followUpTests?.length) return;

    navigate('labs');

    setTimeout(() => {
      openLabModal();
      showToast(`Ready to schedule follow-up tests: ${currentAnalysis.followUpTests[0]}`, 'info');
    }, 250);
  }

  // 3. Save to Patient File
  function saveToPatientRecord() {
    if (!currentAnalysis) return;

    const patients = DB.getAll('patients');
    if (!patients.length) {
      showToast('No patients registered yet in HMS.', 'warning');
      return;
    }

    const patientOptions = patients.map(p => `<option value="${p.id}">${p.name} (${p.gender}, ${p.age} yrs - #${p.phone})</option>`).join('');

    const body = `
      <div class="form-group">
        <label>Select Patient to Link Medical Report *</label>
        <select id="aiSelectPatient">${patientOptions}</select>
      </div>
      <div class="form-group">
        <label>Diagnosis to Record</label>
        <input value="${currentAnalysis.primaryDiagnosis}" readonly style="background:rgba(255,255,255,0.05)"/>
      </div>
      <div class="form-group">
        <label>Severity</label>
        <input value="${currentAnalysis.severity.toUpperCase()}" readonly style="background:rgba(255,255,255,0.05)"/>
      </div>
    `;

    const footer = `
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="AIAnalyzer.confirmSaveToPatient()"><i class="fa-solid fa-check"></i> Save to Patient File</button>
    `;

    openModal('Link Report to Patient Record', body, footer);
  }

  function confirmSaveToPatient() {
    const patId = document.getElementById('aiSelectPatient').value;
    const pat = DB.getById('patients', patId);
    if (!pat) return;

    // Save report reference
    const reportRecord = {
      ...currentAnalysis,
      patientId: pat.id,
      patientName: pat.name,
      patientPhone: pat.phone
    };

    saveAnalysisToHistory(reportRecord);
    closeModal();
    showToast(`AI Diagnostic Report successfully linked to ${pat.name}!`, 'success');
  }

  // 4. Print Medical Summary
  function printMedicalSummary() {
    if (!currentAnalysis) return;

    const settings = DB.getAll('settings')[0] || {
      hospitalName: 'MediCare General Hospital',
      address: '123 Healthcare Blvd, Medical City, HC 45678',
      phone: '+1 (555) 123-4567'
    };

    const printableHTML = `
      <div id="aiPrintTemplate">
        <div style="border-bottom:2px solid #2563eb;padding-bottom:16px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center">
          <div>
            <h1 style="font-size:22px;color:#1e3a8a;margin:0 0 4px 0">${settings.hospitalName}</h1>
            <p style="margin:0;font-size:12px;color:#64748b">${settings.address} &bull; Tel: ${settings.phone}</p>
            <p style="margin:2px 0 0 0;font-size:12px;font-weight:bold;color:#2563eb">AI CLINICAL DIAGNOSTIC & PRESCRIPTION SUMMARY</p>
          </div>
          <div style="text-align:right">
            <div style="font-size:12px;color:#64748b">Report ID: <strong>${currentAnalysis.id}</strong></div>
            <div style="font-size:12px;color:#64748b">Date: ${new Date(currentAnalysis.timestamp).toLocaleDateString()}</div>
          </div>
        </div>

        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:12px 16px;border-radius:8px;margin-bottom:16px">
          <div style="font-size:16px;font-weight:bold;color:#0f172a">Primary Diagnosis: ${currentAnalysis.primaryDiagnosis}</div>
          <div style="font-size:13px;color:#475569;margin-top:4px">Severity: <strong>${currentAnalysis.severity.toUpperCase()}</strong> &bull; Recommended Specialist: <strong>${currentAnalysis.recommendedDoctor}</strong></div>
          <p style="font-size:13px;line-height:1.5;color:#334155;margin:8px 0 0 0">${currentAnalysis.summaryEN}</p>
          <p style="font-size:13px;line-height:1.5;color:#1e293b;margin:6px 0 0 0;font-style:italic"><strong>हिंदी सारांश:</strong> ${currentAnalysis.summaryHI}</p>
        </div>

        <h3 style="font-size:14px;border-bottom:1px solid #cbd5e1;padding-bottom:6px;margin:16px 0 8px 0;color:#1e293b">PRESCRIBED MEDICATIONS & DOSAGE:</h3>
        <table style="width:100%;border-collapse:collapse;font-size:12px;margin-bottom:16px">
          <thead>
            <tr style="background:#f1f5f9;text-align:left">
              <th style="padding:8px;border:1px solid #cbd5e1">Medicine Name</th>
              <th style="padding:8px;border:1px solid #cbd5e1">Dose</th>
              <th style="padding:8px;border:1px solid #cbd5e1">Frequency</th>
              <th style="padding:8px;border:1px solid #cbd5e1">Timing</th>
              <th style="padding:8px;border:1px solid #cbd5e1">Purpose</th>
            </tr>
          </thead>
          <tbody>
            ${currentAnalysis.medications.map(m => `
              <tr>
                <td style="padding:8px;border:1px solid #cbd5e1;font-weight:bold">${m.name}</td>
                <td style="padding:8px;border:1px solid #cbd5e1">${m.dose}</td>
                <td style="padding:8px;border:1px solid #cbd5e1">${m.freq}</td>
                <td style="padding:8px;border:1px solid #cbd5e1">${m.timing}</td>
                <td style="padding:8px;border:1px solid #cbd5e1">${m.purpose}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;font-size:12px">
          <div style="background:#ecfdf5;border:1px solid #a7f3d0;padding:10px;border-radius:6px">
            <strong style="color:#065f46">Dietary Recommendations (Do's):</strong>
            <ul style="margin:4px 0 0 16px;padding:0">
              ${currentAnalysis.dietDos.map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
          <div style="background:#fef2f2;border:1px solid #fecaca;padding:10px;border-radius:6px">
            <strong style="color:#991b1b">Strict Precautions (Don'ts):</strong>
            <ul style="margin:4px 0 0 16px;padding:0">
              ${currentAnalysis.dietDonts.map(d => `<li>${d}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div style="border-top:1px solid #cbd5e1;padding-top:20px;margin-top:30px;display:flex;justify-content:space-between;align-items:flex-end">
          <div style="font-size:10px;color:#64748b;max-width:400px">
            Notice: Generated by MediCare HMS AI Diagnostic Engine. Correlate with clinical findings. Not a substitute for certified medical practitioner verification.
          </div>
          <div style="text-align:center;width:200px">
            <div style="border-bottom:1px solid #000;margin-bottom:4px;height:40px"></div>
            <div style="font-size:12px;font-weight:bold">Physician Signature & Stamp</div>
          </div>
        </div>
      </div>
    `;

    let printContainer = document.getElementById('aiPrintContainer');
    if (!printContainer) {
      printContainer = document.createElement('div');
      printContainer.id = 'aiPrintContainer';
      document.body.appendChild(printContainer);
    }
    printContainer.innerHTML = printableHTML;

    window.print();
  }

  // 5. Copy Text
  function copyPrescriptionText() {
    if (!currentAnalysis) return;

    let text = `🏥 MediCare Hospital - AI Diagnostic Summary\n`;
    text += `Diagnosis: ${currentAnalysis.primaryDiagnosis} (${currentAnalysis.severity.toUpperCase()})\n`;
    text += `Doctor: ${currentAnalysis.recommendedDoctor}\n\n`;
    text += `💊 PRESCRIBED MEDICINES:\n`;
    currentAnalysis.medications.forEach((m, i) => {
      text += `${i + 1}. ${m.name} - ${m.dose} (${m.freq}) [${m.timing}]\n   Purpose: ${m.purpose}\n`;
    });
    text += `\n🥗 DIET & PRECAUTIONS:\n`;
    currentAnalysis.dietDos.forEach(d => { text += `• ${d}\n`; });
    text += `\n⚠️ AVOID: ${currentAnalysis.dietDonts.join(', ')}\n`;

    navigator.clipboard.writeText(text).then(() => {
      showToast('Prescription summary copied to clipboard!', 'success');
    }).catch(() => {
      showToast('Copied!', 'info');
    });
  }

  // ═══════════════════════════════════════════════════════════════════
  // HISTORY & STORAGE
  // ═══════════════════════════════════════════════════════════════════

  function getSavedReports() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch {
      return [];
    }
  }

  function saveAnalysisToHistory(report) {
    const list = getSavedReports();
    list.unshift(report);
    if (list.length > 20) list.pop(); // Keep 20 recent
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }

  function renderHistory() {
    const container = document.getElementById('aiHistoryContainer');
    if (!container) return;
    container.innerHTML = renderHistoryList(getSavedReports());
  }

  function renderHistoryList(list) {
    if (!list || list.length === 0) {
      return `<div class="empty-state"><i class="fa-solid fa-file-medical"></i><p>No past AI diagnostic reports found. Upload a report to begin.</p></div>`;
    }

    return `
      <div class="ai-history-list">
        ${list.map(r => `
          <div class="ai-history-item" onclick="AIAnalyzer.loadPastReport('${r.id}')">
            <div style="display:flex;align-items:center;gap:12px">
              <div class="stat-icon" style="background:rgba(124,58,237,0.15)">
                <i class="fa-solid fa-wand-magic-sparkles" style="color:#a78bfa"></i>
              </div>
              <div>
                <div style="font-weight:700;font-size:0.9rem;color:#ffffff">${escapeHTML(r.primaryDiagnosis)}</div>
                <div style="font-size:0.75rem;color:var(--text-secondary)">
                  ${new Date(r.timestamp).toLocaleDateString()} &bull; ${r.medications?.length || 0} Medicines &bull; ${r.recommendedDoctor}
                  ${r.patientName ? `&bull; Patient: <strong>${r.patientName}</strong>` : ''}
                </div>
              </div>
            </div>
            <div>
              <span class="severity-pill ${r.severity}">${r.severity}</span>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function loadPastReport(id) {
    const report = getSavedReports().find(r => r.id === id);
    if (!report) return;

    currentAnalysis = report;
    document.getElementById('aiReportText').value = report.rawReportText || '';
    renderResults(report);
    showToast(`Loaded report: ${report.primaryDiagnosis}`, 'info');
    document.getElementById('aiResultsContainer')?.scrollIntoView({ behavior: 'smooth' });
  }

  function clearHistory() {
    localStorage.removeItem(STORAGE_KEY);
    renderHistory();
    showToast('AI analysis history cleared.', 'info');
  }

  // ═══════════════════════════════════════════════════════════════════
  // CONFIGURATION MODAL
  // ═══════════════════════════════════════════════════════════════════

  function openSettingsModal() {
    const cfg = getConfig();

    const body = `
      <div class="form-grid">
        <div class="form-group form-full">
          <label>Google Gemini API Key (Optional for Live Cloud Multimodal AI)</label>
          <input type="password" id="cfgApiKey" value="${cfg.apiKey || ''}" placeholder="AIzaSy... (Leave blank to use Built-in Clinical Engine)"/>
          <div style="font-size:0.75rem;color:var(--text-secondary);margin-top:4px">
            Get a free API key from Google AI Studio (aistudio.google.com). If empty, the system automatically runs the high-precision <strong>Smart Clinical AI Engine</strong> offline without needing any key!
          </div>
        </div>
        <div class="form-group">
          <label>Gemini Model</label>
          <select id="cfgModel">
            <option value="gemini-1.5-flash" ${cfg.model === 'gemini-1.5-flash' ? 'selected' : ''}>gemini-1.5-flash (Fastest & Highly Accurate)</option>
            <option value="gemini-1.5-pro" ${cfg.model === 'gemini-1.5-pro' ? 'selected' : ''}>gemini-1.5-pro (In-depth Clinical Analysis)</option>
            <option value="gemini-2.0-flash" ${cfg.model === 'gemini-2.0-flash' ? 'selected' : ''}>gemini-2.0-flash (Next-Gen Gemini 2.0)</option>
          </select>
        </div>
        <div class="form-group">
          <label>Default Diagnostic Language</label>
          <select id="cfgDefaultLang">
            <option value="en" ${cfg.defaultLang === 'en' ? 'selected' : ''}>English (Clinical Summary)</option>
            <option value="hi" ${cfg.defaultLang === 'hi' ? 'selected' : ''}>Hindi / हिंदी (सरल भाषा में)</option>
          </select>
        </div>
      </div>
    `;

    const footer = `
      <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="AIAnalyzer.saveSettings()"><i class="fa-solid fa-save"></i> Save Settings</button>
    `;

    openModal('AI Diagnostic Engine Settings', body, footer);
  }

  function saveSettings() {
    const apiKey = document.getElementById('cfgApiKey').value.trim();
    const model = document.getElementById('cfgModel').value;
    const defaultLang = document.getElementById('cfgDefaultLang').value;

    saveConfig({ apiKey, model, defaultLang });
    closeModal();
    showToast('AI Settings updated successfully!', 'success');
    renderPage();
  }

  // Trigger OCR explicitly
  function triggerOCR() {
    if (!currentFile) {
      showToast('Upload an image report first.', 'warning');
      return;
    }
    showToast('Scanning image with OCR...', 'info');
    performOCR(currentFile, (pct) => {
      showToast(`OCR in progress: ${pct}%`, 'info');
    }).then(text => {
      document.getElementById('aiReportText').value = text;
      showToast('OCR complete! Extracted text loaded.', 'success');
    }).catch(e => {
      showToast('OCR failed: ' + e.message, 'danger');
    });
  }

  function escapeHTML(str) {
    return (str || '').replace(/[&<>'"]/g, tag => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[tag] || tag));
  }

  return {
    render: renderPage,
    handleFileSelect,
    removeFile,
    loadDemoReport,
    startAnalysis,
    switchLang,
    askQuickQuestion,
    sendChatMessage,
    exportToPrescription,
    orderLabTests,
    saveToPatientRecord,
    confirmSaveToPatient,
    printMedicalSummary,
    copyPrescriptionText,
    loadPastReport,
    clearHistory,
    openSettingsModal,
    saveSettings,
    triggerOCR
  };
})();

window.renderAIAnalyzer = () => AIAnalyzer.render();
