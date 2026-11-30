import csv
import io
import os
import sqlite3
from datetime import date, datetime
from functools import wraps

from flask import Flask, Response, flash, redirect, render_template, request, session, url_for
from werkzeug.security import check_password_hash, generate_password_hash

APP_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(APP_DIR, "smartspend.db")
LEGACY_CSV = os.path.join(APP_DIR, "expenses.csv")
CATEGORIES = ["Food", "Transport", "Entertainment", "Bills", "Shopping", "Health", "Education", "Other"]

app = Flask(__name__)
app.secret_key = os.environ.get("SECRET_KEY", "change-this-development-secret-key")


def connect_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    with connect_db() as db:
        db.executescript("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS transactions (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                kind TEXT NOT NULL CHECK(kind IN ('income', 'expense')),
                amount REAL NOT NULL CHECK(amount > 0),
                category TEXT NOT NULL,
                note TEXT DEFAULT '',
                txn_date TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS budgets (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                month TEXT NOT NULL,
                amount REAL NOT NULL CHECK(amount > 0),
                UNIQUE(user_id, month)
            );
        """)
        # Import the original command-line project's CSV once, into a demo account.
        # The original file contains expense-only rows (amount, category, date).
        if os.path.exists(LEGACY_CSV):
            exists = db.execute("SELECT id FROM users WHERE username = ?", ("legacy_import",)).fetchone()
            if not exists:
                cur = db.execute(
                    "INSERT INTO users(username, password_hash, created_at) VALUES (?, ?, ?)",
                    ("legacy_import", generate_password_hash(os.urandom(16).hex()), datetime.now().isoformat())
                )
                user_id = cur.lastrowid
                try:
                    with open(LEGACY_CSV, newline="", encoding="utf-8") as f:
                        for row in csv.DictReader(f):
                            amount = float(row["amount"])
                            txn_date = datetime.strptime(row["date"], "%Y-%m-%d").date().isoformat()
                            category = (row.get("category") or "Other").strip() or "Other"
                            if amount > 0:
                                db.execute(
                                    "INSERT INTO transactions(user_id, kind, amount, category, note, txn_date) VALUES (?, 'expense', ?, ?, ?, ?)",
                                    (user_id, amount, category, "Imported from original CSV", txn_date)
                                )
                except (OSError, ValueError, KeyError, TypeError):
                    pass


def login_required(view):
    @wraps(view)
    def wrapped(*args, **kwargs):
        if "user_id" not in session:
            return redirect(url_for("login"))
        return view(*args, **kwargs)
    return wrapped


def current_user_id():
    return session.get("user_id")


@app.template_filter("inr")
def inr(value):
    return "₹{:,.2f}".format(value or 0)


def valid_date(raw):
    try:
        parsed = datetime.strptime(raw, "%Y-%m-%d").date()
        return parsed.isoformat() if parsed <= date.today() else None
    except (ValueError, TypeError):
        return None


@app.route("/")
def index():
    return redirect(url_for("dashboard") if current_user_id() else url_for("login"))


@app.route("/register", methods=["GET", "POST"])
def register():
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        if len(username) < 3 or len(username) > 30:
            flash("Username must contain 3–30 characters.", "error")
        elif len(password) < 8:
            flash("Password must be at least 8 characters.", "error")
        else:
            try:
                with connect_db() as db:
                    cur = db.execute(
                        "INSERT INTO users(username, password_hash, created_at) VALUES (?, ?, ?)",
                        (username, generate_password_hash(password), datetime.now().isoformat())
                    )
                    session["user_id"] = cur.lastrowid
                    session["username"] = username
                flash("Account created. Welcome to SmartSpend!", "success")
                return redirect(url_for("dashboard"))
            except sqlite3.IntegrityError:
                flash("That username is already taken.", "error")
    return render_template("auth.html", mode="register")


@app.route("/login", methods=["GET", "POST"])
def login():
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "")
        with connect_db() as db:
            user = db.execute("SELECT * FROM users WHERE username = ?", (username,)).fetchone()
        if user and check_password_hash(user["password_hash"], password):
            session.clear()
            session["user_id"] = user["id"]
            session["username"] = user["username"]
            return redirect(url_for("dashboard"))
        flash("Invalid username or password.", "error")
    return render_template("auth.html", mode="login")


@app.route("/logout")
def logout():
    session.clear()
    return redirect(url_for("login"))


@app.route("/dashboard")
@login_required
def dashboard():
    month = request.args.get("month", date.today().strftime("%Y-%m"))
    try:
        datetime.strptime(month, "%Y-%m")
    except ValueError:
        month = date.today().strftime("%Y-%m")

    uid = current_user_id()
    with connect_db() as db:
        totals = db.execute("""
            SELECT
              COALESCE(SUM(CASE WHEN kind='income' THEN amount END), 0) AS income,
              COALESCE(SUM(CASE WHEN kind='expense' THEN amount END), 0) AS expense,
              COUNT(*) AS count
            FROM transactions WHERE user_id=? AND substr(txn_date,1,7)=?
        """, (uid, month)).fetchone()
        categories = db.execute("""
            SELECT category, SUM(amount) AS total
            FROM transactions WHERE user_id=? AND kind='expense' AND substr(txn_date,1,7)=?
            GROUP BY category ORDER BY total DESC
        """, (uid, month)).fetchall()
        recent = db.execute("""
            SELECT * FROM transactions WHERE user_id=?
            ORDER BY txn_date DESC, id DESC LIMIT 7
        """, (uid,)).fetchall()
        budget = db.execute("SELECT amount FROM budgets WHERE user_id=? AND month=?", (uid, month)).fetchone()
        monthly = db.execute("""
            SELECT substr(txn_date,1,7) AS month,
              SUM(CASE WHEN kind='income' THEN amount ELSE 0 END) AS income,
              SUM(CASE WHEN kind='expense' THEN amount ELSE 0 END) AS expense
            FROM transactions WHERE user_id=? GROUP BY substr(txn_date,1,7)
            ORDER BY month DESC LIMIT 6
        """, (uid,)).fetchall()
        
        # Convert SQLite Row objects into normal Python dictionaries
        totals = dict(totals)
        categories = [dict(row) for row in categories]
        recent = [dict(row) for row in recent]
        monthly = [dict(row) for row in monthly]
        
        budget = dict(budget) if budget else None

    expense = totals["expense"]
    budget_amount = budget["amount"] if budget else 0
    return render_template(
        "dashboard.html", month=month, totals=totals, balance=totals["income"]-expense,
        categories=categories, recent=recent, budget=budget_amount,
        budget_percent=min((expense / budget_amount * 100), 100) if budget_amount else 0,
        monthly=list(reversed(monthly))
    )


@app.route("/transactions")
@login_required
def transactions():
    kind = request.args.get("kind", "all")
    query = "SELECT * FROM transactions WHERE user_id=?"
    params = [current_user_id()]
    if kind in ("income", "expense"):
        query += " AND kind=?"
        params.append(kind)
    query += " ORDER BY txn_date DESC, id DESC"
    with connect_db() as db:
        rows = db.execute(query, params).fetchall()
    return render_template("transactions.html", transactions=rows, kind=kind)


@app.route("/transactions/add", methods=["GET", "POST"])
@login_required
def add_transaction():
    if request.method == "POST":
        kind = request.form.get("kind")
        category = request.form.get("category", "").strip()
        note = request.form.get("note", "").strip()[:120]
        raw_amount = request.form.get("amount", "")
        txn_date = valid_date(request.form.get("txn_date"))
        try:
            amount = round(float(raw_amount), 2)
        except ValueError:
            amount = 0
        if kind not in ("income", "expense") or not category or amount <= 0 or not txn_date:
            flash("Enter a valid type, category, positive amount and date (not in the future).", "error")
        else:
            with connect_db() as db:
                db.execute("""
                    INSERT INTO transactions(user_id, kind, amount, category, note, txn_date)
                    VALUES (?, ?, ?, ?, ?, ?)
                """, (current_user_id(), kind, amount, category, note, txn_date))
            flash("Transaction added successfully.", "success")
            return redirect(url_for("transactions"))
    return render_template("transaction_form.html", mode="add", item=None, categories=CATEGORIES, today=date.today().isoformat())


@app.route("/transactions/<int:transaction_id>/edit", methods=["GET", "POST"])
@login_required
def edit_transaction(transaction_id):
    with connect_db() as db:
        item = db.execute("SELECT * FROM transactions WHERE id=? AND user_id=?", (transaction_id, current_user_id())).fetchone()
        if not item:
            return "Transaction not found", 404
        if request.method == "POST":
            kind = request.form.get("kind")
            category = request.form.get("category", "").strip()
            note = request.form.get("note", "").strip()[:120]
            try:
                amount = round(float(request.form.get("amount", "")), 2)
            except ValueError:
                amount = 0
            txn_date = valid_date(request.form.get("txn_date"))
            if kind not in ("income", "expense") or not category or amount <= 0 or not txn_date:
                flash("Please correct the transaction details.", "error")
            else:
                db.execute("""
                    UPDATE transactions SET kind=?, amount=?, category=?, note=?, txn_date=?
                    WHERE id=? AND user_id=?
                """, (kind, amount, category, note, txn_date, transaction_id, current_user_id()))
                flash("Transaction updated.", "success")
                return redirect(url_for("transactions"))
    return render_template("transaction_form.html", mode="edit", item=item, categories=CATEGORIES, today=date.today().isoformat())


@app.route("/transactions/<int:transaction_id>/delete", methods=["POST"])
@login_required
def delete_transaction(transaction_id):
    with connect_db() as db:
        db.execute("DELETE FROM transactions WHERE id=? AND user_id=?", (transaction_id, current_user_id()))
    flash("Transaction deleted.", "success")
    return redirect(url_for("transactions"))


@app.route("/budget", methods=["GET", "POST"])
@login_required
def budget():
    month = request.values.get("month", date.today().strftime("%Y-%m"))
    try:
        datetime.strptime(month, "%Y-%m")
    except ValueError:
        month = date.today().strftime("%Y-%m")
    if request.method == "POST":
        try:
            amount = round(float(request.form.get("amount", "")), 2)
        except ValueError:
            amount = 0
        if amount <= 0:
            flash("Budget must be greater than zero.", "error")
        else:
            with connect_db() as db:
                db.execute("""
                    INSERT INTO budgets(user_id, month, amount) VALUES (?, ?, ?)
                    ON CONFLICT(user_id, month) DO UPDATE SET amount=excluded.amount
                """, (current_user_id(), month, amount))
            flash("Monthly budget saved.", "success")
            return redirect(url_for("budget", month=month))
    with connect_db() as db:
        row = db.execute("SELECT amount FROM budgets WHERE user_id=? AND month=?", (current_user_id(), month)).fetchone()
        spent = db.execute("""
            SELECT COALESCE(SUM(amount),0) AS total FROM transactions
            WHERE user_id=? AND kind='expense' AND substr(txn_date,1,7)=?
        """, (current_user_id(), month)).fetchone()["total"]
    return render_template("budget.html", month=month, amount=row["amount"] if row else 0, spent=spent)


@app.route("/export")
@login_required
def export_csv():
    with connect_db() as db:
        rows = db.execute("""
            SELECT txn_date, kind, category, note, amount FROM transactions
            WHERE user_id=? ORDER BY txn_date DESC, id DESC
        """, (current_user_id(),)).fetchall()
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Type", "Category", "Note", "Amount_INR"])
    for row in rows:
        writer.writerow([row["txn_date"], row["kind"], row["category"], row["note"], row["amount"]])
    return Response(
        output.getvalue(), mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=smartspend_transactions.csv"}
    )


if __name__ == "__main__":
    init_db()
    app.run(debug=True)
