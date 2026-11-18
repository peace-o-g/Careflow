"""
Train and evaluate the experimental patient-risk classifier.

    python -m ai.train                     # synthetic development dataset
    python -m ai.train --csv my_data.csv   # your own (properly governed) dataset

Leakage controls
----------------
* The hold-out test set is split off FIRST (stratified), before any fitting.
* Imputation and scaling live inside the sklearn Pipeline, so they are fitted
  on training folds only — never on test rows and never on the full table.
* Cross-validation (model selection sanity check) uses the training split only.
* Features contain age + vitals only; labels/priority/status are not inputs.

Every number written to metrics.json is computed by this run. Nothing is
hard-coded or estimated.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import sys
from pathlib import Path

import joblib
import numpy as np
import sklearn
from sklearn.ensemble import RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    accuracy_score,
    balanced_accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
)
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from ai.dataset import (
    CLASSES,
    DATASET_DESCRIPTION_SYNTHETIC,
    FEATURES,
    TARGET,
    generate_synthetic_dataset,
    load_external_csv,
)
from ai.paths import artifact_dir

LIMITATIONS = [
    "Experimental. Not clinically validated and not a medical device.",
    "Default training data is SYNTHETIC; labels come from an invented scoring rule, so metrics measure reproduction of that rule, not clinical accuracy.",
    "Uses age and the latest vital signs only; ignores history, medications, diagnoses and context a clinician would weigh.",
    "Missing vitals are median-imputed, which makes predictions less reliable when few vitals are charted.",
    "Must never be the sole basis for any clinical or emergency decision; it never creates or resolves alerts.",
]


def build_pipeline(random_state: int = 42) -> Pipeline:
    return Pipeline(
        steps=[
            ("impute", SimpleImputer(strategy="median")),
            ("scale", StandardScaler()),
            (
                "clf",
                RandomForestClassifier(
                    n_estimators=200,
                    min_samples_leaf=3,
                    class_weight="balanced",
                    random_state=random_state,
                    n_jobs=1,
                ),
            ),
        ]
    )


def split_data(df, test_size: float = 0.2, random_state: int = 42):
    """Stratified hold-out split. Done before any fitting."""
    return train_test_split(
        df[FEATURES],
        df[TARGET],
        test_size=test_size,
        stratify=df[TARGET],
        random_state=random_state,
    )


def train_and_evaluate(df, random_state: int = 42, data_description: str = ""):
    X_train, X_test, y_train, y_test = split_data(df, random_state=random_state)

    pipeline = build_pipeline(random_state)

    # CV on the TRAINING split only (pipeline refits impute/scale per fold).
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=random_state)
    cv_scores = cross_val_score(pipeline, X_train, y_train, cv=cv, scoring="f1_macro")

    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_test)

    labels = [c for c in CLASSES if c in set(y_train)]
    report = classification_report(
        y_test, y_pred, labels=labels, output_dict=True, zero_division=0
    )
    metrics = {
        "trained_at_utc": dt.datetime.now(dt.timezone.utc).isoformat(),
        "model_version": f"rf-{dt.datetime.now(dt.timezone.utc):%Y%m%d%H%M%S}",
        "data_description": data_description,
        "n_rows": int(len(df)),
        "n_train": int(len(X_train)),
        "n_test": int(len(X_test)),
        "class_counts_total": {k: int(v) for k, v in df[TARGET].value_counts().items()},
        "features": FEATURES,
        "classes": labels,
        "cv_f1_macro_train_only": {
            "mean": float(np.mean(cv_scores)),
            "std": float(np.std(cv_scores)),
            "folds": [float(s) for s in cv_scores],
        },
        "test": {
            "accuracy": float(accuracy_score(y_test, y_pred)),
            "balanced_accuracy": float(balanced_accuracy_score(y_test, y_pred)),
            "f1_macro": float(f1_score(y_test, y_pred, average="macro", labels=labels)),
            "per_class": {
                lbl: {
                    "precision": float(report[lbl]["precision"]),
                    "recall": float(report[lbl]["recall"]),
                    "f1": float(report[lbl]["f1-score"]),
                    "support": int(report[lbl]["support"]),
                }
                for lbl in labels
            },
            "confusion_matrix": {
                "labels": labels,
                "matrix": confusion_matrix(y_test, y_pred, labels=labels).tolist(),
            },
        },
        "sklearn_version": sklearn.__version__,
        "limitations": LIMITATIONS,
        "experimental": True,
    }
    return pipeline, metrics


def save_artifacts(pipeline, metrics, out_dir: Path | None = None) -> Path:
    out = Path(out_dir) if out_dir else artifact_dir()
    out.mkdir(parents=True, exist_ok=True)
    joblib.dump(pipeline, out / "risk_model.joblib")
    (out / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")
    return out


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Train the experimental risk model.")
    parser.add_argument("--csv", help="Path to a real dataset CSV (see ai/dataset.py for columns).")
    parser.add_argument("--rows", type=int, default=6000, help="Synthetic rows to generate.")
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out-dir", help="Where to write the model + metrics (default: ai/artifacts).")
    args = parser.parse_args(argv)

    if args.csv:
        df = load_external_csv(args.csv)
        description = f"User-supplied CSV: {args.csv}. Provenance, consent and de-identification are the user's responsibility."
    else:
        df = generate_synthetic_dataset(n_rows=args.rows, seed=args.seed)
        description = DATASET_DESCRIPTION_SYNTHETIC

    df = df.dropna(subset=[TARGET])
    pipeline, metrics = train_and_evaluate(df, random_state=args.seed, data_description=description)
    out = save_artifacts(pipeline, metrics, args.out_dir)

    t = metrics["test"]
    print(f"Saved model + metrics to: {out}")
    print(f"Data: {metrics['data_description']}")
    print(
        f"Hold-out test ({metrics['n_test']} rows): accuracy={t['accuracy']:.3f} "
        f"balanced_acc={t['balanced_accuracy']:.3f} macro_f1={t['f1_macro']:.3f}"
    )
    print("REMINDER: experimental; synthetic data unless you supplied --csv; not clinically validated.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
