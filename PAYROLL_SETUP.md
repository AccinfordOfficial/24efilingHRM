
# Payroll Module Configuration

## Database Setup
To enable the Payment Management / Payroll module, you must execute the database schema script.

1. Open your Supabase Dashboard.
2. Go to the **SQL Editor**.
3. Open or Copy the contents of `e:\advanced-hrm-system\create_payroll_schema.sql`.
4. Run the script.

**Note:** The script has been updated to use valid User Roles ('Admin', 'HR Admin').

## Features
- **Salary Structure**: Auto-fetched from database or initialized with defaults.
- **Attendance Integration**: Auto-fetches attendance stats for the selected month.
- **Payroll Calculation**: Computes Earnings, Deductions (including LOP), and Net Salary.
- **PDF Gen**: Generates professional PDF payslips.
- **History**: View and download past payslips.
- **Employee Portal**: Employees can view their own payslips.
