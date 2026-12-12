# 06 — Financial plan
[Index](README.md)

All figures are illustrative assumptions, not forecasts or traction. Gross list-price ARR is annualized end-of-period subscription value, not collected annual revenue. B2C prices include assumed VAT; B2B prices before tax; gross ARR therefore is not net accounting revenue. Customer cohorts assumed distinct.

## Three-year growth scenario
| Metric | Y1 | Y2 | Y3 |
|---|---:|---:|---:|
| Registered consumers | 5,000 | 25,000 | 100,000 |
| Paid conversion | 3% | 5% | 5% |
| Paid consumers | 150 | 1,250 | 5,000 |
| Paying practices | 10 | 50 | 200 |
| Institutional members | 0 | 2,000 | 10,000 |
| Consumer ARR (€) | 8,982 | 74,850 | 299,400 |
| Practice ARR (€) | 11,880 | 59,400 | 237,600 |
| Institutional ARR (€) | 0 | 48,000 | 240,000 |
| Total gross ARR (€) | 20,862 | 182,250 | 777,000 |
| Gross MRR (€) | 1,738.50 | 15,187.50 | 64,750 |

Formulas: paid consumers × €4.99 × 12; practices × €99 × 12; enrolled members × €2 × 12. Assumes monthly consumer subscriptions, no annual discount mix. Y3 mix: 38.5% B2C, 30.6% B2B, 30.9% B2B2C.

## Unit economics
Consumer price €4.99; excluding assumed 20% VAT €4.16; payment/distribution €0.50; AI €0.30; hosting €0.20; variable support €0.30; contribution €2.86 (~69%). At 6% monthly churn: lifetime 16.7 months; contribution LTV €47.67; assumed paid CAC €15; LTV/CAC 3.18x; payback 5.24 months. Constant churn, undiscounted, excludes free-tier subsidy.
At 5% conversion, 19 free users per paid user. At €0.10/free user/month, net contribution per paid user after free-tier subsidy €0.96; at €0.20 it is −€0.94. Subsidy-adjusted LTV at €0.10 is €16 and LTV/CAC ~1.07x; acquisition payback ~15.6 months. Optimize deterministic summaries and hosting; validate actual active-user costs.

## Fixed operating budget (illustrative monthly)
Engineering/product €8,000; infrastructure baseline €1,000; clinical/regulatory €1,500; marketing/sales €2,000; legal/accounting €1,000; insurance/security/contingency €1,500 = €15,000. Treat these as fixed/baseline costs separate from variable unit costs to avoid double counting. Costs likely grow and may underestimate compliance.

## End-period operating balance
Assume contribution €2.86/paid consumer, €79/practice, €1.50/institutional member, €0.10/free registered consumer and €15K fixed/month.
| Metric (€ monthly) | Y1 | Y2 | Y3 |
|---|---:|---:|---:|
| Paid contribution | 1,219 | 10,525 | 45,100 |
| Free user cost | 485 | 2,375 | 9,500 |
| Fixed costs | 15,000 | 15,000 | 15,000 |
| Balance | -14,266 | -6,850 | 20,600 |

Formula: 2.86P + 79B + 1.5I − 0.10F − fixed. At Y3 fixed costs of €35K, balance is only €600; at €0.20/free user and €35K fixed, balance is −€8,900. No reliable break-even date or cashflow forecast can be inferred without monthly cohorts, churn, collection, acquisition and hiring schedules.

## Funding hypothesis
€250K pre-seed: product/engineering €100K (40%); clinical/legal €50K (20%); security/infrastructure €37.5K (15%); acquisition/pilots €37.5K (15%); reserve €25K (10%). At constant €15K net burn, theoretical runway 16.7 months, or 15 months excluding reserve; one-off costs and timing reduce runway. Not confirmed financing or valuation. Build monthly P&L/cashflow and obtain quotes before fundraising.
