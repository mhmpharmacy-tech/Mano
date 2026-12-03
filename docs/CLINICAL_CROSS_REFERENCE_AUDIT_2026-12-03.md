# Clinical cross-reference audit — 2026-12-03

Scope: PR #69, initial HEAD 117833e729df7050af9968d8157423b5071df1b6. Registry inventory: 118 ingredient profiles, 301 distinct linked product keys, 520 unified catalog items. All 118 profiles had clinicalApproved=false and dose=null. This is a preliminary evidence review, not a clinical sign-off, not executable prescribing advice and not product-label verification.

| Profile | Preliminary finding | Reference access |
|---|---|---|
| ondansetron-oral | Acute gastroenteritis: ORS is foundational; selected persistent vomiting interfering with ORS may warrant clinician-directed ondansetron. US label recommends ECG monitoring with electrolyte abnormalities, heart failure, bradyarrhythmia, or concurrent QT-prolonging drugs. Registry scope and warning amended in 621c345fed49458d617d50b0b45ec71d1d35b810. | UpToDate public patient education and DailyMed label; full Medscape monograph not verified. |
| montelukast-oral | Existing neuropsychiatric boxed warning and restricted allergic-rhinitis use agree with accessible Medscape reporting, an UpToDate-linked guideline abstract and current US labeling. No change required to these specific warnings. | Not a complete monograph review. |
| acetaminophen-oral | Existing duplicate ingredient, hepatic toxicity, concentration and age cautions retained; AAP 2026 public dosing-table information supports concentration-specific instructions. | Complete UpToDate and Medscape monographs not verified. |
| ibuprofen-oral | Existing under-six-month restriction absent physician direction and renal/dehydration precautions retained; AAP and pediatric hospital drug reference support these cautions. | Complete UpToDate and Medscape monographs not verified. |

## Evidence consulted
- UpToDate: https://www.uptodate.com/contents/acute-diarrhea-in-children-beyond-the-basics/print (patient education; not professional monograph)
- UpToDate: https://www.uptodate.com/contents/pharmacotherapy-of-allergic-rhinitis/abstract/1-9 (linked guideline abstract; not complete topic)
- Medscape: https://www.medscape.com/viewarticle/926271 (FDA safety news; not drug monograph)
- DailyMed ondansetron: https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e87a5803-e872-43f7-8a15-79aa236e8c07 (sections 5.2 and 5.3; US ODT label, not verification of Iranian oral liquid)
- DailyMed Singulair: https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=482dcc92-b47f-4ea6-854a-f5ac2aea7842
- AAP acetaminophen: https://www.healthychildren.org/English/safety-prevention/at-home/medication-safety/Pages/Acetaminophen-for-Fever-and-Pain.aspx
- AAP ibuprofen: https://www.healthychildren.org/English/safety-prevention/at-home/medication-safety/Pages/Ibuprofen-for-Fever-and-Pain.aspx
- McMaster Children's Hospital pediatric drug dosing: https://app.hhsc.ca/dose/pedsView.aspx?ID=115

## Remaining release gates
114 other profiles have not received this cross-reference review. For all 118, independently review complete professional sources, indication-specific age/weight limits and maximum dose, route and formulation, renal/hepatic impairment, contraindications, interactions, adverse effects, monitoring, local labels and strength, and off-label status. Record source title, section, revision/access date, discrepancies and human reviewer sign-off. Supplement claims also require exact composition/strain/quantity and relevant primary evidence. Preserve clinicalApproved=false, labelVerified=false and dose=null pending verification. Do not treat these four selected findings or successful CI as clinical approval. Exact-head CI required; PR #69 targets main and was draft/nonmergeable at initial inspection. Do not merge or deploy on the basis of this partial audit.
