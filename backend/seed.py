import uuid
from datetime import date, timedelta
from app.core.database import SessionLocal, Base, engine
from app.core.security import get_password_hash
from app.models.firm import Firm
from app.models.user import User, UserRole
from app.models.client import Client
from app.models.task import Task, TaskPriority, TaskStatus, ComplianceCategory
from app.models.remark import TaskRemark
from app.services.recurring_engine import init_default_templates, generate_recurring_compliance_tasks

def seed():
    # Recreate tables to reflect updated schema
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    init_default_templates(db)

    print("Seeding Practice Firm...")
    firm_id = "f1000000-0000-0000-0000-000000000001"
    firm = db.query(Firm).filter(Firm.id == firm_id).first()
    if not firm:
        firm = Firm(
            id=firm_id,
            name="Apex Accounting & Tax Advisory",
            city="Mumbai",
            created_at=date.today(),
        )
        db.add(firm)
        db.commit()

    print("Seeding Practice Team: Demo Admin + 2 Accountants...")
    
    # 1. Admin Lead Accountant
    admin_user = db.query(User).filter(User.email == "admin@camis.in").first()
    if not admin_user:
        admin_user = User(
            id="u1000000-0000-0000-0000-000000000001",
            firm_id=firm_id,
            email="admin@camis.in",
            hashed_password=get_password_hash("admin123"),
            full_name="Alex Morgan",
            role=UserRole.ADMIN,
            is_active=True,
            phone="+91 98200 12345",
            city="Mumbai",
            designation="Principal Accountant & Practice Head",
            avatar_url="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
            bio="Principal Accountant & Tax Consultant specializing in GST Compliance, Direct Tax Strategy, Bookkeeping & Statutory Audits.",
        )
        db.add(admin_user)
    else:
        admin_user.firm_id = firm_id
        admin_user.full_name = "Alex Morgan"
        admin_user.hashed_password = get_password_hash("admin123")
        admin_user.phone = "+91 98200 12345"
        admin_user.city = "Mumbai"
        admin_user.designation = "Principal Accountant & Practice Head"

    # 2. Accountant 1 (Senior Tax Associate)
    staff1 = db.query(User).filter(User.email == "priya@camis.in").first()
    if not staff1:
        staff1 = User(
            id="u1000000-0000-0000-0000-000000000002",
            firm_id=firm_id,
            email="priya@camis.in",
            hashed_password=get_password_hash("staff123"),
            full_name="Priya Verma",
            role=UserRole.STAFF,
            is_active=True,
            phone="+91 98110 54321",
            city="Mumbai Office",
            designation="Senior Tax & GST Accountant",
            avatar_url="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80",
            bio="Specialist in Corporate Direct Tax Computations, Advance Tax planning, and Books of Accounts Reconciliation.",
        )
        db.add(staff1)
    else:
        staff1.firm_id = firm_id
        staff1.full_name = "Priya Verma"
        staff1.hashed_password = get_password_hash("staff123")
        staff1.phone = "+91 98110 54321"
        staff1.designation = "Senior Tax & GST Accountant"

    # 3. Accountant 2 (Junior Compliance Executive)
    staff2 = db.query(User).filter(User.email == "amit@camis.in").first()
    if not staff2:
        staff2 = User(
            id="u1000000-0000-0000-0000-000000000003",
            firm_id=firm_id,
            email="amit@camis.in",
            hashed_password=get_password_hash("staff123"),
            full_name="Amit Patil",
            role=UserRole.STAFF,
            is_active=True,
            phone="+91 97240 67890",
            city="Pune Office",
            designation="Compliance & Bookkeeping Accountant",
            avatar_url="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
            bio="Lead executive for GSTR-1, GSTR-3B filings, ITC 2B reconciliations, and E-Way bill compliance.",
        )
        db.add(staff2)
    else:
        staff2.firm_id = firm_id
        staff2.full_name = "Amit Patil"
        staff2.hashed_password = get_password_hash("staff123")
        staff2.phone = "+91 97240 67890"
        staff2.designation = "Compliance & Bookkeeping Accountant"

    db.commit()
    db.refresh(admin_user)
    db.refresh(staff1)
    db.refresh(staff2)

    print("Seeding Clients for Apex Accounting...")
    clients_data = [
        {
            "business_name": "Apex Infotech Solutions Pvt Ltd",
            "trade_name": "Apex Cloud",
            "gstin": "27AABCA1234F1Z5",
            "pan": "AABCA1234F",
            "contact_person": "Vikram Malhotra (Director)",
            "phone": "+91 98201 11223",
            "email": "finance@apexcloud.io",
        },
        {
            "business_name": "Bharat Logistics & Warehousing LLP",
            "trade_name": "Bharat Express",
            "gstin": "29AABCB5678G1Z2",
            "pan": "AABCB5678G",
            "contact_person": "Gurpreet Singh",
            "phone": "+91 98110 44556",
            "email": "accounts@bharatexpress.com",
        },
        {
            "business_name": "Vanguard Textiles & Exports",
            "trade_name": "Vanguard Weaves",
            "gstin": "24AABCV9876H1Z9",
            "pan": "AABCV9876H",
            "contact_person": "Jatin Patel",
            "phone": "+91 97240 77889",
            "email": "jatin@vanguardtextiles.com",
        },
        {
            "business_name": "Surya Solar Tech Industries",
            "trade_name": "Surya Power",
            "gstin": "27AABCS3456J1Z1",
            "pan": "AABCS3456J",
            "contact_person": "Sunita Deshmukh",
            "phone": "+91 99220 33445",
            "email": "tax@suryasolar.in",
        },
        {
            "business_name": "Zenith Healthcare & Diagnostics",
            "trade_name": "Zenith MedLab",
            "gstin": "07AABCZ1122K1Z4",
            "pan": "AABCZ1122K",
            "contact_person": "Dr. Rohit Saxena",
            "phone": "+91 98101 99887",
            "email": "accounts@zenithhealth.org",
        },
        {
            "business_name": "Mahalaxmi Retail & FMCG Distributors",
            "trade_name": "Mahalaxmi Traders",
            "gstin": "27AABCM7788L1Z6",
            "pan": "AABCM7788L",
            "contact_person": "Kishore Agarwal",
            "phone": "+91 98212 66778",
            "email": "kishore@mahalaxmigroup.in",
        },
        {
            "business_name": "Quantum Software Labs",
            "trade_name": "Q-Labs India",
            "gstin": "33AABCQ4455M1Z8",
            "pan": "AABCQ4455M",
            "contact_person": "Aravind Swaminathan",
            "phone": "+91 98401 55667",
            "email": "tax@qlabs.tech",
        },
        {
            "business_name": "Dr. Ananya Roy Clinic & Research",
            "trade_name": "Skin & Care Clinic",
            "gstin": None,
            "pan": "AACPA9988N",
            "contact_person": "Dr. Ananya Roy",
            "phone": "+91 98300 22334",
            "email": "ananya.roy@medclinic.in",
        },
    ]

    client_objs = []
    for c_data in clients_data:
        client = db.query(Client).filter(Client.business_name == c_data["business_name"]).first()
        if not client:
            client = Client(firm_id=firm_id, **c_data)
            db.add(client)
            db.commit()
            db.refresh(client)
        else:
            client.firm_id = firm_id
            db.commit()
        client_objs.append(client)

    print("Seeding Tasks & Audit Trail Remarks...")
    today = date.today()

    tasks_seed = [
        {
            "client": client_objs[0],
            "assigned_user": staff1,
            "title": "GSTR-3B Filing (2026-08)",
            "category": ComplianceCategory.GST,
            "priority": TaskPriority.HIGH,
            "status": TaskStatus.IN_PROGRESS,
            "received_date": today - timedelta(days=5),
            "due_date": today + timedelta(days=2),
            "filing_period": "2026-08",
            "notes": "Pending purchase register reconciliation with GSTR-2B. ITC discrepancy of approx ₹24,000.",
            "remarks": [
                (admin_user, "Followed up with client for missing vendor invoices from Amazon AWS."),
                (staff1, "Client shared August revised statement. Reviewing ITC eligibility under Section 16(4).")
            ]
        },
        {
            "client": client_objs[1],
            "assigned_user": staff2,
            "title": "TDS Challan 281 Payment (2026-08)",
            "category": ComplianceCategory.TDS,
            "priority": TaskPriority.HIGH,
            "status": TaskStatus.REVIEW,
            "received_date": today - timedelta(days=3),
            "due_date": today,
            "filing_period": "2026-08",
            "notes": "Section 194C (Contractors) & 194J (Professional fees) TDS deposit challan generation.",
            "remarks": [
                (staff2, "Calculated total TDS of ₹1,48,500 across 12 deductees. Draft challan submitted for Partner sign-off.")
            ]
        },
        {
            "client": client_objs[4],
            "assigned_user": staff1,
            "title": "Quarterly Advance Tax Payment (Q2-2026)",
            "category": ComplianceCategory.ITR,
            "priority": TaskPriority.MEDIUM,
            "status": TaskStatus.REVIEW,
            "received_date": today - timedelta(days=7),
            "due_date": today + timedelta(days=15),
            "filing_period": "Q2-2026",
            "notes": "Estimated 45% cumulative advance tax liability computed based on projected Q1+Q2 profits.",
            "remarks": [
                (staff1, "P&L projection prepared. Estimated tax liability ₹3,80,000. Ready for partner review.")
            ]
        },
        {
            "client": client_objs[2],
            "assigned_user": staff2,
            "title": "GSTR-1 Outward Supplies Return (2026-08)",
            "category": ComplianceCategory.GST,
            "priority": TaskPriority.MEDIUM,
            "status": TaskStatus.PENDING_DOCUMENTS,
            "received_date": today - timedelta(days=2),
            "due_date": today + timedelta(days=11),
            "filing_period": "2026-08",
            "notes": "Awaiting B2B export invoice copy and shipping bills for zero-rated LUT clearance.",
            "remarks": [
                (staff2, "Reminder email sent to Jatin Patel regarding LUT acknowledgement copy.")
            ]
        },
        {
            "client": client_objs[5],
            "assigned_user": staff2,
            "title": "GSTR-1 Monthly Return (2026-08)",
            "category": ComplianceCategory.GST,
            "priority": TaskPriority.LOW,
            "status": TaskStatus.FILED_DONE,
            "received_date": today - timedelta(days=10),
            "due_date": today - timedelta(days=1),
            "filing_period": "2026-08",
            "notes": "Filed successfully on GSTN portal. ARN: AA270826199845X.",
            "remarks": [
                (staff2, "Uploaded JSON on portal. ARN generated."),
                (admin_user, "Filing verified and signed off. Acknowledgment sent to client.")
            ]
        },
        {
            "client": client_objs[3],
            "assigned_user": staff1,
            "title": "Monthly Bookkeeping & Bank Recon (2026-08)",
            "category": ComplianceCategory.BOOKKEEPING,
            "priority": TaskPriority.MEDIUM,
            "status": TaskStatus.IN_PROGRESS,
            "received_date": today - timedelta(days=4),
            "due_date": today + timedelta(days=6),
            "filing_period": "2026-08",
            "notes": "ICICI & HDFC bank statement matching against Tally Prime entries.",
            "remarks": [
                (staff1, "Matched 142 entries. Found 3 unrecorded payment gateway deductions.")
            ]
        },
        {
            "client": client_objs[0],
            "assigned_user": staff1,
            "title": "TDS Form 26Q Vendor Return (2026-08)",
            "category": ComplianceCategory.TDS,
            "priority": TaskPriority.HIGH,
            "status": TaskStatus.IN_PROGRESS,
            "received_date": today - timedelta(days=2),
            "due_date": today + timedelta(days=3),
            "filing_period": "2026-08",
            "notes": "Quarterly vendor TDS return preparation.",
            "remarks": [
                (staff1, "PAN validation completed on TRACES portal.")
            ]
        },
        {
            "client": client_objs[3],
            "assigned_user": staff1,
            "title": "ROC Annual Return AOC-4 & MGT-7 (2026-08)",
            "category": ComplianceCategory.ROC,
            "priority": TaskPriority.LOW,
            "status": TaskStatus.PENDING_DOCUMENTS,
            "received_date": today - timedelta(days=1),
            "due_date": today + timedelta(days=25),
            "filing_period": "2026-08",
            "notes": "Drafting director's report and audited balance sheet schedules.",
            "remarks": [
                (staff1, "Received signed financial statement copies.")
            ]
        },
        {
            "client": client_objs[5],
            "assigned_user": staff2,
            "title": "Tax Audit Report Form 3CA/3CD (2026-08)",
            "category": ComplianceCategory.AUDIT,
            "priority": TaskPriority.MEDIUM,
            "status": TaskStatus.IN_PROGRESS,
            "received_date": today - timedelta(days=6),
            "due_date": today + timedelta(days=20),
            "filing_period": "2026-08",
            "notes": "Verification of depreciation schedules and 40A(3) cash payments.",
            "remarks": [
                (staff2, "Clause 21 TDS disallowance computation completed.")
            ]
        }
    ]

    for t_data in tasks_seed:
        existing = db.query(Task).filter(
            Task.client_id == t_data["client"].id,
            Task.title == t_data["title"]
        ).first()

        if not existing:
            task = Task(
                firm_id=firm_id,
                client_id=t_data["client"].id,
                assigned_user_id=t_data["assigned_user"].id,
                title=t_data["title"],
                category=t_data["category"],
                priority=t_data["priority"],
                status=t_data["status"],
                received_date=t_data.get("received_date", today),
                due_date=t_data["due_date"],
                filing_period=t_data["filing_period"],
                notes=t_data["notes"],
            )
            db.add(task)
            db.commit()
            db.refresh(task)

            for user_author, rem_text in t_data["remarks"]:
                rem = TaskRemark(
                    task_id=task.id,
                    user_id=user_author.id,
                    remark=rem_text
                )
                db.add(rem)
            db.commit()
        else:
            existing.firm_id = firm_id
            existing.assigned_user_id = t_data["assigned_user"].id
            db.commit()

    print("Triggering Auto-Generation engine for period 2026-08...")
    generate_recurring_compliance_tasks(db=db, filing_period="2026-08", firm_id=firm_id)

    db.close()
    print("Seeding Complete Successfully!")

if __name__ == "__main__":
    seed()
