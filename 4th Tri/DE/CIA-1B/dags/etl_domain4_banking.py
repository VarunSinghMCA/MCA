"""
ETL Pipeline - Domain 4: Banking Transactions
Course: Data Engineering | MCA506-4
Roll Number ends with: 4
Tags: ['banking', 'etl', 'roll_4']

Schedule  : '0 4 * * *'  (4 AM daily)
Retries   : 2 x 5 min
"""

from datetime import timedelta
import logging

import pandas as pd
from sqlalchemy import create_engine

from airflow import DAG
from airflow.operators.python import PythonOperator, BranchPythonOperator
from datetime import datetime

default_args = {
    "owner": "student_roll4",
    "retries": 2,
    "retry_delay": timedelta(minutes=5),
    "email_on_failure": False,
    "on_failure_callback": lambda ctx: logging.error(
        f"Task {ctx['task_instance'].task_id} FAILED on {ctx['execution_date']}"
    ),
}

DB_URL = "mysql+mysqlconnector://airflow:airflow@mysql:3306/"
CSV_PATH = "/opt/airflow/data/domain_4_banking.csv"


def get_engine(schema):
    return create_engine(DB_URL + schema)


def extract_raw(**kwargs):
    """
    doc_md: Reads banking transactions CSV into raw.banking_txns.
    Pushes raw_row_count XCom.
    """
    df = pd.read_csv(CSV_PATH)
    logging.info(f"[EXTRACT_RAW] Rows: {len(df)}")
    df.to_sql("banking_txns", con=get_engine("raw"), if_exists="replace", index=False)
    kwargs["ti"].xcom_push(key="raw_row_count", value=len(df))


def extract_validate(**kwargs):
    """
    doc_md: Validates banking data:
      - txn_id and account_id must be non-null
      - Remove duplicate (txn_id, account_id) pairs keeping first
      - status in [Success, Failed, Pending]
    """
    df = pd.read_sql("SELECT * FROM banking_txns", con=get_engine("raw"))
    df = df[df["txn_id"].notna() & df["account_id"].notna()]
    df = df.drop_duplicates(subset=["txn_id", "account_id"], keep="first")
    df = df[df["status"].isin(["Success", "Failed", "Pending"])]
    logging.info(f"[VALIDATE] Valid rows: {len(df)}")
    kwargs["ti"].xcom_push(key="valid_row_count", value=len(df))


def branch_on_volume(**kwargs):
    """doc_md: Branch to transform if valid rows > 0, else notify_empty."""
    count = kwargs["ti"].xcom_pull(task_ids="extract_validate", key="valid_row_count")
    return "transform" if (count or 0) > 0 else "notify_empty"


def transform(**kwargs):
    """
    doc_md: Business rules for Banking Transactions:
      1. Fill missing customer_name with 'Anonymous'
      2. Compute abs_amount = abs(amount)
      3. Flag large_transaction: abs_amount > 100000 (threshold: domain 4)
      4. Flag suspicious: txn_type == TF AND amount < 0 AND status == Failed
      5. Classify txn_category: DR=Debit, CR=Credit, TF=Transfer
      6. Compute txn_hour from txn_date for time-of-day analysis
    """
    df = pd.read_sql("SELECT * FROM banking_txns", con=get_engine("raw"))
    df = df.drop_duplicates(subset=["txn_id", "account_id"], keep="first")
    df["customer_name"] = df["customer_name"].fillna("Anonymous")
    df["abs_amount"] = df["amount"].abs()
    df["large_transaction"] = df["abs_amount"] > 100000
    df["suspicious"] = (
        (df["txn_type"] == "TF") & (df["amount"] < 0) & (df["status"] == "Failed")
    )
    txn_map = {"DR": "Debit", "CR": "Credit", "TF": "Transfer"}
    df["txn_category"] = df["txn_type"].map(txn_map).fillna("Other")
    df["txn_date"] = pd.to_datetime(df["txn_date"], errors="coerce")
    df["txn_hour"] = df["txn_date"].dt.hour
    logging.info(f"[TRANSFORM] Rows transformed: {len(df)}")
    df.to_sql("banking_clean", con=get_engine("staging"), if_exists="replace", index=False)
    kwargs["ti"].xcom_push(key="transformed_count", value=len(df))


