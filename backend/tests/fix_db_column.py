import sys
sys.path.insert(0, 'backend')
import sqlite3

conn = sqlite3.connect('backend/camis.db')
cursor = conn.cursor()
cursor.execute("PRAGMA table_info(tasks)")
columns = [row[1] for row in cursor.fetchall()]
print("Tasks table columns:", columns)

if "received_date" not in columns:
    print("Column 'received_date' is MISSING in SQLite tasks table! Adding column...")
    cursor.execute("ALTER TABLE tasks ADD COLUMN received_date DATE")
    conn.commit()
    print("Column 'received_date' added successfully!")
else:
    print("Column 'received_date' is already present.")

conn.close()
