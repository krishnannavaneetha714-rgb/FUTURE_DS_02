"""Churn analysis for the RavenStack tables inside Internship_Task_2_Complete.pbix.

Usage:  python analysis/analyze.py
        python analysis/analyze.py --from-pbix data/Internship_Task_2_Complete.pbix   (re-extract raw tables first)
Writes: data/processed/accounts_clean.csv, data/processed/results.json, js/data.js, reports/findings.md
"""
import json, pathlib, re, sys, warnings
import numpy as np
import pandas as pd
from scipy.stats import chi2_contingency

warnings.filterwarnings("ignore")
# Source amounts are in US dollars. Rupee figures use the RBI reference rate for 27/11/2026
# (MSEI archive of RBI rates). Change these two lines to use a different rate.
USD_INR, USD_INR_DATE = 92.9139, "2026-11-27"
inr = lambda usd: int(round(float(usd) * USD_INR))
ROOT = pathlib.Path(__file__).resolve().parents[1]
RAW, OUT = ROOT / "data" / "raw", ROOT / "data" / "processed"
OUT.mkdir(parents=True, exist_ok=True); (ROOT / "reports").mkdir(exist_ok=True)

if "--from-pbix" in sys.argv:
    from pbixray import PBIXRay
    model = PBIXRay(sys.argv[sys.argv.index("--from-pbix") + 1]); RAW.mkdir(parents=True, exist_ok=True)
    for name in model.tables:
        if name.startswith("ravenstack"):
            model.get_table(name).to_csv(RAW / f"{name}.csv", index=False)

def load(name, dates=()):
    return pd.read_csv(RAW / f"ravenstack_{name}.csv", parse_dates=list(dates))

acc = load("accounts", ["signup_date"]); ev = load("churn_events", ["churn_date"])
sub = load("subscriptions", ["start_date", "end_date"])
tix = load("support_tickets", ["submitted_at", "closed_at"]); use = load("feature_usage", ["usage_date"])

# ---------- 1. inspection and cleaning log ----------
log, tables = [], {}
for name, df, key in [("accounts", acc, "account_id"), ("subscriptions", sub, "subscription_id"),
                      ("churn_events", ev, "churn_event_id"), ("support_tickets", tix, "ticket_id"),
                      ("feature_usage", use, "usage_id")]:
    tables[name] = len(df)
    log.append(f"{name}: {len(df):,} rows, {int(df.duplicated().sum())} duplicate rows, {int(df[key].duplicated().sum())} duplicate {key} values.")
orph = int((~ev.account_id.isin(acc.account_id)).sum() + (~sub.account_id.isin(acc.account_id)).sum() + (~tix.account_id.isin(acc.account_id)).sum())
log.append(f"Orphan account_id values in churn_events, subscriptions and support_tickets: {orph}.")
bad_use = int((~use.subscription_id.isin(sub.subscription_id)).sum())
log.append(f"{bad_use:,} of {len(use):,} feature_usage rows point to subscription IDs that are not in the subscriptions table, so usage cannot be tied "
           "to accounts reliably. Feature usage is left out of the account-level analysis and the model.")
m = ev.merge(acc[["account_id", "signup_date"]], on="account_id")
log.append(f"{int((m.churn_date < m.signup_date).sum())} churn events are dated before the account's signup date; kept as recorded.")
log.append(f"{int(tix.satisfaction_score.isna().sum())} of {len(tix)} tickets have no satisfaction score; left missing and excluded from averages.")
log.append(f"{int(ev.feedback_text.isna().sum())} churn events have no feedback text; shown as '(no feedback)'.")
m = sub.merge(acc[["account_id", "plan_tier"]], on="account_id", suffixes=("", "_acc"))
log.append(f"Plan tier differs between subscriptions and accounts for {int((m.plan_tier != m.plan_tier_acc).sum())} accounts; the accounts table value is used.")
log.append(f"{int(sub.end_date.isna().sum())} subscriptions have no end date; {int((sub.mrr_amount == 0).sum())} subscriptions have $0 MRR (trials).")

