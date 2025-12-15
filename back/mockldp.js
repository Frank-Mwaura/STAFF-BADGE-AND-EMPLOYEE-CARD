/**
 * MOCK NTSA ENVIRONMENT
 * - LDAP mock (employees)
 * - Database seed (users, visitors)
 * - Runs safely in local testing mode
 */

import ldap from "ldapjs";
import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// ----------------------------
// 1️⃣ MOCK LDAP SETUP
// ----------------------------
const ldapServer = ldap.createServer();

const mockEmployees = [
  {
    dn: "CN=John Kiptoo,OU=NTSA Staff,DC=ntsa,DC=go,DC=ke",
    attributes: {
      objectClass: ["person", "user"],
      employeeID: "NTSA001",
      givenName: "John",
      middleName: "Kiptoo",
      sn: "Chebet",
      mail: "john.kiptoo@ntsa.go.ke",
      telephoneNumber: "+254700111222",
      department: "ICT",
      title: "Systems Analyst",
    },
  },
  {
    dn: "CN=Grace Njeri,OU=NTSA Staff,DC=ntsa,DC=go,DC=ke",
    attributes: {
      objectClass: ["person", "user"],
      employeeID: "NTSA002",
      givenName: "Grace",
      middleName: "Wambui",
      sn: "Njeri",
      mail: "grace.njeri@ntsa.go.ke",
      telephoneNumber: "+254701223344",
      department: "Finance",
      title: "Accountant",
    },
  },
  {
    dn: "CN=Brian Otieno,OU=NTSA Staff,DC=ntsa,DC=go,DC=ke",
    attributes: {
      objectClass: ["person", "user"],
      employeeID: "NTSA003",
      givenName: "Brian",
      middleName: "",
      sn: "Otieno",
      mail: "brian.otieno@ntsa.go.ke",
      telephoneNumber: "+254702334455",
      department: "HR",
      title: "HR Officer",
    },
  },
];

ldapServer.bind("", (req, res, next) => {
  res.end();
  next();
});

ldapServer.search("OU=NTSA Staff,DC=ntsa,DC=go,DC=ke", (req, res, next) => {
  mockEmployees.forEach((entry) => res.send(entry));
  res.end();
  next();
});

// ----------------------------
// 2️⃣ DATABASE SEEDER
// ----------------------------
async function seedDatabase() {
  const db = await mysql.createConnection({
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASS || "",
    database: process.env.DB_NAME || "ntsa_management_system",
  });

  console.log("✅ Connected to MySQL mock DB");

  // Mock Users
  await db.query(`
    INSERT IGNORE INTO users (id, username, password, role, full_name, email, phone)
    VALUES
    ('USR001', 'reception', 'demo123', 'reception', 'Reception Desk', 'reception@ntsa.go.ke', '0700000001'),
    ('USR002', 'staff', 'demo123', 'staff', 'Staff Admin', 'staff@ntsa.go.ke', '0700000002'),
    ('USR003', 'admin', 'demo123', 'admin', 'System Admin', 'admin@ntsa.go.ke', '0700000003')
  `);

  // Mock Visitors
  await db.query(`
    INSERT IGNORE INTO visitors 
      (id, first_name, second_name, surname, phone, email, company, id_number,
       host_name, host_department, visit_floor, visit_section, visit_purpose,
       expected_duration_hours, check_in_time, expected_return_time, card_id, status, created_by)
    VALUES
      ('VIS001', 'Peter', 'Kimani', 'Mwangi', '0711223344', 'peter.mwangi@gmail.com', 'TechLink Ltd', '34567890',
       'John Kiptoo', 'ICT', '2nd Floor', 'Data Center', 'System maintenance meeting', 3, NOW(), NOW() + INTERVAL 3 HOUR, 'NTSA001', 'active', 'USR001'),
      ('VIS002', 'Alice', 'Naliaka', 'Omondi', '0711228899', 'alice.omondi@gmail.com', 'SmartNet Ltd', '98765432',
       'Grace Njeri', 'Finance', '1st Floor', 'Accounts', 'Supplier document verification', 2, NOW() - INTERVAL 3 HOUR, NOW() - INTERVAL 1 HOUR, 'NTSA002', 'returned', 'USR001');
  `);

  // Mock Cards
  await db.query(`
    INSERT IGNORE INTO physical_cards (id, card_type, status, notes)
    VALUES
      ('NTSA001', 'visitor', 'in-use', 'Assigned to visitor Peter Mwangi'),
      ('NTSA002', 'visitor', 'available', 'Ready for new assignment'),
      ('NTSA003', 'visitor', 'available', 'Available for next visitor');
  `);

  console.log("✅ Mock users, visitors, and cards inserted");

  await db.end();
}

// ----------------------------
// 3️⃣ START EVERYTHING
// ----------------------------
ldapServer.listen(1389, "127.0.0.1", async () => {
  console.log("✅ Mock LDAP running at ldap://127.0.0.1:1389");
  console.log("👥 Loaded employees:", mockEmployees.length);
  await seedDatabase();
  console.log("🌍 Mock environment ready for testing!");
});
