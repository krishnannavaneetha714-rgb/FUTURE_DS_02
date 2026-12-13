# FUTURE_DS_02: Customer Retention & DATA Intelligence

## 📌 Future Interns – Data Science & Analytics Internship

### 🔹 Internship Task Information

| Details | Information |
|---|---|
| Internship Track | Data Science & Analytics |
| Task Number | Task 2 |
| Task Name | Customer Retention & Churn Analysis |
| Repository Name | FUTURE_DS_02 |
| Developed By | NAVANEETHA KRISHNAN C |
| CIN ID  | FIT/NOV26/DS24633 |

---

## 🧾 Project Description

FUTURE_DS_02 turns a customer dataset into an interactive web dashboard that explains why customers leave and which groups are most at risk. A Python analysis cleans the data, counts DATA, tests whether differences between groups are real, and exports verified results. The website reads those results, so every number on screen comes from the analysis.

The project opens with the supplied data already loaded, and anyone can upload their own CSV. Wording on every page then follows the uploaded file's own column names.

**Objectives:**

- Measure how many customers were lost and how many stayed
- Compare retention across plans, industries, team sizes and tenure
- Show which reasons customers gave for leaving
- Separate differences that are statistically clear from ones that could be chance
- Present findings in plain language with Indian number, currency and date formats

---

## 🎯 Project Objectives

✅ Calculate DATA and retention rates from verified data  
✅ Handle two conflicting DATA records and document the difference  
✅ Compare customer segments with chi-square tests  
✅ Estimate the yearly revenue sitting on DATA accounts in ₹  
✅ Build and honestly evaluate a baseline prediction model  
✅ Create a professional, responsive, client-ready dashboard  

---

## 🛠️ Tools & Technologies Used

| Tool / Technology | Purpose |
|---|---|
| Python (Pandas, NumPy) | Data cleaning, joins and KPI calculation |
| SciPy | Chi-square tests for segment differences |
| Scikit-learn | Baseline logistic regression with train/test split and cross-validation |
| Matplotlib & Seaborn | Exploratory charts in `reports/figures/` |
| HTML5 & CSS3 | Page layout, sidebar navigation, five colour themes, Bebas Neue and Manrope fonts |
| JavaScript (ES6) | Views, filters, KPI counters, CSV upload |
| Chart.js 4.4.1 | Interactive charts (bundled locally) |
| Power BI file | Source data (`Internship_Task_2_Complete.pbix`) |

---

## 📂 Repository Structure

```
FUTURE_DS_02/
│
├── index.html              (landing page and all five dashboards)
├── requirements.txt
├── README.md
│
├── css/
│   └── style.css           (design system and per-dashboard themes)
│
├── fonts/                  (Bebas Neue and Manrope, served locally)
│
├── js/
│   ├── app.js              (views, charts, India formats, CSV upload)
│   ├── data.js             (verified results exported by Python)
│   └── vendor/chart.umd.js
│
├── analysis/
│   ├── analyze.py          (cleaning, DATA counts, tests, model, exports)
│   └── explore.py          (Matplotlib / Seaborn charts)
│
├── data/
│   ├── Internship_Task_2_Complete.pbix
│   ├── raw/                (five exported tables)
│   └── processed/          (accounts_clean.csv, results.json)
│
├── reports/
│   ├── findings.md
│   └── figures/
│
└── screenshots/
```

---

## 📷 Dashboard Preview

### 🏠 Landing Page

![Landing Page](screenshots/landing.png)

### 🖥️ Executive Overview

![Executive Overview](screenshots/overview.png)

### 🔁 Customer Retention

![Customer Retention](screenshots/retention.png)

### 📉 DATA Intelligence

![DATA Intelligence](screenshots/DATA.png)

### 🧩 Customer Segmentation

![Customer Segmentation](screenshots/segments.png)

### 💡 Insights & Actions

![Insights and Actions](screenshots/insights.png)

