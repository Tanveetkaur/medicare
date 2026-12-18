(function (global) {
  const MedCare = (global.MedCare = global.MedCare || {});

  const STORAGE_KEY = "medcare_patients_v1";

  const DEFAULT_CSV = `PatientID,PatientName,Age,Gender,CityDistrict,AdmissionDate,DischargeOrExpectedDate,WardBed,PrimaryDiagnosis,AttendingDoctor,ClinicalStatus,BedStatus,SeverityScore,IsSeriousInBed,IsRelieved,TotalRequiredINR,AmountPaidINR,InsuranceCoveredINR,PendingAmountINR,FinancialStatus,FamilyIncomeSource,MonthlyFamilyIncomeINR,EarningMembersCount,DependentsCount,AdjustmentPlan,AdjustmentFeasibility,NeedsFinancialHelp,FinancialHelpPriority,RecommendedAidINR,SocialWorkerNotes
PAT-1001,Ramesh Gowda,58,Male,Mandya,2026-11-12,,ICU-A1,Coronary Artery Disease,Dr. Ananya Rao,Critical - ICU,ICU Ventilator / Critical,9,Yes,No,485000,110000,50000,375000,Critical Deficit,Small Farming,11000,1,4,Selling Livestock / Gold Pledge,Cannot Adjust Independently,Yes,Urgent,300000,Bypass surgery required; crop failure this season. Family pledged gold for initial deposit.
PAT-1002,Lakshmi Devi,64,Female,Mysuru,2026-11-18,2026-12-03,Discharged,Pneumonia,Dr. Vikram Shetty,Relieved,Discharged,2,No,Yes,92000,92000,60000,0,Fully Paid,Pension / Elderly Dependent,18000,1,2,Self-Funded (Cleared),Self-Manageable,No,None,0,Recovered fully after 15 days. Covered by senior citizen pension and state health scheme.
PAT-1003,Suresh Naik,42,Male,Kalaburagi,2026-11-24,,ICU-B2,Chronic Kidney Disease,Dr. Meera Nair,Serious in Bed,Bedridden - Serious,8,Yes,No,340000,65000,0,275000,Critical Deficit,Daily Wage Labor,9500,1,5,Unable to Adjust Without Aid,Cannot Adjust Independently,Yes,Urgent,250000,Sole breadwinner on dialysis 3x/week. No insurance; wife seeking charitable trust grant.
PAT-1004,Kavitha Sharma,35,Female,Bengaluru,2026-11-28,2026-12-08,Discharged,Dengue Hemorrhagic Fever,Dr. Rajesh Kulkarni,Relieved,Discharged,2,No,Yes,68000,68000,55000,0,Fully Paid,Salaried (Private),42000,2,3,Employer / ESI Claim,Self-Manageable,No,None,0,Platelet count stabilized; discharged in good health. Private corporate mediclaim settled.
PAT-1005,Mohammed Irfan,49,Male,Hubballi,2026-11-20,,Cardiology-204,Coronary Artery Disease,Dr. Ananya Rao,Serious in Bed,Bedridden - Serious,8,Yes,No,290000,95000,75000,195000,Partially Paid,Auto / Cab Driver,16500,1,4,Hospital Installment Plan + Relatives Loan,Needs EMI / Partial Support,Yes,High,140000,Stent placement done; needs post-op monitoring. Auto currently idle while patient is bedridden.
PAT-1006,Savitha Hegde,53,Female,Shivamogga,2026-11-15,2026-12-01,Discharged,Type 2 Diabetes Complications,Dr. Priya Deshmukh,Relieved,Discharged,3,No,Yes,115000,115000,40000,0,Fully Paid,Small Shop / Self-Employed,28000,2,3,Family Savings + Relatives Loan,Self-Manageable,No,None,0,Foot ulcer healed and glycemic levels controlled. Son manages grocery shop.
PAT-1007,Basavaraj Patil,61,Male,Belagavi,2026-11-22,,Neuro-ICU-03,Stroke / Ischemic,Dr. Vikram Shetty,Critical - ICU,ICU Ventilator / Critical,9,Yes,No,520000,140000,100000,380000,Critical Deficit,Small Farming,13000,1,5,Ayushman Bharat + NGO / Crowdfunding Needed,Cannot Adjust Independently,Yes,Urgent,280000,Left-side paralysis; prolonged neuro-rehab needed. Ayushman cap partially exhausted.
PAT-1008,Anitha Kumari,29,Female,Tumakuru,2026-12-01,,General-108,Tuberculosis,Dr. Meera Nair,Stable - Admitted,General Bed - Recovering,5,No,No,84000,40000,20000,44000,Partially Paid,Daily Wage Labor,10500,1,3,Hospital Installment Plan,Needs EMI / Partial Support,Yes,Moderate,35000,Responding to MDR-TB regimen. Husband works construction shifts; needs nutrition & drug support.
PAT-1009,Venkatesh Murthy,46,Male,Bengaluru,2026-11-10,2026-11-29,Discharged,Orthopedic Trauma,Dr. Rajesh Kulkarni,Relieved,Discharged,2,No,Yes,185000,185000,150000,0,Fully Paid,Government Employee,54000,1,4,Employer / ESI Claim,Self-Manageable,No,None,0,Road accident femur fixation successful. State government health card covered major costs.
PAT-1010,Deepa Chavan,38,Female,Vijayapura,2026-11-26,,Oncology-302,Oncology - Leukemia,Dr. Priya Deshmukh,Serious in Bed,Bedridden - Serious,9,Yes,No,640000,180000,120000,460000,Critical Deficit,Unemployed / Lost Job,6000,0,4,NGO / Crowdfunding Needed,Cannot Adjust Independently,Yes,Urgent,400000,Husband lost factory job during lockdown. Requires 4 chemo cycles; urgent CSR/NGO sponsorship needed.
PAT-1011,Manjunath Reddy,55,Male,Ballari,2026-11-30,,General-112,Chronic Kidney Disease,Dr. Meera Nair,Stable - Admitted,General Bed - Recovering,6,No,No,210000,120000,80000,90000,Partially Paid,Small Shop / Self-Employed,22000,1,3,Hospital Installment Plan,Needs EMI / Partial Support,Yes,Moderate,60000,Stable on maintenance dialysis. Tea stall closed half-days due to hospital visits.
PAT-1012,Shanthamma R,70,Female,Hassan,2026-11-08,2026-11-25,Discharged,Pneumonia,Dr. Vikram Shetty,Relieved,Discharged,1,No,Yes,76000,76000,50000,0,Fully Paid,Pension / Elderly Dependent,15000,1,2,Ayushman Bharat / Govt Scheme,Self-Manageable,No,None,0,Discharged without oxygen support. Remaining bill cleared by grandchildren.
PAT-1013,Prakash Kulkarni,51,Male,Dharwad,2026-12-02,,ICU-A3,Coronary Artery Disease,Dr. Ananya Rao,Serious in Bed,Bedridden - Serious,8,Yes,No,395000,200000,150000,195000,Partially Paid,Salaried (Private),36000,1,4,Family Savings + Hospital Installment Plan,Needs EMI / Partial Support,Yes,High,100000,Triple vessel disease; awaiting angioplasty clearance. Family exhausted emergency savings.
PAT-1014,Meenakshi Iyer,44,Female,Bengaluru,2026-11-19,2026-12-04,Discharged,Type 2 Diabetes Complications,Dr. Priya Deshmukh,Relieved,Discharged,2,No,Yes,105000,105000,85000,0,Fully Paid,Salaried (Private),62000,2,3,Self-Funded (Cleared),Self-Manageable,No,None,0,Ketoacidosis resolved; discharged with home insulin plan.
PAT-1015,Raju Bhovi,33,Male,Raichur,2026-11-27,,Ortho-210,Orthopedic Trauma,Dr. Rajesh Kulkarni,Serious in Bed,Bedridden - Serious,7,Yes,No,260000,45000,0,215000,Critical Deficit,Daily Wage Labor,8500,1,4,Unable to Adjust Without Aid,Cannot Adjust Independently,Yes,Urgent,190000,Spine injury from quarry work; immobilized in bed. Contractor did not provide ESI coverage.
PAT-1016,Geetha V,40,Female,Udupi,2026-11-14,2026-11-30,Discharged,Dengue Hemorrhagic Fever,Dr. Vikram Shetty,Relieved,Discharged,1,No,Yes,54000,54000,30000,0,Fully Paid,Small Shop / Self-Employed,25000,2,3,Family Savings + Relatives Loan,Self-Manageable,No,None,0,Full recovery; resumed tailoring business.
PAT-1017,Harish Shetty,57,Male,Mangaluru,2026-12-03,,ICU-B1,Stroke / Ischemic,Dr. Vikram Shetty,Critical - ICU,ICU Ventilator / Critical,9,Yes,No,460000,230000,180000,230000,Aid Approved,Small Shop / Self-Employed,24000,1,3,Ayushman Bharat + Hospital Installment Plan,Needs EMI / Partial Support,Yes,High,120000,Thrombolysis performed; ICU monitoring continues. Charitable trust pledged partial co-pay.
PAT-1018,Nirmala Bai,62,Female,Bidar,2026-11-25,,General-105,Tuberculosis,Dr. Meera Nair,Serious in Bed,Bedridden - Serious,7,Yes,No,135000,30000,20000,105000,Critical Deficit,Pension / Elderly Dependent,5000,0,2,Unable to Adjust Without Aid,Cannot Adjust Independently,Yes,Urgent,95000,Widow living alone on old-age pension; severe malnutrition and pleural effusion.
PAT-1019,Santosh Kumar,31,Male,Kolar,2026-11-21,2026-12-06,Discharged,Pneumonia,Dr. Ananya Rao,Relieved,Discharged,2,No,Yes,72000,72000,45000,0,Fully Paid,Auto / Cab Driver,19000,1,3,Family Savings + Relatives Loan,Self-Manageable,No,None,0,Cleared infection; returned to driving cab part-time.
PAT-1020,Padma Lakshmi,47,Female,Chitradurga,2026-12-04,,Oncology-305,Oncology - Leukemia,Dr. Priya Deshmukh,Serious in Bed,Bedridden - Serious,8,Yes,No,580000,150000,100000,430000,Critical Deficit,Small Farming,12500,1,4,Selling Livestock / Gold Pledge + NGO Needed,Cannot Adjust Independently,Yes,Urgent,350000,Bone marrow biopsy completed. Family sold 2 cows for initial chemo; needs CM Relief Fund.
PAT-1021,Arjun Deshpande,39,Male,Bengaluru,2026-11-16,2026-12-02,Discharged,Coronary Artery Disease,Dr. Ananya Rao,Relieved,Discharged,2,No,Yes,240000,240000,200000,0,Fully Paid,Salaried (Private),78000,2,3,Employer / ESI Claim,Self-Manageable,No,None,0,Elective stenting successful; corporate group insurance settled 83%.
PAT-1022,Yashodaamma K,66,Female,Tumakuru,2026-12-05,,General-114,Chronic Kidney Disease,Dr. Meera Nair,Stable - Admitted,General Bed - Recovering,5,No,No,165000,85000,60000,80000,Partially Paid,Pension / Elderly Dependent,12000,1,2,Family Savings + Relatives Loan,Needs EMI / Partial Support,Yes,Moderate,50000,Son contributes ₹6,000/month; needs subsidy for ongoing EPO injections.
PAT-1023,Mahesh Nayak,36,Male,Karwar,2026-11-29,,Ortho-208,Orthopedic Trauma,Dr. Rajesh Kulkarni,Stable - Admitted,General Bed - Recovering,5,No,No,195000,115000,75000,80000,Partially Paid,Daily Wage Labor,14000,1,4,Hospital Installment Plan,Needs EMI / Partial Support,Yes,Moderate,50000,Fisherman injured on boat; recovering well post-surgery. Co-op society assisting with installments.
PAT-1024,Rekha S,50,Female,Davangere,2026-11-11,2026-11-28,Discharged,Type 2 Diabetes Complications,Dr. Priya Deshmukh,Relieved,Discharged,2,No,Yes,88000,88000,50000,0,Fully Paid,Government Employee,48000,2,4,Self-Funded (Cleared),Self-Manageable,No,None,0,Discharged in stable condition; husband is primary school teacher.
PAT-1025,Chidananda M,59,Male,Chikkamagaluru,2026-12-06,,ICU-A4,Pneumonia,Dr. Vikram Shetty,Critical - ICU,ICU Ventilator / Critical,9,Yes,No,310000,90000,50000,220000,Critical Deficit,Daily Wage Labor,11500,1,3,NGO / Crowdfunding Needed,Cannot Adjust Independently,Yes,Urgent,180000,Coffee estate worker with ARDS on ventilator. Estate union raising emergency collection.
PAT-1026,Fathima Begum,45,Female,Yadgir,2026-12-01,,General-109,Dengue Hemorrhagic Fever,Dr. Rajesh Kulkarni,Stable - Admitted,General Bed - Recovering,4,No,No,78000,48000,25000,30000,Partially Paid,Small Shop / Self-Employed,16000,1,4,Family Savings + Relatives Loan,Needs EMI / Partial Support,Yes,Moderate,20000,Recovering from plasma leakage; expected discharge in 4 days.
PAT-1027,Nagaraj B,52,Male,Koppal,2026-11-17,2026-12-05,Discharged,Tuberculosis,Dr. Meera Nair,Relieved,Discharged,2,No,Yes,96000,96000,70000,0,Fully Paid,Small Farming,14500,2,4,Ayushman Bharat / Govt Scheme,Self-Manageable,No,None,0,Completed inpatient intensive phase; continuing DOTs at local PHC.
PAT-1028,Sudha Rani,41,Female,Bengaluru,2026-12-07,,Cardiology-201,Coronary Artery Disease,Dr. Ananya Rao,Serious in Bed,Bedridden - Serious,8,Yes,No,365000,165000,120000,200000,Aid Approved,Auto / Cab Driver,17500,1,3,Hospital Installment Plan + Relatives Loan,Needs EMI / Partial Support,Yes,High,130000,Mitral valve repair scheduled. Lions Club approved ₹50,000 pledge; rest pending.
PAT-1029,Kiran Kumar,27,Male,Mysuru,2026-11-23,2026-12-07,Discharged,Orthopedic Trauma,Dr. Rajesh Kulkarni,Relieved,Discharged,1,No,Yes,142000,142000,110000,0,Fully Paid,Salaried (Private),34000,1,2,Employer / ESI Claim,Self-Manageable,No,None,0,Clavicle and wrist fracture healed; ESI covered bulk of inpatient bill.
PAT-1030,Mallikarjun H,63,Male,Gadag,2026-12-08,,Neuro-ICU-02,Stroke / Ischemic,Dr. Vikram Shetty,Serious in Bed,Bedridden - Serious,8,Yes,No,410000,80000,50000,330000,Critical Deficit,Unemployed / Lost Job,4500,0,3,Unable to Adjust Without Aid,Cannot Adjust Independently,Yes,Urgent,290000,Retired weaver with no pension; sons work irregular odd jobs. Immediate charity waiver recommended.
PAT-1031,Priyanka Joshi,34,Female,Hubballi,2026-11-19,2026-12-02,Discharged,Dengue Hemorrhagic Fever,Dr. Rajesh Kulkarni,Relieved,Discharged,1,No,Yes,61000,61000,40000,0,Fully Paid,Government Employee,46000,2,3,Self-Funded (Cleared),Self-Manageable,No,None,0,Recovered smoothly; no financial hardship reported.
PAT-1032,Shivalingaiah T,68,Male,Mandya,2026-12-09,,General-116,Type 2 Diabetes Complications,Dr. Priya Deshmukh,Serious in Bed,Bedridden - Serious,7,Yes,No,175000,55000,30000,120000,Critical Deficit,Small Farming,9000,1,3,Selling Livestock / Gold Pledge,Needs EMI / Partial Support,Yes,High,85000,Severe diabetic neuropathy and nephropathy; needs prolonged wound care.
PAT-1033,Roshni Nair,30,Female,Mangaluru,2026-11-26,2026-12-10,Discharged,Pneumonia,Dr. Vikram Shetty,Relieved,Discharged,2,No,Yes,83000,83000,65000,0,Fully Paid,Salaried (Private),51000,2,2,Employer / ESI Claim,Self-Manageable,No,None,0,Full pulmonary recovery; back to work next week.
PAT-1034,Devendra Singh,48,Male,Bengaluru,2026-12-10,,Oncology-301,Oncology - Leukemia,Dr. Priya Deshmukh,Critical - ICU,ICU Ventilator / Critical,9,Yes,No,720000,260000,200000,460000,Critical Deficit,Auto / Cab Driver,18500,1,5,NGO / Crowdfunding Needed,Cannot Adjust Independently,Yes,Urgent,350000,Neutropenic sepsis post-chemo; in isolation ICU. Cab EMI already overdue; needs urgent medical trust aid.
PAT-1035,Latha K,54,Female,Shivamogga,2026-12-11,,General-102,Chronic Kidney Disease,Dr. Meera Nair,Stable - Admitted,General Bed - Recovering,5,No,No,150000,105000,70000,45000,Partially Paid,Small Shop / Self-Employed,27000,2,3,Hospital Installment Plan,Self-Manageable,No,None,0,AV fistula surgery completed; family managing balance via monthly installments.
PAT-1036,Eshwarappa G,60,Male,Haveri,2026-12-12,,ICU-B3,Coronary Artery Disease,Dr. Ananya Rao,Serious in Bed,Bedridden - Serious,8,Yes,No,430000,70000,40000,360000,Critical Deficit,Daily Wage Labor,9800,1,4,Unable to Adjust Without Aid,Cannot Adjust Independently,Yes,Urgent,310000,Acute MI; emergency PCI performed. Family borrowed ₹30k from neighbors; cannot cover ICU charges.`;

  const NUMERIC_FIELDS = new Set([
    "Age",
    "SeverityScore",
    "TotalRequiredINR",
    "AmountPaidINR",
    "InsuranceCoveredINR",
    "PendingAmountINR",
    "MonthlyFamilyIncomeINR",
    "EarningMembersCount",
    "DependentsCount",
    "RecommendedAidINR",
  ]);

  const CSV_HEADERS = [
    "PatientID", "PatientName", "Age", "Gender", "CityDistrict",
    "AdmissionDate", "DischargeOrExpectedDate", "WardBed", "PrimaryDiagnosis",
    "AttendingDoctor", "ClinicalStatus", "BedStatus", "SeverityScore",
    "IsSeriousInBed", "IsRelieved", "TotalRequiredINR", "AmountPaidINR",
    "InsuranceCoveredINR", "PendingAmountINR", "FinancialStatus",
    "FamilyIncomeSource", "MonthlyFamilyIncomeINR", "EarningMembersCount",
    "DependentsCount", "AdjustmentPlan", "AdjustmentFeasibility",
    "NeedsFinancialHelp", "FinancialHelpPriority", "RecommendedAidINR",
    "SocialWorkerNotes"
  ];

  function parseCsvLine(line) {
    const out = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === "," && !inQuotes) {
        out.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
    out.push(current);
    return out;
  }

  function normalizeRecord(raw) {
    const rec = { ...raw };
    for (const key of NUMERIC_FIELDS) {
      const n = Number(rec[key]);
      rec[key] = Number.isFinite(n) ? n : 0;
    }
    rec.PendingAmountINR = Math.max(0, rec.TotalRequiredINR - rec.AmountPaidINR);
    rec.IsRelieved = rec.ClinicalStatus === "Relieved" ? "Yes" : "No";
    rec.IsSeriousInBed =
      rec.ClinicalStatus === "Serious in Bed" || rec.ClinicalStatus === "Critical - ICU"
        ? "Yes"
        : "No";
    if (!rec.FinancialHelpPriority) {
      rec.FinancialHelpPriority = rec.NeedsFinancialHelp === "Yes" ? "Moderate" : "None";
    }
    return rec;
  }

  function parseCsv(csvText) {
    const lines = csvText.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l) => l.trim().length > 0);
    if (lines.length < 2) return [];
    const headers = parseCsvLine(lines[0]).map((h) => h.trim());
    const rows = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = parseCsvLine(lines[i]);
      const obj = {};
      headers.forEach((h, idx) => {
        obj[h] = cols[idx] !== undefined ? cols[idx].trim() : "";
      });
      if (obj.PatientID || obj.PatientName) {
        rows.push(normalizeRecord(obj));
      }
    }
    return rows;
  }

  function escapeCsvValue(val) {
    const str = val === null || val === undefined ? "" : String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function toCsv(records) {
    const headerRow = CSV_HEADERS.join(",");
    const bodyRows = records.map((r) =>
      CSV_HEADERS.map((h) => escapeCsvValue(r[h])).join(",")
    );
    return [headerRow, ...bodyRows].join("\n");
  }

  function loadPatients() {
    try {
      const saved = global.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(normalizeRecord);
        }
      }
    } catch (e) {
      // ignore storage errors
    }
    return parseCsv(DEFAULT_CSV);
  }

  function savePatients(list) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      // ignore storage errors
    }
  }

  function resetPatients() {
    const defaults = parseCsv(DEFAULT_CSV);
    savePatients(defaults);
    return defaults;
  }

  function formatINR(num) {
    const n = Math.round(Number(num) || 0);
    return "₹" + n.toLocaleString("en-IN");
  }

  function formatINRCompact(num) {
    const n = Number(num) || 0;
    if (n >= 10000000) return "₹" + (n / 10000000).toFixed(2) + " Cr";
    if (n >= 100000) return "₹" + (n / 100000).toFixed(2) + " L";
    if (n >= 1000) return "₹" + (n / 1000).toFixed(1) + "k";
    return "₹" + Math.round(n);
  }

  MedCare.data = {
    CSV_HEADERS,
    loadPatients,
    savePatients,
    resetPatients,
    parseCsv,
    toCsv,
    normalizeRecord,
    formatINR,
    formatINRCompact,
  };
})(window);
