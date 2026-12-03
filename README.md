# KyuSeeLab

KyuSeeLab is a local laboratory inventory and issue-reporting application for students and laboratory personnel.

The Java server serves both the web interface and API at `http://127.0.0.1:7070`.

## Demo requirements

Install or start:

- **Java 21 JDK**
- **Apache Maven**
- **MySQL Server 8 or newer**
- **MySQL Workbench** (optional, but recommended for setup)

Confirm the tools are available in PowerShell:

```powershell
java -version
mvn -version
```

Both commands should report Java 21 and Maven successfully.

## 1. Prepare the database

Open MySQL Workbench and connect as an administrator.

Open the project folder in PowerShell:

```powershell
cd "C:\path\to\KyuSeeLab"
```

In MySQL Workbench, run these files in order:

1. `sql/create_database.sql`
2. `sql/schema.sql`
3. `sql/seed_inventory.sql` (demo data: 4 laboratories and 96 workstations)

Run `seed_inventory.sql` only once. It is intended for a fresh database.

Create a dedicated MySQL application account:

```sql
CREATE USER IF NOT EXISTS 'kyuseelab_app'@'localhost'
IDENTIFIED BY 'Choose-A-Strong-Password';

GRANT SELECT, INSERT, UPDATE, DELETE ON KyuSeeLab.*
TO 'kyuseelab_app'@'localhost';
```

Replace `Choose-A-Strong-Password` with a password known to the judge or demo operator.

## 2. Configure the database connection

Open PowerShell in the project folder containing `pom.xml`, then run:

```powershell
$env:DB_URL = 'jdbc:mysql://127.0.0.1:3306/KyuSeeLab'
$env:DB_USER = 'kyuseelab_app'
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'MySQL application password' -AsSecureString)).Password
```

Change `DB_URL` if MySQL uses a different host or port.

These environment variables apply only to the current PowerShell session. Keep that window open while running the app.

## 3. Create the demonstration personnel account

In the same PowerShell session, run:

```powershell
mvn compile org.apache.maven.plugins:maven-dependency-plugin:3.7.0:build-classpath "-Dmdep.outputFile=target/classpath.txt"
$dependencies = (Get-Content target/classpath.txt -Raw).Trim()
java -cp "target/classes;$dependencies" com.kyuseelab.WorkspaceApi lab-admin "Lab administrator"
```

Enter a strong personnel password at the masked prompt. Use the same account for all judge demonstrations:

- Personnel ID: `lab-admin`
- Personnel name: `Lab administrator`
- Password: the password entered during account creation

The staff password is separate from the MySQL application password.

## 4. Start KyuSeeLab

### Recommended method

In the PowerShell session where the database variables are set:

```powershell
.\Start-KyuSeeLab.ps1
```

If PowerShell blocks local scripts, allow this specific script for the session:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\Start-KyuSeeLab.ps1
```

Wait until Maven/Java prints that the server started.

### Alternative method

```powershell
mvn compile exec:java
```

## 5. Open and verify the application

Open:

- [KyuSeeLab web app](http://127.0.0.1:7070)
- [Database health check](http://127.0.0.1:7070/api/health)

The health check should return `"status":"ok"`.

The browser can be left open while the PowerShell server window remains running.

## Demonstration flow

1. On the sign-in page, select **Create a student account**.
2. Register with:
   - Student ID in `24-01234` format
   - Full name
   - Program
   - Password of at least 8 characters
3. Sign in with the student account.
4. Open a laboratory, choose a workstation, and submit an issue report.
5. Sign out and sign in as:
   - Account type: **Lab personnel**
   - Personnel ID: `lab-admin`
   - Personnel password: the password created earlier
6. Open **Issue reports**, select the report, and change its status or remarks.
7. Laboratory personnel can also add, edit, or remove workstation records and manage installed applications.
8. Sign out, sign back in as the student, and confirm the updated report appears on the dashboard.

## Using a different port

If port 7070 is already occupied:

```powershell
.\Start-KyuSeeLab.ps1 -Port 7071
```

Then open `http://127.0.0.1:7071`.

## Stop the application

In the PowerShell server window, press `Ctrl+C`.

## Troubleshooting

### `DB_URL`, `DB_USER`, or `DB_PASSWORD` is missing

Run the connection-variable commands in section 2, then restart the server.

### Health check returns database connection failed

- Confirm MySQL Server is running.
- Confirm `KyuSeeLab` exists.
- Confirm the application MySQL account and password are correct.
- Confirm `sql/create_database.sql` and `sql/schema.sql` were executed.

### Port 7070 is already in use

Stop the existing KyuSeeLab process or start the app on another port using `-Port 7071`.

### The personnel account already exists

The example account is intentionally created once. Re-run the account command only if it should be replaced or the database was reset.

### Student ID is rejected

Student IDs must match the format `24-01234`:

- exactly two digits
- a hyphen
- exactly five digits