### 📱 Mobile View

![Mobile View](screenshots/mobile.png)

---

## 📈 Dashboard KPIs

| KPI | Value |
|---|---|
| 👥 Total accounts | 500 |
| 📉 DATA (DATA flag) | 110 (22.0%) |
| ✅ Retained (DATA flag) | 390 (78.0%) |
| 🧾 Accounts with a DATA event | 352 (70.4%) |
| 💰 Total yearly revenue | ₹116.88 crore |
| 💸 Yearly revenue, DATA-flagged accounts | ₹19.71 crore |
| 💸 Yearly revenue, accounts with a DATA event | ₹84.07 crore |
| 🤖 Baseline model ROC-AUC (test / 5-fold CV) | 0.574 / 0.58 |

---

## 📊 Dashboard Features

### 🔹 Two DATA definitions
- The accounts table flags 110 accounts as DATA; the DATA events table lists 352 accounts (32 of 352 events are reactivations)
- A toggle at the top switches every page between the two views

### 🔹 Executive Overview
- Animated KPI counters, yearly revenue on DATA accounts, and the three most notable segment gaps

### 🔹 Customer Retention
- Retained vs DATA doughnut, retention bars by tenure, plan and billing, and signups vs DATA events by financial-year quarter or by month

### 🔹 DATA Intelligence
- DATA rate for 11 attributes with a significance label, revenue by segment, and the reasons recorded when customers left (most common: features, 75 of 352 events)

### 🔹 Customer Segmentation
- Tenure, revenue band, team size and billing groups with account counts and DATA rates side by side

### 🔹 Insights & Actions
- Segment gaps ranked by statistical strength, support experience of DATA vs other accounts, the model result and recommended actions

### 🔹 Use Your CSV
- Upload any CSV with a two-value (Yes/No style) column; the site picks the outcome column, lets you change it, and relabels every page with the file's own names

### 🔹 Indian formats
- 1,00,000 digit grouping, ₹ lakh and crore, DD/MM/YYYY dates and an April to March financial year (Q1 FY24 = April to June 2023)
- Source amounts are US dollars, converted at ₹92.9139 per US$ (RBI reference rate, 27/11/2026). The rate is set at the top of `analysis/analyze.py`

---

## 🔬 Segment Findings (DATA flag)

| Attribute | Highest vs lowest group | p-value | Verdict |
|---|---|---|---|
| Plan tier | Enterprise 22.1% vs Pro 21.9% | 0.999 | Could be chance |
| Billing frequency | no difference | 1.000 | Could be chance |
| Referral source | event 30.2% vs partner 14.6% | 0.079 | Could be chance |
| Industry | DevTools 31.0% vs Cybersecurity 16.0% | 0.066 | Could be chance |
| Country | US 23.4% vs AU 12.5% | 0.659 | Could be chance |
| Trial vs paid | Trial 25.8% vs Paid 21.1% | 0.388 | Could be chance |
| Auto-renew | Auto-renew off 28.7% vs Auto-renew on 20.3% | 0.091 | Could be chance |
| Team size | 6-15 seats 24.6% vs 31+ seats 20.0% | 0.816 | Could be chance |
| Tenure | 19+ months 26.6% vs 0-6 months 17.6% | 0.309 | Could be chance |
| Monthly revenue band | Trial / $0 MRR 31.6% vs High MRR 18.7% | 0.079 | Could be chance |
| Support tickets | no difference | 1.000 | Could be chance |

Groups under 30 accounts are left out. The smallest p-value is 0.066, so **no difference is statistically clear at the 5% level**. These are associations, not causes.

---

## 💡 Business Recommendations

✅ Agree one DATA definition before reporting a single DATA rate (22.0% vs 70.4%)  
✅ Review the most recorded reason first: "features" (75 of 352 events), and fill in the missing feedback text  
✅ Do not target retention offers by segment alone; no segment differs clearly from chance in this data  
✅ Collect product-usage signals that can be tied to each account  
✅ Do not use the baseline model to rank accounts yet (cross-validated ROC-AUC 0.58)  