def load_reporting(**kwargs):
    """
    doc_md: Reporting tables:
      1. reporting.banking_kpi_by_branch   - total txns, success rate, total volume per branch
      2. reporting.banking_txn_type_summary - debit vs credit vs transfer counts and amounts
      3. reporting.banking_large_txn_flag  - flagged large and suspicious transactions
    """
    df = pd.read_sql("SELECT * FROM banking_clean", con=get_engine("staging"))
    engine_rep = get_engine("reporting")

    branch_kpi = (
        df.groupby(["branch_id", "branch_name", "city"])
        .agg(
            total_txns=("txn_id", "count"),
            success_txns=("status", lambda x: (x == "Success").sum()),
            total_volume=("abs_amount", "sum"),
            large_txn_count=("large_transaction", "sum"),
        )
        .reset_index()
    )
    branch_kpi["success_rate"] = (branch_kpi["success_txns"] / branch_kpi["total_txns"] * 100).round(2)
    branch_kpi.to_sql("banking_kpi_by_branch", con=engine_rep, if_exists="replace", index=False)

    type_summary = (
        df.groupby("txn_category")
        .agg(count=("txn_id", "count"), total_amount=("abs_amount", "sum"))
        .reset_index()
    )
    type_summary.to_sql("banking_txn_type_summary", con=engine_rep, if_exists="replace", index=False)

    flag_df = df[df["large_transaction"] | df["suspicious"]][
        ["txn_id", "account_id", "customer_name", "abs_amount", "large_transaction", "suspicious", "city"]
    ]
    flag_df.to_sql("banking_large_txn_flag", con=engine_rep, if_exists="replace", index=False)

    logging.info("[LOAD] Banking reporting tables written.")
    kwargs["ti"].xcom_push(key="reporting_rows", value=len(branch_kpi))


def notify_success(**kwargs):
    """doc_md: Logs final pipeline metrics pulled from XCom."""
    ti = kwargs["ti"]
    logging.info("=" * 60)
    logging.info("PIPELINE COMPLETE - Banking Transactions ETL (Domain 4)")
    logging.info(f"  Raw        : {ti.xcom_pull(task_ids='extract_raw', key='raw_row_count')}")
    logging.info(f"  Valid      : {ti.xcom_pull(task_ids='extract_validate', key='valid_row_count')}")
    logging.info(f"  Transformed: {ti.xcom_pull(task_ids='transform', key='transformed_count')}")
    logging.info(f"  Reporting  : {ti.xcom_pull(task_ids='load_reporting', key='reporting_rows')}")
    logging.info("=" * 60)


def notify_empty(**kwargs):
    """doc_md: Warns when no valid transactions are found."""
    logging.warning("[NOTIFY] No valid banking transactions. Skipping load.")


with DAG(
    dag_id="etl_domain4_banking_2547254",
    default_args=default_args,
    description="ETL pipeline for Banking Transactions - Domain 4",
    schedule="0 4 * * *",
    start_date=datetime(2025, 1, 1),
    catchup=False,
    tags=["banking", "etl", "roll_4", "MCA506-4", "2547254"],
) as dag:

    t1 = PythonOperator(task_id="extract_raw", python_callable=extract_raw,
                        doc_md="Ingest CSV into raw.banking_txns.")
    t2 = PythonOperator(task_id="extract_validate", python_callable=extract_validate,
                        doc_md="Validate: nulls, dedup, status filter.")
    t3 = BranchPythonOperator(task_id="branch_on_volume", python_callable=branch_on_volume,
                               doc_md="Branch on valid row count.")
    t4 = PythonOperator(task_id="transform", python_callable=transform,
                        doc_md="Enrich: abs amount, large txn flag, suspicious flag, txn category.")
    t5 = PythonOperator(task_id="load_reporting", python_callable=load_reporting,
                        doc_md="Write branch KPI, type summary, flagged txns to reporting.")
    t6 = PythonOperator(task_id="notify_success", python_callable=notify_success,
                        doc_md="Log pipeline completion summary.")
    t7 = PythonOperator(task_id="notify_empty", python_callable=notify_empty,
                        doc_md="Warn on empty data.")

    t1 >> t2 >> t3
    t3 >> t4 >> t5 >> t6
    t3 >> t7
