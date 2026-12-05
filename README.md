# KyuSeeLab | Judge setup guide

KyuSeeLab is a local web application for checking campus computer availability, viewing installed software, and reporting workstation issues. This repository contains the frontend, Java backend, database scripts, and sample inventory.

## 1. Before you begin

- On GitHub, select **Code**, copy the HTTPS URL, and run `git clone <repository-url>` with the copied URL. Open the cloned folder containing `pom.xml` and the `sql` directory. If you already cloned the repository, open that folder.
- Install a **Java 21 JDK**, **Apache Maven 3**, and **MySQL Server 8.0**. MySQL Workbench is optional and can be used to run the SQL scripts.
- Start MySQL Server using your system's service manager. This guide assumes MySQL listens on port **3306** and you have a local MySQL administrator account for setup.
- Have internet access on the first Maven run so it can download the Java dependencies. Bootstrap is included in the project.

Open a terminal in the extracted project folder and check that both `java -version` and `mvn -version` report Java 21. If Maven reports a different Java version, set `JAVA_HOME` to your Java 21 JDK and reopen the terminal.

## 2. Set up the database once

Connect to your local MySQL instance as an administrator, either through MySQL Workbench or by running `mysql -u root -p` from the project folder. Use your own administrator username if it differs.

In Workbench, open and execute each SQL file in this order. In the MySQL command-line client, use these commands from its `mysql>` prompt:

```sql
SOURCE sql/create_database.sql;
SOURCE sql/schema.sql;
SOURCE sql/seed_inventory.sql;
```

Run the seed script once on a fresh KyuSeeLab database. It loads four sample labs and 96 sample workstations so the demo has data to explore. Skip that script if your database already has an inventory.

For a database created with an earlier KyuSeeLab version, back it up and run `sql/migrate_campuses.sql` once. Do not rerun `schema.sql` or the seed script for this upgrade. The migration places existing laboratories in **Main Campus** and keeps existing issue reports.

For an existing database, run `sql/migrate_maintenance_contacts.sql` once if you have not created the directory yet. If you already ran its earlier version with a single `social_info` field, run `sql/migrate_maintenance_social_links.sql` once to split it into Facebook, Instagram, and other social links. Fresh databases receive the updated table from `sql/schema.sql`.

Then run the SQL below in the same administrator connection. Replace `<choose-a-unique-password>` with your own database application password. You will enter this password again in step 3.

```sql
CREATE USER 'kyuseelab_app'@'localhost' IDENTIFIED BY '<choose-a-unique-password>';
GRANT SELECT, INSERT, UPDATE, DELETE ON KyuSeeLab.* TO 'kyuseelab_app'@'localhost';
```

If that MySQL account already exists, use its existing password and check that it has the four permissions above. Exit the MySQL command-line client with `exit` before continuing.

## 3. Configure the app connection

Run the commands for your operating system in the **project terminal**. Keep that terminal open for the remaining steps. Replace `3306` in the URL if your MySQL server uses a different port.

**Windows PowerShell**

```powershell
$env:DB_URL = 'jdbc:mysql://127.0.0.1:3306/KyuSeeLab'
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'MySQL application password' -AsSecureString)).Password
```

**macOS or Linux using Bash**

```bash
export DB_URL='jdbc:mysql://127.0.0.1:3306/KyuSeeLab'
read -r -s -p 'MySQL application password: ' DB_PASSWORD
printf '\n'
export DB_PASSWORD
```

## 4. Create a lab personnel account

This one-time step lets you test the personnel side. Run the following Maven command on any platform to compile the code and generate its classpath.

```text
mvn compile org.apache.maven.plugins:maven-dependency-plugin:3.7.0:build-classpath "-Dmdep.outputFile=target/classpath.txt"
```

In the same interactive terminal, choose the command for your operating system. When prompted, choose an application password of at least 8 characters. This is the password you will use on the website under **Lab personnel** with ID `lab-admin`.

**Windows PowerShell**

```powershell
$dependencies = (Get-Content target/classpath.txt -Raw).Trim()
java -cp "target/classes;$dependencies" com.kyuseelab.WorkspaceApi lab-admin "Lab administrator"
```

**macOS or Linux using Bash**

```bash
java -cp "target/classes:$(cat target/classpath.txt)" com.kyuseelab.WorkspaceApi lab-admin "Lab administrator"
```

If you already created that account, reuse its credentials or choose a different staff ID in the command.

## 5. Run and try the system

1. In the same project terminal, run `mvn compile exec:java` and leave the terminal open. Wait for Javalin to print the localhost address.
2. Open [KyuSeeLab](http://127.0.0.1:7070) in a browser. Check [API health](http://127.0.0.1:7070/api/health) for `"status":"ok"` to verify the database connection.
3. Select **Student** and click **Create a student account**. Use an unused sample ID in the format `25-0579`, a name, a program, and a password of at least 8 characters. Sign in with the ID and password you chose.
4. Choose a campus from **Check campus**, then open **Laboratory map**, select a workstation, open **View PC details**, and choose **Report an issue**. Submit a sample description.
5. Sign out, select **Lab personnel**, and sign in with the staff account you created. Open **Issue reports**, select the report, mark it **Resolved**, and save an update. **Campus & labs** lets staff add/edit/delete campuses and add/delete laboratories; deleting a laboratory removes its computers but keeps issue history. **Maintenance contacts** lets staff add, edit, remove, and mark maintenance personnel available or unavailable.
6. Sign back in as the student to see the report status and remarks on the dashboard, and use **Maintenance contacts** to call or open Facebook, Instagram, and other social links for available personnel.

## 6. Close and restart the system

Sign out in the browser. In the terminal running Maven, press **Ctrl+C**. On Windows, confirm with **Y** if asked to terminate the batch job. Close the browser tab and terminal. Accounts, inventory changes, and reports remain in MySQL.

To run the app again, make sure MySQL is running, repeat step 3 in a fresh terminal, and start the app using step 5. The SQL setup and account creation are one-time steps.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Website does not open | Keep the Maven terminal open and use the localhost URL it prints. The app must be served by Java. |
| Health endpoint returns `503` | Check that MySQL is running, then verify the database name, port, application username and password, and the user’s permissions. Repeat step 3 and restart Java. |
| Health is OK, but the workspace fails to load | Confirm that `sql/schema.sql` was executed against the same database configured in `DB_URL`. If the lab map is empty on a fresh setup, run the optional inventory seed script. |
| Sign-in says “Check your ID and password” | Select the correct role and use the password you set for that website account. The MySQL password is only for the database connection. |
| Port 7070 is already in use | Stop your previous KyuSeeLab session, or set `$env:KYUSEELAB_PORT = '7071'` in PowerShell or `export KYUSEELAB_PORT=7071` in Bash before starting Maven. Then open [port 7071](http://127.0.0.1:7071). |
