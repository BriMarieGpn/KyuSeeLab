# KyuSeeLab

KyuSeeLab uses Java 21, Maven, Javalin, MySQL, HTML5, Bootstrap 5, CSS, and JavaScript. The Java app serves the UI and API together at [127.0.0.1:7070](http://127.0.0.1:7070).

## 1. Prepare MySQL

Run these scripts in MySQL Workbench as an administrator, in order.

1. `sql/create_database.sql`
2. `sql/schema.sql`
3. `sql/seed_inventory.sql` once on a fresh database if you want the four sample labs and 96 workstations for the hackathon. Use your own inventory if you have it.

Create a local application user in MySQL using a unique password and grant it access to the KyuSeeLab database.

```sql
CREATE USER 'kyuseelab_app'@'localhost' IDENTIFIED BY '<your unique password>';
GRANT SELECT, INSERT, UPDATE, DELETE ON KyuSeeLab.* TO 'kyuseelab_app'@'localhost';
```

## 2. Set connection variables

Open PowerShell in the extracted project folder containing `pom.xml`. Set the URL and username, then enter your database password at the masked prompt.

```powershell
$env:DB_URL = 'jdbc:mysql://127.0.0.1:3306/KyuSeeLab'
$env:DB_USER = 'kyuseelab_app'
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'MySQL application password' -AsSecureString)).Password
```

Use your own MySQL port or application username if they differ. Set these variables in the environment where you launch Java. For NetBeans, start the IDE with these variables or set them in its launch configuration.

## 3. Create a lab personnel account

From an interactive PowerShell window with the variables set, run these commands and enter the new staff password at the masked prompt. Choose your own staff ID and display name.

```powershell
mvn compile org.apache.maven.plugins:maven-dependency-plugin:3.7.0:build-classpath "-Dmdep.outputFile=target/classpath.txt"
$dependencies = (Get-Content target/classpath.txt -Raw).Trim()
java -cp "target/classes;$dependencies" com.kyuseelab.WorkspaceApi lab-admin "Lab administrator"
```

Keep this password separate from your MySQL password. Student accounts register on the sign-in screen. Student sign-up validates the ID format and prevents duplicates. Campus identity verification would require an enrollment roster or campus sign-in.

## 4. Run the project

In the same PowerShell window:

```powershell
mvn compile exec:java
```

On Windows, you can also run `./Start-KyuSeeLab.ps1` from PowerShell. It loads existing Windows user-level database settings before launching Java, which avoids stale settings from an IDE session. If the old process is still running on port 7070, run `./Start-KyuSeeLab.ps1 -Port 7071` and open `http://127.0.0.1:7071`.

Open [KyuSeeLab](http://127.0.0.1:7070) in your browser. To confirm Java can connect to the configured database, open the [health endpoint](http://127.0.0.1:7070/api/health) and look for `"status":"ok"`.

Register a student account, choose a workstation, and submit a report. Sign out, sign in as lab personnel, and update its status. Use the student account again to confirm the status and notes appear on the dashboard. Lab personnel can also create, edit, and remove computer records and manage installed applications.
