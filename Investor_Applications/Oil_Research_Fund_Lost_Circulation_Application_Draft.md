# Oil Research & Technology Fund — AI-Based Lost Circulation Modelling
## Investment / Technology Development Application Draft

**Applicant:** PetroPalaToos  
**Investor:** صندوق پژوهش و فناوری صنعت نفت  
**Product repository:** https://github.com/parsasohrab1/i-drill  
**Related product:** i-Drill intelligent drilling platform; Lost Circulation should be scoped as a dedicated module.

## 1. Executive summary
An AI decision-support module for early detection, severity estimation and mitigation planning of drilling-fluid lost circulation. It combines drilling telemetry, mud properties, formation context, operational events and historical loss records to estimate loss risk and support LCM selection / response planning. Initial release should be advisory-only; no autonomous rig control.

## 2. Problem and customer
Lost circulation can cause non-productive time, fluid/material loss, well-control complexity and additional intervention costs. Target customers include drilling contractors, operators, drilling engineering teams, mud service companies and well-planning groups.

## 3. Product architecture
- Ingest WOB, RPM, torque, flow-in/out, standpipe pressure, pit volume, mud weight/rheology, depth and lithology/formation markers.
- Data quality and event alignment.
- Classification / forecasting of loss onset and severity.
- Explainable risk indicators and uncertainty bands.
- Scenario-based LCM recommendation support with human approval.
- Well-by-well performance feedback and model recalibration.

## 4. Six-month pilot
M1: select basin/well cohort and data dictionary; secure data access.  
M2: clean and label historical loss events; build baseline rules.  
M3: train and validate first models using well-wise/time-wise splits.  
M4: integrate module into i-Drill dashboard and replay historical wells.  
M5: expert review and prospective shadow-mode pilot.  
M6: validation report, risk controls, deployment and commercialization plan.

## 5. KPIs
Event detection lead time; precision/recall; severity classification; false alarm rate; loss volume estimation error; LCM recommendation review/acceptance; NPT reduction potential (only measured in a controlled pilot).

## 6. Fit with Oil Fund
Publicly reported Oil Research & Technology Fund calls have included digital transformation in oil, AI in oil industry, smart infrastructure monitoring, integrated management software, IoT for oil/gas/petrochemical facilities, smart oilfield and advanced data analytics. These historical calls support thematic fit but do not establish an active open call or a fixed 1-billion-toman ticket today.

## 7. Funding request
No verified public rule establishing a 1-billion-toman maximum for this product was found. Ask the Fund for its current investment/acceleration form, whether support is equity, loan, grant or co-development, and the maximum eligible amount. Request an amount calculated from the data acquisition, model validation and field-pilot budget.

## 8. Evidence and attachments
i-Drill demo and repository; module-specific SRS; synthetic/real data provenance; event-label protocol; well-wise validation report; model card; uncertainty/safety note; pilot LOI; team CVs; IP and freedom-to-operate review; itemized budget and financial model.

## 9. Submission caveats
- The current i-Drill repository is a broader drilling intelligence platform; the application must include a clearly isolated Lost Circulation module and roadmap.
- Do not claim validated field performance without real well data and independent review.
- Confirm the Fund's current intake route and call status before submitting.