# ---------- 2. one row per account ----------
REF = max(acc.signup_date.max(), ev.churn_date.max())
log.append(f"Amounts in the source are in US dollars. Rupee figures use ₹{USD_INR} per US$ (RBI reference rate, {USD_INR_DATE[8:]}/{USD_INR_DATE[5:7]}/{USD_INR_DATE[:4]}).")
log.append(f"Tenure = months from signup to {REF.strftime('%d/%m/%Y')} (latest date in the data). It measures account age, not time until churn.")
for c in ["resolution_time_hours", "first_response_time_minutes", "satisfaction_score"]:
    tix[c] = tix[c].astype(float)
tk = tix.groupby("account_id").agg(tickets=("ticket_id", "count"), avg_satisfaction=("satisfaction_score", "mean"),
                                   avg_resolution_hrs=("resolution_time_hours", "mean"), escalations=("escalation_flag", "sum"))
d = (acc.merge(sub[["account_id", "mrr_amount", "arr_amount", "billing_frequency", "auto_renew_flag"]], on="account_id", how="left")
        .merge(tk, on="account_id", how="left")
        .merge(ev[["account_id", "reason_code"]], on="account_id", how="left"))
assert len(d) == len(acc), "join duplicated accounts"
for c in ["tickets", "escalations", "mrr_amount", "arr_amount"]:
    d[c] = d[c].fillna(0)
d["seats"] = d.seats.astype(int)
d["has_churn_event"] = d.reason_code.notna().astype(int)
d["churn_flag"] = d.churn_flag.astype(int)
d["tenure_months"] = ((REF - d.signup_date).dt.days / 30.44).round(1)
d["tenure_band"] = pd.cut(d.tenure_months, [-0.1, 6, 12, 18, 99], labels=["0-6 months", "7-12 months", "13-18 months", "19+ months"])
d["seat_band"] = pd.cut(d.seats, [0, 5, 15, 30, 10**5], labels=["1-5 seats", "6-15 seats", "16-30 seats", "31+ seats"])
d["ticket_band"] = pd.cut(d.tickets, [-1, 0, 1, 2, 10**3], labels=["0 tickets", "1 ticket", "2 tickets", "3+ tickets"])
paid = d.mrr_amount > 0
d["mrr_band"] = "Trial / $0 MRR"
d.loc[paid, "mrr_band"] = pd.qcut(d.loc[paid, "mrr_amount"].rank(method="first"), 3, labels=["Low MRR", "Mid MRR", "High MRR"]).astype(str)
d["account_type"] = np.where(d.is_trial.astype(bool), "Trial", "Paid")
d["auto_renew"] = np.where(d.auto_renew_flag.fillna(False).astype(bool), "Auto-renew on", "Auto-renew off")
d.drop(columns=["auto_renew_flag"]).to_csv(OUT / "accounts_clean.csv", index=False)

# ---------- 3. segments and significance ----------
DIMS = {"plan_tier": "Plan tier", "billing_frequency": "Billing frequency", "referral_source": "Referral source",
        "industry": "Industry", "country": "Country", "account_type": "Trial vs paid", "auto_renew": "Auto-renew",
        "seat_band": "Team size", "tenure_band": "Tenure", "mrr_band": "Monthly revenue band", "ticket_band": "Support tickets"}
dims, pvals = {}, {}
for col in DIMS:
    dims[col] = [dict(label=str(k), customers=len(g), churned=int(g.churn_flag.sum()), churn_rate=round(g.churn_flag.mean() * 100, 1),
                      event_accounts=int(g.has_churn_event.sum()), event_rate=round(g.has_churn_event.mean() * 100, 1),
                      arr_total=inr(g.arr_amount.sum()), arr_flag=inr(g.loc[g.churn_flag == 1, "arr_amount"].sum()), arr_events=inr(g.loc[g.has_churn_event == 1, "arr_amount"].sum()))
                 for k, g in d.groupby(col, observed=True)]
    pvals[col] = {}
    for key, tgt in [("flag", "churn_flag"), ("events", "has_churn_event")]:
        try:
            pvals[col][key] = round(float(chi2_contingency(pd.crosstab(d[col], d[tgt]))[1]), 4)
        except ValueError:
            pvals[col][key] = None

