import sqlite3

db_path = 'accountant_mis.db'
conn = sqlite3.connect(db_path)
cursor = conn.cursor()

# 1. Create firms table if not exists
cursor.execute("""
CREATE TABLE IF NOT EXISTS firms (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    city VARCHAR(100),
    phone VARCHAR(50),
    created_at DATETIME NOT NULL
)
""")
print("Created/verified 'firms' table.")

# 2. Check if default firm exists, if not create 'Apex Accounting & Tax Advisory'
cursor.execute("SELECT id FROM firms WHERE name = 'Apex Accounting & Tax Advisory'")
row = cursor.fetchone()
if not row:
    default_firm_id = "f1000000-0000-0000-0000-000000000001"
    cursor.execute(
        "INSERT INTO firms (id, name, city, phone, created_at) VALUES (?, ?, ?, ?, datetime('now'))",
        (default_firm_id, "Apex Accounting & Tax Advisory", "Mumbai", "+91 98200 12345")
    )
    print(f"Created default firm with ID: {default_firm_id}")
else:
    default_firm_id = row[0]

# 3. Add firm_id column to users if not present
cursor.execute("PRAGMA table_info(users)")
user_cols = [r[1] for r in cursor.fetchall()]
if "firm_id" not in user_cols:
    cursor.execute("ALTER TABLE users ADD COLUMN firm_id VARCHAR(36)")
    cursor.execute("UPDATE users SET firm_id = ? WHERE firm_id IS NULL", (default_firm_id,))
    print("Added firm_id to users and assigned default firm.")
else:
    cursor.execute("UPDATE users SET firm_id = ? WHERE firm_id IS NULL", (default_firm_id,))

# 4. Add firm_id column to clients if not present
cursor.execute("PRAGMA table_info(clients)")
client_cols = [r[1] for r in cursor.fetchall()]
if "firm_id" not in client_cols:
    cursor.execute("ALTER TABLE clients ADD COLUMN firm_id VARCHAR(36)")
    cursor.execute("UPDATE clients SET firm_id = ? WHERE firm_id IS NULL", (default_firm_id,))
    print("Added firm_id to clients and assigned default firm.")
else:
    cursor.execute("UPDATE clients SET firm_id = ? WHERE firm_id IS NULL", (default_firm_id,))

# 5. Add firm_id column to tasks if not present
cursor.execute("PRAGMA table_info(tasks)")
task_cols = [r[1] for r in cursor.fetchall()]
if "firm_id" not in task_cols:
    cursor.execute("ALTER TABLE tasks ADD COLUMN firm_id VARCHAR(36)")
    cursor.execute("UPDATE tasks SET firm_id = ? WHERE firm_id IS NULL", (default_firm_id,))
    print("Added firm_id to tasks and assigned default firm.")
else:
    cursor.execute("UPDATE tasks SET firm_id = ? WHERE firm_id IS NULL", (default_firm_id,))

conn.commit()
conn.close()
print("Multi-tenancy database migration completed successfully!")