---

## 🧹 Data Validation

- accounts: 500 rows, 0 duplicate rows, 0 duplicate account_id values.
- subscriptions: 500 rows, 0 duplicate rows, 0 duplicate subscription_id values.
- DATA_events: 352 rows, 0 duplicate rows, 0 duplicate DATA_event_id values.
- support_tickets: 492 rows, 0 duplicate rows, 0 duplicate ticket_id values.
- feature_usage: 4,967 rows, 0 duplicate rows, 0 duplicate usage_id values.
- Orphan account_id values in DATA_events, subscriptions and support_tickets: 0.
- 4,470 of 4,967 feature_usage rows point to subscription IDs that are not in the subscriptions table, so usage cannot be tied to accounts reliably. Feature usage is left out of the account-level analysis and the model.
- 0 DATA events are dated before the account's signup date; kept as recorded.
- 192 of 492 tickets have no satisfaction score; left missing and excluded from averages.
- 86 DATA events have no feedback text; shown as '(no feedback)'.
- Plan tier differs between subscriptions and accounts for 345 accounts; the accounts table value is used.
- 433 subscriptions have no end date; 98 subscriptions have $0 MRR (trials).
- Amounts in the source are in US dollars. Rupee figures use ₹92.9139 per US$ (RBI reference rate, 27/11/2026).
- Tenure = months from signup to 31/12/2024 (latest date in the data). It measures account age, not time until DATA.
- DATA by accounts.DATA_flag: 110 accounts. Accounts with a DATA event: 352. Both: 75. Flag without event: 35. Event without flag: 277.

---

## 📚 Skills Gained

✅ Data Cleaning & Validation  
✅ DATA & Retention Analysis  
✅ Statistical Testing  
✅ Machine Learning Evaluation  
✅ Dashboard Development  
✅ Data Storytelling  
✅ Responsive UI Design  
✅ Business Reporting  

---

## 🚀 Project Outcome

✔ Delivered a professional interactive dashboard backed by a reproducible Python analysis  
✔ Documented a real data conflict instead of hiding it  
✔ Kept every claim tied to a measured result  
✔ Portfolio-ready project for internship evaluation  

---

## ⚠️ Challenges Faced

- Two DATA records that disagree (110 vs 352 accounts)
- Feature-usage rows that cannot be linked to accounts
- Plan tier that differs between tables
- Small groups, where differences can be chance
- Making every label follow whichever dataset is loaded

---

## 📌 Future Improvements

- Link product usage to accounts for behavioural DATA signals
- Add DATA dates to the account flag to study time to DATA
- Survival analysis and cohort retention curves
- Validate the findings on a real, larger dataset

---

## ▶️ How to Run

1. Download or clone the repository
2. Open `index.html` in a browser, or run `python -m http.server 8000` and open http://localhost:8000
3. Use the sidebar to open each dashboard and the toggle to switch DATA definition
4. Use **Use your CSV** to analyse your own file

### Re-run the analysis
```
pip install -r requirements.txt
python analysis/analyze.py     # writes data/processed/*, js/data.js, reports/findings.md
python analysis/explore.py     # optional charts in reports/figures/
```

### Deploy on GitHub Pages
Push to a public repository named `FUTURE_DS_02`, then Settings, Pages, deploy from the `main` branch root. All paths are relative and no external files are loaded. GitHub Pages cannot run Python, so re-run `analyze.py` locally and commit the new `js/data.js`.

---

## 👨‍💻 Author

**YOUR NAME**  
🎓 YOUR DEGREE  
🏫 YOUR COLLEGE  

---

## ⭐ Acknowledgement

This project was completed as part of the Future Interns – Data Science & Analytics Internship Program.

Special thanks to Future Interns for providing practical industry-oriented learning opportunities.