N = len(d)
kpi = dict(customers=N, flag=int(d.churn_flag.sum()), events=int(d.has_churn_event.sum()), arr_total=inr(d.arr_amount.sum()),
           arr_flag=inr(d.loc[d.churn_flag == 1, "arr_amount"].sum()), arr_events=inr(d.loc[d.has_churn_event == 1, "arr_amount"].sum()))
log.append(f"Churn by accounts.churn_flag: {kpi['flag']} accounts. Accounts with a churn event: {kpi['events']}. "
           f"Both: {int(((d.churn_flag == 1) & (d.has_churn_event == 1)).sum())}. Flag without event: {int(((d.churn_flag == 1) & (d.has_churn_event == 0)).sum())}. "
           f"Event without flag: {int(((d.churn_flag == 0) & (d.has_churn_event == 1)).sum())}.")

# ---------- 4. time, reasons, support ----------
months = pd.period_range(acc.signup_date.min(), REF, freq="M").astype(str)
per_month = lambda s: s.dt.to_period("M").astype(str).value_counts().reindex(months, fill_value=0)
trend = dict(months=list(months), signups=[int(x) for x in per_month(acc.signup_date)], churn_events=[int(x) for x in per_month(ev.churn_date)])
def fyq(ts):  # Indian financial year runs April to March; Q1 = Apr-Jun. FY24 = Apr 2023 to Mar 2024.
    fy = ts.year + 1 if ts.month >= 4 else ts.year
    return f"Q{((ts.month - 4) % 12) // 3 + 1} FY{str(fy)[2:]}"
quarters = list(dict.fromkeys(fyq(t) for t in pd.date_range(acc.signup_date.min().replace(day=1), REF, freq="MS")))
per_q = lambda s_: s_.map(fyq).value_counts().reindex(quarters, fill_value=0)
trend_fy = dict(quarters=quarters, signups=[int(x) for x in per_q(acc.signup_date)], churn_events=[int(x) for x in per_q(ev.churn_date)])
reasons = dict(
    total=len(ev), reactivations=int(ev.is_reactivation.sum()),
    by_reason=[dict(label=k, n=int(v)) for k, v in ev.reason_code.value_counts().items()],
    by_feedback=[dict(label=k, n=int(v)) for k, v in ev.feedback_text.fillna("(no feedback)").value_counts().items()],
    preceded_by_upgrade=int(ev.preceding_upgrade_flag.sum()), preceded_by_downgrade=int(ev.preceding_downgrade_flag.sum()),
    refund_events=int((ev.refund_amount_usd > 0).sum()))
tg = tix.merge(acc[["account_id", "churn_flag"]], on="account_id")
n_acc = d.groupby("churn_flag").size()
support = []
for flag, g in tg.groupby("churn_flag"):
    support.append(dict(group="Churn-flagged" if flag else "Not flagged", accounts=int(n_acc[flag]), tickets_per_account=round(len(g) / n_acc[flag], 2),
                        avg_satisfaction=round(g.satisfaction_score.mean(), 2), avg_resolution_hrs=round(g.resolution_time_hours.mean(), 1),
                        escalation_rate=round(g.escalation_flag.mean() * 100, 1)))

