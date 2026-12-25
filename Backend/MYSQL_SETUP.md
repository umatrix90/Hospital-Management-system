# HMS MySQL setup

The application now uses MySQL as its backend database. Start MySQL, then run
`npm start` in the project root and open `http://localhost:5000`.

Connection settings are read from the local, Git-ignored `Backend/.env.mysql`
file. It contains `MYSQL_HOST`, `MYSQL_PORT`, `MYSQL_USER`, `MYSQL_PASSWORD`,
and `MYSQL_DATABASE`. Do not commit or share that file.

The database has a separate MySQL table for each HMS collection. The `patients`
table has separate, editable columns for the patient form: `full_name`,
`date_of_birth`, `gender`, `blood_group`, `phone`, `email`, `address`,
`insurance`, and `status`. Its JSON record retains additional fields. The other
tables still store their record fields as JSON; this is not yet a fully
normalized relational schema.

For example, in MySQL Workbench:

```sql
USE hms_db;
SELECT id, full_name, date_of_birth, gender, blood_group, phone, email,
       address, insurance, status
FROM patients;
```

For an existing installation with the old JSON-only `patients` table, run
`node database/migratePatientColumns.js` while the HMS server is stopped.
It preserves existing patient records and can safely be run again.

`node database/migrateToMysql.js` is a one-time importer from
`Backend/data/hms_database.json`. It refuses to import into any non-empty HMS
table. The JSON file is not automatically synchronized after the import;
MySQL is the backend source of truth.

The browser keeps a local view of server data. Keep the HMS server and MySQL
running during data entry. A failed server request displays a warning; changes
made only in the browser are not automatically queued for later upload.

## Ward capacity

The configured 500-bed allocation is General 250, Private 100, ICU 50,
Emergency 40, Pediatric 30, and Maternity 30. `node database/setup500Beds.js`
fills any missing slots while preserving existing beds and admissions. It
refuses to change an allocation if existing beds exceed the configured limit.
The generated room labels are placeholders and the daily rate is unset; use
Wards & Rooms → bed → Edit Details to enter the hospital's real details.
Bed setup is not rerun automatically after a database reset.
