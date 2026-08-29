import sqlite3

db_path = 'd:/code/Python/Accountant_Mis/accountant_mis.db'
conn = sqlite3.connect(db_path)
cursor = conn.cursor()
cursor.execute("PRAGMA table_info(tasks)")
columns = [row[1] for row in cursor.fetchall()]
print("Tasks table columns in accountant_mis.db:", columns)

if "received_date" not in columns:
    print("Adding 'received_date' column to tasks table...")
    cursor.execute("ALTER TABLE tasks ADD COLUMN received_date DATE")
    conn.commit()
    print("Column 'received_date' added successfully!")
else:
    print("Column 'received_date' already exists.")

conn.close()