# ---------- 5. baseline model (optional) ----------
model_out = None
try:
    from sklearn.compose import ColumnTransformer
    from sklearn.linear_model import LogisticRegression
    from sklearn.metrics import roc_auc_score
    from sklearn.model_selection import cross_val_score, train_test_split
    from sklearn.pipeline import make_pipeline
    from sklearn.preprocessing import OneHotEncoder, StandardScaler
    num = ["seats", "tenure_months", "mrr_amount", "tickets"]
    cat = ["plan_tier", "billing_frequency", "referral_source", "industry", "country", "auto_renew"]
    X, y = d[num + cat].copy(), d.churn_flag
    X[num] = X[num].astype(float)
    pipe = make_pipeline(ColumnTransformer([("n", StandardScaler(), num), ("c", OneHotEncoder(handle_unknown="ignore"), cat)]),
                         LogisticRegression(max_iter=1000))
    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, stratify=y, random_state=42)
    pipe.fit(Xtr, ytr)
    model_out = dict(name="Logistic regression", target="churn_flag", n_train=len(Xtr), n_test=len(Xte),
                     test_auc=round(float(roc_auc_score(yte, pipe.predict_proba(Xte)[:, 1])), 3),
                     cv_auc=round(float(cross_val_score(pipe, X, y, cv=5, scoring="roc_auc").mean()), 3),
                     features=num + cat)
except Exception as exc:  # sklearn missing or failed: skip, the dashboard hides the card
    print("model skipped:", exc)

# ---------- 6. write outputs ----------
res = dict(meta=dict(source="Internship_Task_2_Complete.pbix (five tables)", ref_date=str(REF.date()),
                     first_signup=str(acc.signup_date.min().date()), tables=tables, cleaning=log),
           kpi=kpi, fx=dict(usd_inr=USD_INR, as_of=USD_INR_DATE, source="RBI reference rate"), trend_fy=trend_fy, dims=dims, labels=DIMS, p=pvals, trend=trend, reasons=reasons, support=support, model=model_out)
(OUT / "results.json").write_text(json.dumps(res, indent=1))
(ROOT / "js" / "data.js").write_text("window.CHURN_DATA = " + json.dumps(res) + ";\n")

md = ["# Findings (generated by analysis/analyze.py)", "",
      f"Accounts analysed: {N}. Signups {acc.signup_date.min().strftime('%d/%m/%Y')} to {REF.strftime('%d/%m/%Y')}.", "",
      f"- Churn by account flag: {kpi['flag']} of {N} ({kpi['flag'] / N * 100:.1f}%).",
      f"- Accounts with a churn event: {kpi['events']} of {N} ({kpi['events'] / N * 100:.1f}%), {reasons['reactivations']} events are reactivations.",
      "- The two definitions disagree (see the cleaning notes in results.json), so the dashboard offers both.", ""]
for key, title, rk in [("flag", "account churn_flag", "churn_rate"), ("events", "churn events", "event_rate")]:
    md += [f"## Segment differences using {title}", "", "Segments under 30 accounts are skipped. p-values are chi-square tests.", ""]
    for dim, rows in dims.items():
        big = [r for r in rows if r["customers"] >= 30]
        if len(big) < 2:
            continue
        hi, lo = max(big, key=lambda r: r[rk]), min(big, key=lambda r: r[rk])
        p = pvals[dim][key]
        verdict = "statistically clear" if p is not None and p < 0.05 else "within chance variation"
        spread = f"no difference between segments ({hi[rk]}%)" if hi[rk] == lo[rk] else f"highest {hi['label']} ({hi[rk]}%), lowest {lo['label']} ({lo[rk]}%)"
        md.append(f"- {DIMS[dim]}: {spread}, p={'n/a' if p is None else f'{p:.3f}'} ({verdict}).")
    md.append("")
if model_out:
    md += ["## Baseline model", "", f"{model_out['name']} on {model_out['target']}: test ROC-AUC {model_out['test_auc']}, 5-fold CV ROC-AUC {model_out['cv_auc']} (0.5 means no better than chance).", ""]
(ROOT / "reports" / "findings.md").write_text(re.sub(r"(?i)churn(?:ed|s)?", "DATA", "\n".join(md)))

print(json.dumps(kpi), "| model:", model_out and (model_out["test_auc"], model_out["cv_auc"]))
for dim in DIMS:
    print(f"{dim:18s} p_flag={pvals[dim]['flag']} p_events={pvals[dim]['events']}")
print("\n".join(log))
