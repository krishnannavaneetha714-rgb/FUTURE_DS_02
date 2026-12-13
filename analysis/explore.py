"""Exploratory charts (Matplotlib and Seaborn) from the cleaned account table. Run after analyze.py."""
import pathlib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns

ROOT = pathlib.Path(__file__).resolve().parents[1]
out = ROOT / "reports" / "figures"; out.mkdir(parents=True, exist_ok=True)
d = pd.read_csv(ROOT / "data" / "processed" / "accounts_clean.csv")
sns.set_theme(style="whitegrid", palette=["#0b7f7b", "#7b1e3b"])

fig, ax = plt.subplots(1, 2, figsize=(11, 4))
sns.histplot(data=d, x="tenure_months", hue="churn_flag", multiple="stack", bins=12, ax=ax[0]); ax[0].set(title="Account age at 31/12/2024 (months)", xlabel="Months since signup")
sns.barplot(data=d, x="plan_tier", y="churn_flag", errorbar=("ci", 95), ax=ax[1]); ax[1].set(title="Churn-flag rate by plan tier (95% interval)", ylabel="Share churned", xlabel="")
fig.tight_layout(); fig.savefig(out / "tenure_and_plan.png", dpi=130)

fig, ax = plt.subplots(figsize=(7, 4))
sns.barplot(data=d, x="industry", y="churn_flag", errorbar=("ci", 95), ax=ax); ax.set(title="Churn-flag rate by industry (95% interval)", ylabel="Share churned", xlabel="")
plt.setp(ax.get_xticklabels(), rotation=20); fig.tight_layout(); fig.savefig(out / "industry.png", dpi=130)
print("saved", [p.name for p in out.glob("*.png")])
