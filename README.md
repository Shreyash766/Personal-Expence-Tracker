# Personal-Expence-Tracker
Personal Expence Tracker Web Application

A full-stack upgrade of the original command-line Personal Expense Tracker. It uses Flask, SQLite, HTML/CSS, and Chart.js.

## Features
- User registration and login (passwords are hashed).
- Dashboard with monthly income, expenses, net balance, and transaction count.
- Add, view, edit, and delete income/expense transactions.
- Category-wise doughnut chart and monthly income-vs-expense chart.
- Monthly budget setting and progress tracking.
- Export transaction history to CSV.
- Input validation and per-user data separation.
- Optional one-time import of the original `expenses.csv` file into a private `legacy_import` account.

## Requirements
- Python 3.9 or newer
- Internet connection for Google Fonts and Chart.js CDN when viewing the website (the app itself runs locally).

## Run on Windows
1. Extract the ZIP file.
2. Open Command Prompt in the extracted `smartspend_project` folder.
3. Create a virtual environment (recommended):
   ```bat
   py -m venv .venv
   .venv\Scripts\activate
   ```
4. Install dependencies:
   ```bat
   pip install -r requirements.txt
   ```
5. Start the website:
   ```bat
   py app.py
   ```
6. Open this address in Chrome:
   `http://127.0.0.1:5000`
7. Select **Create an account** and register.

## Importing your old project data
If you have an `expenses.csv` created by the original command-line program, copy it into the same folder as `app.py` before the first run. On database initialization, the app imports valid rows into an isolated `legacy_import` account. It does not merge those records into your new user account. You can also manually re-enter data using the website.

## Database
SQLite creates `smartspend.db` automatically in the project folder. Back up this file to preserve your users, transactions, and budgets.

## Important before deployment
This is a learning/college project, not a production financial service. Before public deployment:
- Set a long random `SECRET_KEY` environment variable.
- Turn off Flask debug mode.
- Use HTTPS and add CSRF protection, rate limiting, and stronger account recovery controls.
- Back up the database and test authorization/security carefully.

## Project structure
```text
smartspend_project/
├── app.py
├── requirements.txt
├── README.md
├── templates/
│   ├── base.html
│   ├── auth.html
│   ├── dashboard.html
│   ├── transactions.html
│   ├── transaction_form.html
│   └── budget.html
└── static/
    └── style.css
```
