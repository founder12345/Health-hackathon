# 08 — Medical, regulatory and business risk
[Index](README.md)

## Medical boundaries
Documentation and consultation preparation only; no diagnosis, prescriptions, disease probabilities, causal claims, biological-age scores or lifespan predictions. Never imply waiting is safe. Follow-ups are documentation reminders, not clinical advice. Any triage/safety pathway requires clinician review; avoid excessive tracking and alarming messaging. Clearly label self-reported information; validate summaries against source records and let users correct errors.

WHO functional-ability framework supports positioning, not SIGNAL efficacy. Cochrane 2013 appointment reminder review: attendance 78.6% versus 67.8% without reminders; cannot extrapolate to symptom follow-ups. PRO-TECT oncology monitoring research is disease-specific and clinician-integrated, not evidence of SIGNAL outcomes.

## Regulatory gates
EU MDR: assess intended purpose and actual functionality using MDCG 2019-11 rev.1 (June 2025). A disclaimer alone does not establish exemption. GDPR: lawful basis under Art. 6 and condition under Art. 9, transparency, rights, retention, security, processor agreements, DPIA where required. France HDS: determine applicability and certified hosting arrangements; ordinary cloud hosting alone does not prove compliance. Assess EU AI Act, provider contracts and data transfers. Obtain specialist legal/clinical review before real-world use.

## Technical status at prior inspection
Local browser storage and deterministic summaries implemented; Supabase Auth/Edge Function scaffold and SQL RLS policies present; frontend login and session lifecycle not connected. Deployed controls, cross-user access, credential handling and clinical safety were not tested. Recheck latest code. Synthetic adult records only today.

## SWOT
Strengths: visual interface, linked observations, functional positioning, complementary team, low-cost demo.
Weaknesses: limited differentiation, no demand validation or clinical evidence, incomplete production security, unvalidated pricing, self-report dependence.
Opportunities: ageing population, French prevention, independent practices, mutuelles and LGC interoperability.
Threats: Guava/Bearable, public alternatives, incumbents, churn, CAC, privacy/regulatory incidents.

## Risk register
| Risk | Priority | Mitigation |
|---|---|---|
| False reassurance or medical error | Critical | Restrict outputs; clinical review and safety testing |
| Privacy breach | Critical | Authentication, authorization, security testing |
| Low retention | Critical | Reduce friction; measure usage without compulsive engagement |
| Professional rejection | Critical | No extra dashboard; test usefulness and workload |
| Weak willingness to pay | High | Price tests, avoid premature paid acquisition |
| Replication | High | Trust, usability and distribution |
| Slow institutional sales | High | Start with independent practices |
| Free-user costs | High | Cost tracking and deterministic processing |
| Compliance costs | High | Early classification and quotes |

No claim of regulatory approval or clinical effectiveness.
