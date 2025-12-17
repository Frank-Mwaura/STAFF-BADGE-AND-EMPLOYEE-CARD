// NTSA Management System Backend API - FINAL VERSION
// Node.js + Express + MySQL

const express = require("express");
const mysql = require("mysql2/promise");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs").promises;
const speakeasy = require("speakeasy");
const QRCode = require("qrcode");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3004;

// Middleware
app.use(
  cors({
    origin: function (origin, callback) {
      // Allow requests with no origin (like mobile apps or curl requests)
      if (!origin) return callback(null, true);

      // Allow all localhost origins and local IPs
      if (
        origin.match(/localhost:\d+/) ||
        origin.match(/127\.0\.0\.1:\d+/) ||
        origin.match(/192\.168\.\d+\.\d+:\d+/)
      ) {
        return callback(null, true);
      }

      // In production, you'd specify your actual frontend domain
      callback(null, true); // For now, allow all in development
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Serve static files from the public directory
app.use(express.static(path.join(__dirname, "public")));

// File upload configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadPath = path.join(__dirname, "uploads", file.fieldname);
    fs.mkdir(uploadPath, { recursive: true })
      .then(() => {
        cb(null, uploadPath);
      })
      .catch(cb);
  },
  filename: function (req, file, cb) {
    const uniqueName =
      Date.now() +
      "-" +
      Math.round(Math.random() * 1e9) +
      path.extname(file.originalname);
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    if (file.fieldname === "photo" && !file.mimetype.startsWith("image/")) {
      return cb(new Error("Only image files are allowed for photos"));
    }
    cb(null, true);
  },
});

// Database connection
const dbConfig = {
  host: process.env.DB_HOST || "localhost",
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "ntsa_management_system",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
};

const pool = mysql.createPool(dbConfig);

// JWT Secret
const JWT_SECRET =
  process.env.JWT_SECRET || "your-super-secret-jwt-key-change-in-production";

// Utility Functions
class ApiResponse {
  static success(data, message = "Success") {
    return {
      success: true,
      message,
      data,
      timestamp: new Date().toISOString(),
    };
  }

  static error(message, errors = null, statusCode = 400) {
    return {
      success: false,
      message,
      errors,
      statusCode,
      timestamp: new Date().toISOString(),
    };
  }
}

class DatabaseService {
  static async query(sql, params = []) {
    try {
      const [rows] = await pool.execute(sql, params);
      return rows;
    } catch (error) {
      console.error(
        "❌ Database query error:",
        error.sqlMessage || error.message
      );
      console.error("❌ Query:", sql);
      throw new Error("Database operation failed");
    }
  }

  static async transaction(callback) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const result = await callback(connection);
      await connection.commit();
      return result;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

// Authentication Middleware
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json(ApiResponse.error("Access token required"));
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    // Verify user still exists and is active
    const user = await DatabaseService.query(
      'SELECT id, username, role, first_name, second_name, surname, status FROM users WHERE id = ? AND status = "active"',
      [decoded.userId]
    );

    if (!user.length) {
      return res
        .status(401)
        .json(ApiResponse.error("Invalid or expired token"));
    }

    req.user = user[0];
    next();
  } catch (error) {
    return res.status(403).json(ApiResponse.error("Invalid token"));
  }
};

// Role-based authorization
const authorize = (roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }
    next();
  };
};

// Request logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} - ${req.method} ${req.url}`);
  next();
});

// ===============================================
// 🏥 HEALTH & TEST ENDPOINTS
// ===============================================

// Health check
app.get("/api/health", (req, res) => {
  res.json(ApiResponse.success({ status: "healthy", timestamp: new Date() }));
});

// Public health check
app.get("/api/health-check", (req, res) => {
  res.json(
    ApiResponse.success({
      status: "healthy",
      serverTime: new Date().toISOString(),
      uptime: process.uptime(),
    })
  );
});




// Basic Auth middleware
const basicAuth = (req, res, next) => {
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Basic ')) {
    return res.status(401).set('WWW-Authenticate', 'Basic').json({
      error: 'Authentication required'
    });
  }

  const base64Credentials = authHeader.split(' ')[1];
  const credentials = Buffer.from(base64Credentials, 'base64').toString('utf8');
  const [username, password] = credentials.split(':');

  // ✅ Replace with your real credentials
  if (username === 'mrmiddleman' && password === '6I2-u?=W') {
    next();
  } else {
    return res.status(403).json({ error: 'Invalid credentials' });
  }
};

app.get("/api/idcheck", basicAuth, (req, res) => {
console.log('Webhook received:', req.body);
 res.status(200).json({ status: 'received' });

});

// Test endpoint
app.get("/api/test",basicAuth,async (req, res) => {
  try {
    // 👉 Data from webhook OR query
    const id_number =  req.query.taxpayer_id;
    const id_type = req.query.taxpayer_type;

    if (!id_number || !id_type) {
      return res.status(400).json({ error: 'values are required' });
    }

    // 🌍 External API GET request with query parameters
    const apiResponse = await axios.get(
      process.env.EXTERNAL_API_URL,
      {
        auth: {
          username: process.env.EXTERNAL_API_USER,
          password: process.env.EXTERNAL_API_PASS
        },
        params: {
          taxpayer_id: id_number,
          taxpayer_type: id_type
        },
        timeout: 10000
      }
    );

    console.log('External API response:', apiResponse.data);

    // Respond quickly
    res.status(200).json({
      status: 'success',
      data: apiResponse.data
    });

  } catch (error) {
    console.error('Webhook error:', error.response?.data || error.message);

    res.status(500).json({
      status: 'error',
      message: 'External API request failed'
    });
  }
});

// ===============================================
// 🔐 AUTHENTICATION ROUTES
// ===============================================

app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password, role } = req.body;

    if (!username || !password || !role) {
      return res
        .status(400)
        .json(ApiResponse.error("Username, password, and role are required"));
    }

    // Get user from database
    const users = await DatabaseService.query(
      `SELECT id, username, password, role, first_name, second_name, surname, email, status, 
                    two_factor_enabled, failed_login_attempts, account_locked_until
             FROM users 
             WHERE username = ? AND role = ?`,
      [username, role]
    );

    if (!users.length) {
      return res.status(401).json(ApiResponse.error("Invalid credentials"));
    }

    const user = users[0];

    // Check if account is locked
    if (
      user.account_locked_until &&
      new Date() < new Date(user.account_locked_until)
    ) {
      return res
        .status(423)
        .json(ApiResponse.error("Account is temporarily locked"));
    }

    // Check if account is active
    if (user.status !== "active") {
      return res.status(401).json(ApiResponse.error("Account is inactive"));
    }

    // Verify password (in production, use bcrypt.compare)
    const isValidPassword = await bcrypt.compare(password, user.password);

    if (!isValidPassword) {
      // Increment failed login attempts
      await DatabaseService.query(
        `UPDATE users SET failed_login_attempts = failed_login_attempts + 1,
                 account_locked_until = CASE 
                    WHEN failed_login_attempts >= 4 THEN DATE_ADD(NOW(), INTERVAL 30 MINUTE)
                    ELSE NULL 
                 END
                 WHERE id = ?`,
        [user.id]
      );

      return res.status(401).json(ApiResponse.error("Invalid credentials"));
    }

    // Reset failed login attempts on successful login
    await DatabaseService.query(
      "UPDATE users SET failed_login_attempts = 0, account_locked_until = NULL, last_login = NOW() WHERE id = ?",
      [user.id]
    );

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, username: user.username, role: user.role },
      JWT_SECRET,
      { expiresIn: "8h" }
    );

    // Construct full name
    const fullName = [user.first_name, user.second_name, user.surname]
      .filter(Boolean)
      .join(" ");

    // Log login activity
    await DatabaseService.query(
      `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description, details)
             VALUES ('user_login', 'user', ?, ?, 'User logged in successfully', ?)`,
      [
        user.id,
        user.id,
        JSON.stringify({ ip: req.ip, userAgent: req.get("User-Agent") }),
      ]
    );

    res.json(
      ApiResponse.success({
        token,
        user: {
          id: user.id,
          username: user.username,
          fullName: fullName,
          firstName: user.first_name,
          secondName: user.second_name,
          surname: user.surname,
          email: user.email,
          role: user.role,
          twoFactorEnabled: user.two_factor_enabled,
        },
        requiresOTP: user.two_factor_enabled,
      })
    );
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json(ApiResponse.error("Login failed"));
  }
});

// OTP verification
app.post("/api/auth/verify-otp", async (req, res) => {
  try {
    const { username, otpCode, method } = req.body;

    // For demo purposes, accept 123456
    if (otpCode === "123456") {
      return res.json(ApiResponse.success({ verified: true }));
    }

    // In production, verify against user's OTP secret
    res.status(400).json(ApiResponse.error("Invalid OTP code"));
  } catch (error) {
    console.error("OTP verification error:", error);
    res.status(500).json(ApiResponse.error("OTP verification failed"));
  }
});

// Logout
app.post("/api/auth/logout", authenticateToken, async (req, res) => {
  try {
    // Log logout activity
    await DatabaseService.query(
      `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description)
             VALUES ('user_logout', 'user', ?, ?, 'User logged out')`,
      [req.user.id, req.user.id]
    );

    res.json(ApiResponse.success({ message: "Logged out successfully" }));
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json(ApiResponse.error("Logout failed"));
  }
});

// Token validation endpoint
app.get("/api/auth/validate", async (req, res) => {
  try {
    const authHeader = req.headers["authorization"];
    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
      // No token provided - return valid: false instead of error
      return res.json(
        ApiResponse.success({
          valid: false,
          message: "No token provided",
        })
      );
    }

    // Verify token if provided
    const decoded = jwt.verify(token, JWT_SECRET);

    // Verify user still exists and is active
    const user = await DatabaseService.query(
      'SELECT id, username, role, first_name, second_name, surname, status FROM users WHERE id = ? AND status = "active"',
      [decoded.userId]
    );

    if (!user.length) {
      return res.json(
        ApiResponse.success({
          valid: false,
          message: "User not found or inactive",
        })
      );
    }

    const fullName = [user[0].first_name, user[0].second_name, user[0].surname]
      .filter(Boolean)
      .join(" ");

    res.json(
      ApiResponse.success(
        {
          valid: true,
          user: {
            id: user[0].id,
            username: user[0].username,
            fullName: fullName,
            firstName: user[0].first_name,
            secondName: user[0].second_name,
            surname: user[0].surname,
            role: user[0].role,
            status: user[0].status,
          },
        },
        "Token is valid"
      )
    );
  } catch (error) {
    console.error("Token validation error:", error);
    // Return valid: false instead of 401 error
    res.json(
      ApiResponse.success({
        valid: false,
        message: "Invalid token",
      })
    );
  }
});

// ===============================================
// 📊 DASHBOARD ROUTES (FIXED VERSION)
// ===============================================

// Fixed Dashboard Stats Route
app.get("/api/dashboard/stats", authenticateToken, async (req, res) => {
  try {
    const { role } = req.query;
    const userRole = req.user.role;

    console.log(
      `📊 Dashboard request - User role: ${userRole}, Requested role: ${role}`
    );

    // Basic authorization check
    if (role && userRole !== role && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Access denied to this role data"));
    }

    let dashboardData = {};

    // Common statistics for all roles
    const [activeVisitors, todayVisitors, availableCards, blacklistCount] =
      await Promise.all([
        DatabaseService.query(
          'SELECT COUNT(*) as count FROM visitors WHERE status = "active"'
        ),
        DatabaseService.query(
          "SELECT COUNT(*) as count FROM visitors WHERE DATE(check_in_time) = CURDATE()"
        ),
        DatabaseService.query(
          'SELECT COUNT(*) as count FROM physical_cards WHERE status = "available"'
        ),
        DatabaseService.query(
          'SELECT COUNT(*) as count FROM blacklist WHERE status = "active"'
        ),
      ]);

    dashboardData = {
      activeVisitors: activeVisitors[0]?.count || 0,
      todayVisitors: todayVisitors[0]?.count || 0,
      availableCards: availableCards[0]?.count || 0,
      blacklistedCount: blacklistCount[0]?.count || 0,
      totalCards: 0,
      inUseCards: 0,
      maintenanceCards: 0,
      totalUsers: 0,
      activeUsers: 0,
      adminUsers: 0,
    };

    // Role-specific additional stats
    if (userRole === "staff" || userRole === "admin") {
      const cardStats = await DatabaseService.query(`
                SELECT 
                    COUNT(*) as total,
                    COUNT(CASE WHEN status = 'available' THEN 1 END) as available,
                    COUNT(CASE WHEN status = 'in-use' THEN 1 END) as inUse,
                    COUNT(CASE WHEN status = 'maintenance' THEN 1 END) as maintenance
                FROM physical_cards
            `);

      if (cardStats.length > 0) {
        dashboardData.totalCards = cardStats[0].total || 0;
        dashboardData.inUseCards = cardStats[0].inUse || 0;
        dashboardData.maintenanceCards = cardStats[0].maintenance || 0;
      }
    }

    if (userRole === "admin") {
      const userStats = await DatabaseService.query(`
                SELECT 
                    COUNT(*) as total,
                    COUNT(CASE WHEN status = 'active' THEN 1 END) as active,
                    COUNT(CASE WHEN role = 'admin' THEN 1 END) as admins
                FROM users
            `);

      if (userStats.length > 0) {
        dashboardData.totalUsers = userStats[0].total || 0;
        dashboardData.activeUsers = userStats[0].active || 0;
        dashboardData.adminUsers = userStats[0].admins || 0;
      }
    }

    console.log("✅ Dashboard data prepared:", dashboardData);

    res.json(ApiResponse.success(dashboardData));
  } catch (error) {
    console.error("❌ Dashboard error:", error);
    console.error("❌ Error stack:", error.stack);
    res
      .status(500)
      .json(ApiResponse.error("Failed to load dashboard statistics"));
  }
});

// Legacy dashboard route for backward compatibility
app.get("/api/dashboard/:role", authenticateToken, async (req, res) => {
  try {
    const { role } = req.params;

    if (req.user.role !== role && req.user.role !== "admin") {
      return res.status(403).json(ApiResponse.error("Access denied"));
    }

    // Fallback to basic data
    const basicStats = {
      activeVisitors: 0,
      todayVisitors: 0,
      availableCards: 0,
      blacklistedCount: 0,
      totalCards: 0,
      inUseCards: 0,
      maintenanceCards: 0,
      totalUsers: 0,
      activeUsers: 0,
      adminUsers: 0,
    };
    res.json(ApiResponse.success(basicStats));
  } catch (error) {
    console.error("Legacy dashboard route error:", error);
    // Fallback to basic data
    const basicStats = {
      activeVisitors: 0,
      todayVisitors: 0,
      availableCards: 0,
      blacklistedCount: 0,
      totalCards: 0,
      inUseCards: 0,
      maintenanceCards: 0,
      totalUsers: 0,
      activeUsers: 0,
      adminUsers: 0,
    };
    res.json(ApiResponse.success(basicStats));
  }
});

// ===============================================
// 🚪 VISITOR MANAGEMENT ROUTES (FIXED)
// ===============================================

// Get visitors with optional status filter - FIXED VERSION
// Get visitors - SUPPORT checked_in as alias for active
app.get("/api/visitors", authenticateToken, async (req, res) => {
  try {
    let { status } = req.query;
    const userRole = req.user.role;

    console.log(
      `GET /api/visitors request - status: ${status}, user role: ${userRole}`
    );

    if (userRole !== "reception" && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    // Map "checked_in" → "active" for consistency
    if (status === "checked_in") {
      status = "checked_in";
    } else if (status === "active") {
      status = "active";
    } else {
      status = "";
    }

    let query = `
            SELECT
                v.*,
                pc.card_type,
                pc.card_number,  -- Include card number directly
                CONCAT_WS(' ', u.first_name, u.second_name, u.surname) AS checked_in_by_name,
                TIMESTAMPDIFF(MINUTE, v.check_in_time, COALESCE(v.check_out_time, NOW())) AS duration_minutes,
                CASE
                    WHEN v.status = 'active' AND v.expected_return_time < NOW() THEN 'overdue'
                    ELSE v.status
                END AS display_status
            FROM visitors v
            LEFT JOIN physical_cards pc ON v.card_id = pc.id
            LEFT JOIN users u ON v.checked_in_by = u.id
            WHERE 1=1
        `;
    const params = [];

    if (status === "active") {
      query += ` AND v.status = 'active'`;
    } else if (status) {
      query += ` AND v.status = ?`;
      params.push(status);
    }

    query += " ORDER BY v.check_in_time DESC";

    const visitors = await DatabaseService.query(query, params);
    console.log(`✅ Found ${visitors.length} visitors`);
    res.json(ApiResponse.success(visitors));
  } catch (error) {
    console.error("❌ Get visitors error:", error);
    res
      .status(500)
      .json(ApiResponse.error("Failed to retrieve visitors: " + error.message));
  }
});
// ===============================================
// 📋 VISITOR HISTORY ENDPOINT - ADD THIS TO YOUR SERVER.JS
// Add this AFTER the existing blacklist routes (around line 1550)
// ===============================================

// Get visitor history by ID number
app.get("/api/visitors/history/:idNumber", authenticateToken, async (req, res) => {
  try {
    const { idNumber } = req.params;
    
    console.log(`📡 Fetching visitor history from LOCAL database (127.0.0.1) for ID: ${idNumber}`);

    const visits = await DatabaseService.query(`
      SELECT 
        id,
        id_number as idNumber,
        first_name as firstName,
        second_name as secondName,
        surname,
        phone,
        email,
        company,
        host_name as hostName,
        host_department as hostDepartment,
        visit_floor as visitFloor,
        visit_section as visitSection,
        visit_purpose as visitPurpose,
        expected_duration_hours as expectedDuration,
        check_in_time as checkInTime,
        check_out_time as checkOutTime,
        status,
        card_id as cardId,
        created_at as createdAt
      FROM visitors
      WHERE id_number = ?
      ORDER BY check_in_time DESC
      LIMIT 10
    `, [idNumber]);

    if (visits.length === 0) {
      console.log(`📝 No previous visits found in LOCAL database for ID: ${idNumber}`);
      return res.status(404).json(
        ApiResponse.error('No previous visits found', { 
          source: 'local_database',
          server: '127.0.0.1',
          database: dbConfig.database
        })
      );
    }

    console.log(`✅ Found ${visits.length} previous visit(s) in LOCAL database for ID: ${idNumber}`);
    console.log(`   Most recent visit: ${visits[0].checkInTime}`);

    res.json(ApiResponse.success(visits, `Found ${visits.length} previous visits`));

  } catch (error) {
    console.error('❌ Visitor history fetch error from LOCAL database:', error);
    console.error('   Database:', dbConfig.database);
    console.error('   Host:', dbConfig.host);
    console.error('   Requested ID:', req.params.idNumber);
    
    res.status(500).json(ApiResponse.error('Failed to fetch visitor history: ' + error.message));
  }
});
// Get all active visitors - SIMPLIFIED VERSION
app.get("/api/visitors/active", authenticateToken, async (req, res) => {
  try {
    const userRole = req.user.role;

    console.log("📥 GET /api/visitors/active request received");

    // Check authorization
    if (userRole !== "reception" && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    // Simple direct query without view dependency
    const activeVisitors = await DatabaseService.query(`
            SELECT 
                v.*,
                pc.card_type,
                CONCAT_WS(' ', u.first_name, u.second_name, u.surname) AS checked_in_by_name,
                TIMESTAMPDIFF(MINUTE, v.check_in_time, NOW()) AS duration_minutes
            FROM visitors v
            LEFT JOIN physical_cards pc ON v.card_id = pc.id
            LEFT JOIN users u ON v.checked_in_by = u.id
            WHERE v.status = 'active'
            ORDER BY v.check_in_time DESC
        `);

    console.log(`✅ Loaded ${activeVisitors.length} active visitors`);

    res.json(ApiResponse.success(activeVisitors));
  } catch (error) {
    console.error("❌ Get active visitors error:", error);
    console.error("❌ Error stack:", error.stack);
    res
      .status(500)
      .json(
        ApiResponse.error(
          `Failed to retrieve active visitors: ${error.message}`
        )
      );
  }
});

// Get single visitor by ID
app.get("/api/visitors/:visitorId", authenticateToken, async (req, res) => {
  try {
    const { visitorId } = req.params;
    const userRole = req.user.role;

    // Check authorization
    if (userRole !== "reception" && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    const visitor = await DatabaseService.query(
      `
            SELECT 
                v.*, 
                pc.card_type,
                CONCAT_WS(' ', u.first_name, u.second_name, u.surname) AS checked_in_by_name,
                CONCAT_WS(' ', u2.first_name, u2.second_name, u2.surname) AS checked_out_by_name
            FROM visitors v
            LEFT JOIN physical_cards pc ON v.card_id = pc.id
            LEFT JOIN users u ON v.checked_in_by = u.id
            LEFT JOIN users u2 ON v.checked_out_by = u2.id
            WHERE v.id = ?
            `,
      [visitorId]
    );

    if (!visitor.length) {
      return res.status(404).json(ApiResponse.error("Visitor not found"));
    }

    res.json(ApiResponse.success(visitor[0]));
  } catch (error) {
    console.error("❌ Get visitor by ID error:", error);
    res
      .status(500)
      .json(ApiResponse.error("Failed to retrieve visitor: " + error.message));
  }
});

// Check-in visitor
app.post(
  "/api/visitors/checkin",
  authenticateToken,
  upload.single("photo"),
  async (req, res) => {
    try {
      const userRole = req.user.role;

      // Check authorization
      if (userRole !== "reception" && userRole !== "admin") {
        return res
          .status(403)
          .json(ApiResponse.error("Insufficient permissions"));
      }

      // Extract values safely — support both camelCase and snake_case
      const {
        // camelCase (from apiClient)
        firstName,
        secondName,
        surname,
        phone: phoneCamel,
        idNumber,
        email: emailCamel = "",
        company: companyCamel = "",
        directorate: directorateCamel,
        department: departmentCamel,
        hostName = "",
        hostDepartment = "",
        visitFloor,
        visitSection,
        visitPurpose = "",
        natureOfVisit,
        reasonForVisit,
        expectedDuration = 4,
        cardId,

        // snake_case fallback (in case of direct POST)
        first_name,
        second_name,
        last_name,
        phone: phoneSnake,
        id_number,
        email: emailSnake,
        company: companySnake,
        directorate: directorateSnake,
        department: departmentSnake,
        visit_floor,
        visit_section,
        nature_of_visit,
        reason_for_visit,
        card_id,
        isBlacklistOverride = false,
        overrideReason = "",
      } = req.body;

      // Resolve final values (prefer camelCase, fallback to snake_case)
      const finalFirstName = firstName || first_name || "";
      const finalSecondName = secondName || second_name || "";
      const finalSurname = surname || last_name || "";
      const finalPhone = phoneCamel || phoneSnake || "";
      const finalIdNumber = idNumber || id_number || "";
      const finalEmail = emailCamel || emailSnake || "";
      const finalCompany = companyCamel || companySnake || "";
      const finalDirectorate = directorateCamel || directorateSnake || "";
      const finalDepartment = departmentCamel || departmentSnake || "";
      const finalVisitFloor = visitFloor || visit_floor || "";
      const finalVisitSection = visitSection || visit_section || "";
      const finalNatureOfVisit = natureOfVisit || nature_of_visit || "";
      const finalReasonForVisit = reasonForVisit || reason_for_visit || "";
      const finalExpectedDuration = parseInt(expectedDuration) || 4;
      const finalCardId = cardId || card_id || "NTSA001";

      // Construct full visitor name for logging
      if (!finalCardId) {
        return res.status(400).json(ApiResponse.error("No card selected"));
      }

      // BLACKLIST CHECK — STRICT
      const blacklistCheck = await DatabaseService.query(
        'SELECT * FROM blacklist WHERE (id_number = ? OR phone = ?) AND status = "active" LIMIT 1',
        [finalIdNumber || null, finalPhone || null]
      );

      if (blacklistCheck.length > 0) {
        const blacklistedPerson = blacklistCheck[0];

        // If not overridden → BLOCK CHECK-IN COMPLETELY
        if (!isBlacklistOverride) {
          return res.status(403).json(
            ApiResponse.error(
              "Visitor is blacklisted and cannot be checked in",
              {
                blacklistInfo: {
                  fullName:
                    blacklistedPerson.first_name +
                    " " +
                    (blacklistedPerson.second_name || "") +
                    " " +
                    blacklistedPerson.surname,
                  idNumber: blacklistedPerson.id_number,
                  phone: blacklistedPerson.phone,
                  reason: blacklistedPerson.reason,
                  notes: blacklistedPerson.notes || "",
                  dateAdded: blacklistedPerson.date_added,
                },
                requiresOverride: true,
              }
            )
          );
        }

        // If overridden — only admin can do this
        if (userRole !== "admin") {
          return res
            .status(403)
            .json(ApiResponse.error("Only admin can override blacklist"));
        }

        if (!overrideReason || overrideReason.trim() === "") {
          return res
            .status(400)
            .json(ApiResponse.error("Override reason is required"));
        }

        // Log override
        await DatabaseService.query(
          `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description, details)
           VALUES ('blacklist_override', 'visitor_checkin', NULL, ?, ?, ?)`,
          [
            req.user.id,
            `Blacklist override for ${finalIdNumber || finalPhone}`,
            JSON.stringify({ overrideReason, blacklistedPerson }),
          ]
        );
      }

      // Generate visitor ID
      const visitorId = "V" + Date.now();

      // Insert visitor
      await DatabaseService.query(
        `
            INSERT INTO visitors (
                id, first_name, second_name, surname, phone, email, company, id_number,
                host_name, host_department, visit_floor, visit_section, visit_purpose,
                expected_duration_hours, card_id, checked_in_by, expected_return_time
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL ? HOUR))
        `,
        [
          visitorId,
          finalFirstName,
          finalSecondName,
          finalSurname,
          finalPhone,
          finalEmail,
          finalCompany,
          finalIdNumber,
          hostName || "", // hostName may come directly
          hostDepartment || "",
          finalVisitFloor,
          finalVisitSection,
          visitPurpose,
          finalExpectedDuration,
          finalCardId,
          req.user.id,
          finalExpectedDuration,
        ]
      );

      // Update card status to in-use
      await DatabaseService.query(
        'UPDATE physical_cards SET status = "in-use" WHERE id = ?',
        [finalCardId]
      );

      // Handle photo upload
      let photoPath = null;
      if (req.file) {
        photoPath = `uploads/photo/${req.file.filename}`;
        await DatabaseService.query(
          "UPDATE visitors SET photo_path = ? WHERE id = ?",
          [photoPath, visitorId]
        );
      }

      // Construct full visitor name for logging
      const visitorName =
        [finalFirstName, finalSecondName, finalSurname]
          .filter(Boolean)
          .join(" ")
          .trim() || "Unknown Visitor";

      // Log check-in activity
      await DatabaseService.query(
        `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description, details)
             VALUES ('visitor_checkin', 'visitor', ?, ?, ?, ?)`,
        [
          visitorId,
          req.user.id,
          `Visitor ${visitorName} checked in`,
          JSON.stringify({
            directorate: finalDirectorate,
            department: finalDepartment,
            floor: finalVisitFloor,
            section: finalVisitSection,
            nature: finalNatureOfVisit,
            reason: finalReasonForVisit,
            duration: finalExpectedDuration,
            cardId: finalCardId,
          }),
        ]
      );

      res.json(
        ApiResponse.success(
          {
            visitorId,
            cardId: finalCardId,
            photoPath,
          },
          "Visitor checked in successfully"
        )
      );
    } catch (error) {
      console.error("Visitor check-in error:", error);
      console.error("Stack:", error.stack);
      res
        .status(500)
        .json(ApiResponse.error(error.message || "Check-in failed"));
    }
  }
);

// Check-out visitor
app.post(
  "/api/visitors/:visitorId/checkout",
  authenticateToken,
  async (req, res) => {
    try {
      const { visitorId } = req.params;
      const userRole = req.user.role;
      const { cardCondition = "good" } = req.body;

      // Check authorization
      if (userRole !== "reception" && userRole !== "admin") {
        return res
          .status(403)
          .json(ApiResponse.error("Insufficient permissions"));
      }

      // Get visitor info first
      const visitor = await DatabaseService.query(
        'SELECT * FROM visitors WHERE id = ? AND status = "active"',
        [visitorId]
      );

      if (!visitor.length) {
        return res
          .status(404)
          .json(ApiResponse.error("Active visitor not found"));
      }

      // Update visitor status
      await DatabaseService.query(
        `
            UPDATE visitors 
            SET status = 'returned', 
                check_out_time = NOW(),
                checked_out_by = ?,
                updated_at = NOW()
            WHERE id = ?
        `,
        [req.user.id, visitorId]
      );

      // Release the card
      if (visitor[0].card_id) {
        await DatabaseService.query(
          'UPDATE physical_cards SET status = "available" WHERE id = ?',
          [visitor[0].card_id]
        );
      }

      // Log check-out activity
      const visitorName = [
        visitor[0].first_name,
        visitor[0].second_name,
        visitor[0].surname,
      ]
        .filter(Boolean)
        .join(" ");
      await DatabaseService.query(
        `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description, details)
             VALUES ('visitor_checkout', 'visitor', ?, ?, ?, ?)`,
        [
          visitorId,
          req.user.id,
          `Visitor ${visitorName} checked out`,
          JSON.stringify({
            cardCondition,
            duration: visitor[0].expected_duration_hours,
          }),
        ]
      );

      res.json(
        ApiResponse.success(
          {
            visitorId: visitorId,
            checkOutTime: new Date().toISOString(),
          },
          "Visitor checked out successfully"
        )
      );
    } catch (error) {
      console.error("❌ Visitor check-out error:", error);
      console.error("❌ Stack:", error.stack);
      res
        .status(500)
        .json(ApiResponse.error(error.message || "Check-out failed"));
    }
  }
);

// Extend visitor duration
app.post(
  "/api/visitors/:visitorId/extend",
  authenticateToken,
  async (req, res) => {
    try {
      const { visitorId } = req.params;
      const userRole = req.user.role;
      const { additionalHours } = req.body;

      // Check authorization
      if (userRole !== "reception" && userRole !== "admin") {
        return res
          .status(403)
          .json(ApiResponse.error("Insufficient permissions"));
      }

      if (!additionalHours || additionalHours <= 0) {
        return res
          .status(400)
          .json(ApiResponse.error("Valid additional hours required"));
      }

      await DatabaseService.query(
        `
            UPDATE visitors 
            SET expected_return_time = DATE_ADD(expected_return_time, INTERVAL ? HOUR),
                expected_duration_hours = expected_duration_hours + ?,
                updated_at = NOW()
            WHERE id = ? AND status = 'active'
        `,
        [additionalHours, additionalHours, visitorId]
      );

      // Log the extension
      const visitor = await DatabaseService.query(
        'SELECT CONCAT_WS(" ", first_name, second_name, surname) as full_name FROM visitors WHERE id = ?',
        [visitorId]
      );

      if (visitor.length) {
        const userFullName = [
          req.user.first_name,
          req.user.second_name,
          req.user.surname,
        ]
          .filter(Boolean)
          .join(" ");
        await DatabaseService.query(
          `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description, details)
                 VALUES ('visit_extension', 'visitor', ?, ?, ?, ?)`,
          [
            visitorId,
            req.user.id,
            `Visit extended by ${additionalHours} hours for ${visitor[0].full_name}`,
            JSON.stringify({ additionalHours, extendedBy: userFullName }),
          ]
        );
      }

      res.json(ApiResponse.success({}, "Visit extended successfully"));
    } catch (error) {
      console.error("Visit extension error:", error);
      res.status(500).json(ApiResponse.error("Failed to extend visit"));
    }
  }
);

// ===============================================
// 🪪 CARD MANAGEMENT ROUTES
// ===============================================

// Get all cards
app.get("/api/cards", authenticateToken, async (req, res) => {
  try {
    const userRole = req.user.role;

    // Check authorization
    if (userRole !== "staff" && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    const cards = await DatabaseService.query(`
            SELECT pc.*, 
                   CONCAT_WS(' ', v.first_name, v.second_name, v.surname) as visitor_name, 
                   v.check_in_time
            FROM physical_cards pc
            LEFT JOIN (
                SELECT card_id, first_name, second_name, surname, check_in_time
                FROM visitors 
                WHERE status = 'active'
            ) v ON pc.id = v.card_id
            ORDER BY pc.id
        `);

    res.json(ApiResponse.success(cards));
  } catch (error) {
    console.error("Get cards error:", error);
    res.status(500).json(ApiResponse.error("Failed to retrieve cards"));
  }
});

// Get available cards
app.get("/api/cards/available", authenticateToken, async (req, res) => {
  try {
    const cards = await DatabaseService.query(
      'SELECT id, card_number, card_type FROM physical_cards WHERE status = "available" ORDER BY id'
    );

    res.json(ApiResponse.success(cards));
  } catch (error) {
    console.error("Get available cards error:", error);
    res
      .status(500)
      .json(ApiResponse.error("Failed to retrieve available cards"));
  }
});

// Reserve card
app.post("/api/cards/:cardId/reserve", authenticateToken, async (req, res) => {
  try {
    const { cardId } = req.params;
    const userRole = req.user.role;

    // Check authorization
    if (userRole !== "reception" && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    const card = await DatabaseService.query(
      "SELECT status FROM physical_cards WHERE id = ?",
      [cardId]
    );

    if (!card.length) {
      return res.status(404).json(ApiResponse.error("Card not found"));
    }

    if (card[0].status !== "available") {
      return res.status(400).json(ApiResponse.error("Card is not available"));
    }

    // In a real system, you'd record reservation details here
    res.json(ApiResponse.success({ cardId }, "Card reserved successfully"));
  } catch (error) {
    console.error("❌ Reserve card error:", error);
    res.status(500).json(ApiResponse.error("Failed to reserve card"));
  }
});

// Release card
app.post("/api/cards/:cardId/release", authenticateToken, async (req, res) => {
  try {
    const { cardId } = req.params;
    const userRole = req.user.role;

    // Check authorization
    if (userRole !== "reception" && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    const card = await DatabaseService.query(
      "SELECT id FROM physical_cards WHERE id = ?",
      [cardId]
    );

    if (!card.length) {
      return res.status(404).json(ApiResponse.error("Card not found"));
    }

    await DatabaseService.query(
      'UPDATE physical_cards SET status = "available" WHERE id = ?',
      [cardId]
    );

    res.json(ApiResponse.success({ cardId }, "Card released successfully"));
  } catch (error) {
    console.error("❌ Release card error:", error);
    res.status(500).json(ApiResponse.error("Failed to release card"));
  }
});

// Add new card
app.post("/api/cards", authenticateToken, async (req, res) => {
  try {
    const userRole = req.user.role;
    const {
      cardId,
      card_id,
      cardType,
      card_type,
      cardColor,
      card_color,
      cardStatus,
      status,
      notes = "",
    } = req.body;

    const finalCardId = cardId || card_id;
    const finalCardType = cardType || card_type;
    const finalCardColor = cardColor || card_color || "blue";
    const finalStatus = cardStatus || status || "available";

    // Authorization
    if (userRole !== "staff" && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    // Required fields
    if (!finalCardId || !finalCardType) {
      return res
        .status(400)
        .json(ApiResponse.error("Card ID and type are required"));
    }

    // STRICT FORMAT: Must be NTSA followed by 3 digits (001–200)
    const match = finalCardId.match(/^NTSA(\d{3})$/);
    if (!match) {
      return res
        .status(400)
        .json(
          ApiResponse.error("Card ID must be in format NTSAxxx (e.g., NTSA001)")
        );
    }

    const number = parseInt(match[1], 10);
    if (number < 1 || number > 200) {
      return res
        .status(400)
        .json(
          ApiResponse.error("Card number must be between NTSA001 and NTSA200")
        );
    }

    // Reconstruct clean ID
    // const cleanCardId = `NTSA${String(number).padStart(3, "0")}`;
    const cleanCardId = finalCardId;

    // Check if card already exists
    const existing = await DatabaseService.query(
      "SELECT id FROM physical_cards WHERE card_number = ?",
      [cleanCardId]
    );
    if (existing.length > 0) {
      return res
        .status(400)
        .json(
          ApiResponse.error(`Card ${cleanCardId} already exists in the system`)
        );
    }

    // Insert into database
    await DatabaseService.query(
      `
            INSERT INTO physical_cards (card_number, card_type, card_color, status, notes, created_at)
            VALUES (?, ?, ?, ?, ?, NOW());
        `,
      [finalCardId, finalCardType, finalCardColor, finalStatus, notes]
    );

    // Log action
    await DatabaseService.query(
      `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description)
             VALUES ('card_creation', 'card', ?, ?, ?)`,
      [
        cleanCardId,
        req.user.id,
        `Card ${cleanCardId} (${card_type}) added by ${req.user.username}`,
      ]
    );

    res.json(
      ApiResponse.success(
        { cardId: cleanCardId },
        `Card ${cleanCardId} added successfully`
      )
    );
  } catch (error) {
    console.error("Add card error:", error);
    res
      .status(500)
      .json(ApiResponse.error("Failed to add card: " + error.message));
  }
});

// Update card status
app.put("/api/cards/:cardId/status", authenticateToken, async (req, res) => {
  try {
    const { cardId } = req.params;
    const userRole = req.user.role;
    const { status, notes } = req.body;

    // Check authorization
    if (userRole !== "staff" && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    const validStatuses = ["available", "maintenance", "lost", "damaged"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json(ApiResponse.error("Invalid status"));
    }

    await DatabaseService.query(
      `
            UPDATE physical_cards 
            SET status = ?, notes = COALESCE(?, notes), updated_at = NOW()
            WHERE id = ?
        `,
      [status, notes, cardId]
    );

    res.json(ApiResponse.success({}, "Card status updated"));
  } catch (error) {
    console.error("Update card status error:", error);
    res.status(500).json(ApiResponse.error("Failed to update card status"));
  }
});

// ===============================================
// 👥 EMPLOYEE MANAGEMENT ROUTES
// ===============================================

// Get all employees
app.get("/api/employees", authenticateToken, async (req, res) => {
  try {
    const userRole = req.user.role;
    const { filter, search } = req.query;

    // Check authorization
    if (userRole !== "staff" && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    let query = "SELECT * FROM employees WHERE 1=1";
    const params = [];

    if (filter === "active") {
      query += ' AND status = "active"';
    } else if (filter === "inactive") {
      query += ' AND status != "active"';
    }

    if (search) {
      query +=
        ' AND (CONCAT_WS(" ", first_name, second_name, surname) LIKE ? OR employee_number LIKE ? OR id LIKE ?)';
      const searchParam = `%${search}%`;
      params.push(searchParam, searchParam, searchParam);
    }

    query += " ORDER BY first_name, second_name, surname";

    const employees = await DatabaseService.query(query, params);
    res.json(ApiResponse.success(employees));
  } catch (error) {
    console.error("Get employees error:", error);
    res.status(500).json(ApiResponse.error("Failed to retrieve employees"));
  }
});

// Get employee by ID
app.get("/api/employees/:empId", authenticateToken, async (req, res) => {
  try {
    const { empId } = req.params;
    const userRole = req.user.role;

    // Check authorization
    if (userRole !== "staff" && userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    const employee = await DatabaseService.query(
      "SELECT * FROM employees WHERE id = ? OR employee_number = ?",
      [empId, empId]
    );

    if (!employee.length) {
      return res.status(404).json(ApiResponse.error("Employee not found"));
    }

    res.json(ApiResponse.success(employee[0]));
  } catch (error) {
    console.error("Get employee error:", error);
    res.status(500).json(ApiResponse.error("Failed to retrieve employee"));
  }
});

// Create or update employee
app.post(
  "/api/employees",
  authenticateToken,
  upload.single("photo"),
  async (req, res) => {
    try {
      const userRole = req.user.role;
      const {
        employeeId,
        employeeNumber,
        firstName,
        secondName,
        surname,
        position,
        department,
        employmentType,
        validUntil,
        emergencyContactName,
        emergencyContactPhone,
      } = req.body;

      // Check authorization
      if (userRole !== "staff" && userRole !== "admin") {
        return res
          .status(403)
          .json(ApiResponse.error("Insufficient permissions"));
      }

      if (
        !employeeId ||
        !firstName ||
        !surname ||
        !position ||
        !department ||
        !employmentType
      ) {
        return res
          .status(400)
          .json(ApiResponse.error("Required fields missing"));
      }

      let photoPath = null;
      if (req.file) {
        photoPath = `uploads/photo/${req.file.filename}`;
      }

      // Check if employee exists
      const existing = await DatabaseService.query(
        "SELECT id FROM employees WHERE id = ? OR employee_number = ?",
        [employeeId, employeeNumber]
      );

      if (existing.length > 0) {
        // Update existing employee
        await DatabaseService.query(
          `
                UPDATE employees 
                SET first_name = ?, second_name = ?, surname = ?, position = ?, department = ?, employment_type = ?,
                    badge_valid_until = ?, emergency_contact_name = ?, emergency_contact_phone = ?,
                    photo_path = COALESCE(?, photo_path), updated_at = NOW(), updated_by = ?
                WHERE id = ?
            `,
          [
            firstName,
            secondName,
            surname,
            position,
            department,
            employmentType,
            validUntil || null,
            emergencyContactName,
            emergencyContactPhone,
            photoPath,
            req.user.id,
            employeeId,
          ]
        );
      } else {
        // Create new employee
        await DatabaseService.query(
          `
                INSERT INTO employees (
                    id, employee_number, first_name, second_name, surname, position, department, employment_type,
                    badge_issued_date, badge_valid_until, emergency_contact_name, 
                    emergency_contact_phone, photo_path, created_by
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURDATE(), ?, ?, ?, ?, ?)
            `,
          [
            employeeId,
            employeeNumber,
            firstName,
            secondName,
            surname,
            position,
            department,
            employmentType,
            validUntil || null,
            emergencyContactName,
            emergencyContactPhone,
            photoPath,
            req.user.id,
          ]
        );
      }

      const fullName = [firstName, secondName, surname]
        .filter(Boolean)
        .join(" ");

      // Log badge creation/update
      await DatabaseService.query(
        `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description, details)
             VALUES (?, 'employee', ?, ?, ?, ?)`,
        [
          existing.length > 0
            ? "employee_badge_update"
            : "employee_badge_creation",
          employeeId,
          req.user.id,
          `Employee badge ${
            existing.length > 0 ? "updated" : "created"
          } for ${fullName}`,
          JSON.stringify({ employmentType, department, position }),
        ]
      );

      res.json(
        ApiResponse.success(
          {
            employeeId,
            photoPath,
          },
          `Employee badge ${
            existing.length > 0 ? "updated" : "created"
          } successfully`
        )
      );
    } catch (error) {
      console.error("Employee badge error:", error);
      res
        .status(500)
        .json(ApiResponse.error("Failed to process employee badge"));
    }
  }
);

// Get blacklist - ENHANCED with local database confirmation
app.get("/api/blacklist", authenticateToken, async (req, res) => {
  try {
    console.log('📡 Fetching blacklist from LOCAL database (127.0.0.1)...');
    
    const blacklist = await DatabaseService.query(`
            SELECT bl.*, 
                   CONCAT_WS(' ', u1.first_name, u1.second_name, u1.surname) as added_by_name,
                   CONCAT_WS(' ', bl.first_name, bl.second_name, bl.surname) as full_name
            FROM blacklist bl
            LEFT JOIN users u1 ON bl.added_by = u1.id
            WHERE bl.status = 'active'
            ORDER BY bl.date_added DESC
        `);

    console.log(`✅ Found ${blacklist.length} active blacklisted entries in LOCAL database`);

    res.json(ApiResponse.success(blacklist, "Blacklist retrieved successfully"));
  } catch (error) {
    console.error('❌ Blacklist fetch error from LOCAL database:', error);
    console.error('   Database:', dbConfig.database);
    console.error('   Host:', dbConfig.host);
    res.status(500).json(ApiResponse.error("Failed to retrieve blacklist: " + error.message));
  }
});

// Add to blacklist
// Add to blacklist - FINAL WORKING VERSION (auto-increment id + correct column count)
app.post(
  "/api/blacklist",
  authenticateToken,
  upload.single("photo"),
  async (req, res) => {
    try {
      console.log("Blacklist add request:", req.body);

      const {
        full_name,
        first_name: frontendFirstName,
        second_name: frontendSecondName,
        surname: frontendSurname,
        id_number,
        phone,
        reason,
        notes = "",
        incident_date,
      } = req.body;

      if (!reason) {
        return res.status(400).json(ApiResponse.error("Reason is required"));
      }

      // Extract name parts
      let first_name, second_name, surname;

      if (frontendFirstName && frontendSurname) {
        first_name = frontendFirstName;
        second_name = frontendSecondName || null;
        surname = frontendSurname;
      } else if (full_name) {
        const parts = full_name.trim().split(" ").filter(Boolean);
        if (parts.length < 2) {
          return res
            .status(400)
            .json(
              ApiResponse.error("Please provide at least first and last name")
            );
        }
        first_name = parts[0];
        surname = parts[parts.length - 1];
        second_name = parts.slice(1, -1).join(" ") || null;
      } else {
        return res.status(400).json(ApiResponse.error("Name is required"));
      }

      if (!first_name || !surname) {
        return res
          .status(400)
          .json(ApiResponse.error("First name and surname are required"));
      }

      let photoPath = null;
      if (req.file) {
        photoPath = `uploads/photo/${req.file.filename}`;
      }

      // INSERT without 'id', 'date_added', 'status' — they are auto-handled
      const result = await DatabaseService.query(
        `
        INSERT INTO blacklist (
          first_name,
          second_name,
          surname,
          id_number,
          phone,
          reason,
          notes,
          incident_date,
          photo_path,
          added_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        [
          first_name,
          second_name || null,
          surname,
          id_number || null,
          phone || null,
          reason,
          notes || null,
          incident_date || null,
          photoPath,
          req.user.id,
        ]
      );

      // Get the auto-generated ID
      const blacklistId = result.insertId;

      const displayName =
        full_name ||
        `${first_name} ${second_name ? second_name + " " : ""}${surname}`;

      // Log the action using the real DB ID
      await DatabaseService.query(
        `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description)
         VALUES ('blacklist_addition', 'blacklist', ?, ?, ?)`,
        [
          blacklistId,
          req.user.id,
          `${displayName} added to blacklist - Reason: ${reason}`,
        ]
      );

      res.json(
        ApiResponse.success(
          { blacklistId },
          `${displayName} successfully added to blacklist`
        )
      );
    } catch (error) {
      console.error("Blacklist add failed:", error);
      res
        .status(500)
        .json(
          ApiResponse.error("Failed to add to blacklist: " + error.message)
        );
    }
  }
);

// Remove from blacklist
app.delete(
  "/api/blacklist/:blacklistId",
  authenticateToken,
  async (req, res) => {
    try {
      const { blacklistId } = req.params;
      const userRole = req.user.role;
      const { removalReason } = req.body;

      // Check authorization
      if (userRole !== "admin") {
        return res
          .status(403)
          .json(ApiResponse.error("Insufficient permissions"));
      }

      await DatabaseService.query(
        `
            UPDATE blacklist 
            SET status = 'removed', removal_date = CURDATE(), 
                removed_by = ?, removal_reason = ?, updated_at = NOW()
            WHERE id = ?
        `,
        [req.user.id, removalReason, blacklistId]
      );

      // Log removal
      const person = await DatabaseService.query(
        'SELECT CONCAT_WS(" ", first_name, second_name, surname) as full_name FROM blacklist WHERE id = ?',
        [blacklistId]
      );

      if (person.length) {
        const userFullName = [
          req.user.first_name,
          req.user.second_name,
          req.user.surname,
        ]
          .filter(Boolean)
          .join(" ");
        await DatabaseService.query(
          `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description, details)
                 VALUES ('blacklist_removal', 'blacklist', ?, ?, ?, ?)`,
          [
            blacklistId,
            req.user.id,
            `${person[0].full_name} removed from blacklist`,
            JSON.stringify({ removalReason, removedBy: userFullName }),
          ]
        );
      }

      res.json(ApiResponse.success({}, "Person removed from blacklist"));
    } catch (error) {
      console.error("Remove from blacklist error:", error);
      res
        .status(500)
        .json(ApiResponse.error("Failed to remove from blacklist"));
    }
  }
);

// Check if person is blacklisted
app.post("/api/blacklist/check", authenticateToken, async (req, res) => {
  try {
    const { idNumber, phone } = req.body;

    if (!idNumber && !phone) {
      return res
        .status(400)
        .json(ApiResponse.error("ID number or phone required"));
    }

    const blacklisted = await DatabaseService.query(
      `
            SELECT * FROM blacklist 
            WHERE (id_number = ? OR phone = ?) AND status = 'active'
            ORDER BY date_added DESC
            LIMIT 1
        `,
      [idNumber, phone]
    );

    res.json(
      ApiResponse.success({
        isBlacklisted: blacklisted.length > 0,
        blacklistInfo: blacklisted.length > 0 ? blacklisted[0] : null,
      })
    );
  } catch (error) {
    console.error("Blacklist check error:", error);
    res.status(500).json(ApiResponse.error("Failed to check blacklist"));
  }
});

// ===============================================
// 👤 USER MANAGEMENT ROUTES
// ===============================================

// Get all users
app.get("/api/users", authenticateToken, async (req, res) => {
  try {
    const userRole = req.user.role;

    // Check authorization
    if (userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    const users = await DatabaseService.query(`
            SELECT id, username, role, first_name, second_name, surname, email, phone, status, 
                   two_factor_enabled, last_login, created_at
            FROM users
            ORDER BY created_at DESC
        `);

    res.json(ApiResponse.success(users));
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json(ApiResponse.error("Failed to retrieve users"));
  }
});

// Create new user
app.post("/api/users", authenticateToken, async (req, res) => {
  try {
    const userRole = req.user.role;
    const {
      username,
      firstName,
      secondName,
      surname,
      email,
      phone,
      role,
      password,
      sendEmailInvite,
    } = req.body;

    // Check authorization
    if (userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    if (!username || !firstName || !surname || !email || !role || !password) {
      return res
        .status(400)
        .json(ApiResponse.error("All required fields must be filled"));
    }

    // Check if username or email already exists
    const existing = await DatabaseService.query(
      "SELECT id FROM users WHERE username = ? OR email = ?",
      [username, email]
    );

    if (existing.length > 0) {
      return res
        .status(400)
        .json(ApiResponse.error("Username or email already exists"));
    }

    // Generate user ID
    const userId = "U" + Date.now();

    // In production, hash the password
    const hashedPassword = await bcrypt.hash(password, 10);

    await DatabaseService.query(
      `
            INSERT INTO users (id, username, password, role, first_name, second_name, surname, email, phone, created_by)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
      [
        userId,
        username,
        hashedPassword,
        role,
        firstName,
        secondName,
        surname,
        email,
        phone,
        req.user.id,
      ]
    );

    const fullName = [firstName, secondName, surname].filter(Boolean).join(" ");

    // Log user creation
    await DatabaseService.query(
      `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description, details)
             VALUES ('user_creation', 'user', ?, ?, ?, ?)`,
      [
        userId,
        req.user.id,
        `New ${role} user ${username} created`,
        JSON.stringify({ fullName, email, role, sendEmailInvite }),
      ]
    );

    res.json(ApiResponse.success({ userId }, "User created successfully"));
  } catch (error) {
    console.error("Create user error:", error);
    res.status(500).json(ApiResponse.error("Failed to create user"));
  }
});

// Update user status
app.put("/api/users/:userId/status", authenticateToken, async (req, res) => {
  try {
    const { userId } = req.params;
    const userRole = req.user.role;
    const { status } = req.body;

    // Check authorization
    if (userRole !== "admin") {
      return res
        .status(403)
        .json(ApiResponse.error("Insufficient permissions"));
    }

    if (!["active", "inactive", "suspended"].includes(status)) {
      return res.status(400).json(ApiResponse.error("Invalid status"));
    }

    await DatabaseService.query(
      "UPDATE users SET status = ?, updated_at = NOW() WHERE id = ?",
      [status, userId]
    );

    // Get user info for logging
    const user = await DatabaseService.query(
      "SELECT username, first_name, second_name, surname FROM users WHERE id = ?",
      [userId]
    );

    if (user.length) {
      await DatabaseService.query(
        `INSERT INTO system_logs (action, entity_type, entity_id, user_id, description)
                 VALUES ('user_status_change', 'user', ?, ?, ?)`,
        [
          userId,
          req.user.id,
          `User ${user[0].username} status changed to ${status}`,
        ]
      );
    }

    res.json(ApiResponse.success({}, "User status updated"));
  } catch (error) {
    console.error("Update user status error:", error);
    res.status(500).json(ApiResponse.error("Failed to update user status"));
  }
});

// ===============================================
// 📊 REPORTS ROUTES
// ===============================================

// Get visitor report
app.get("/api/reports/visitors", authenticateToken, async (req, res) => {
  try {
    const { startDate, endDate, department, reportType } = req.query;

    let dateFilter = "";
    const params = [];

    if (startDate && endDate) {
      dateFilter = "AND DATE(check_in_time) BETWEEN ? AND ?";
      params.push(startDate, endDate);
    } else if (reportType === "today") {
      dateFilter = "AND DATE(check_in_time) = CURDATE()";
    } else if (reportType === "week") {
      dateFilter = "AND check_in_time >= DATE_SUB(NOW(), INTERVAL 7 DAY)";
    } else if (reportType === "month") {
      dateFilter = "AND check_in_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)";
    }

    if (department) {
      dateFilter += " AND host_department = ?";
      params.push(department);
    }

    const visitorStats = await DatabaseService.query(
      `
            SELECT 
                COUNT(*) as total_visitors,
                COUNT(CASE WHEN status = 'active' THEN 1 END) as active_visitors,
                COUNT(CASE WHEN status = 'returned' THEN 1 END) as returned_visitors,
                COUNT(CASE WHEN status = 'overdue' THEN 1 END) as overdue_visitors,
                AVG(CASE WHEN check_out_time IS NOT NULL 
                    THEN TIMESTAMPDIFF(MINUTE, check_in_time, check_out_time) 
                    ELSE NULL END) as avg_duration_minutes,
                host_department,
                DATE(check_in_time) as visit_date
            FROM visitors 
            WHERE 1=1 ${dateFilter}
            GROUP BY host_department, DATE(check_in_time)
            ORDER BY visit_date DESC, total_visitors DESC
        `,
      params
    );

    res.json(
      ApiResponse.success({
        statistics: visitorStats,
        generatedAt: new Date().toISOString(),
      })
    );
  } catch (error) {
    console.error("Visitor report error:", error);
    res
      .status(500)
      .json(ApiResponse.error("Failed to generate visitor report"));
  }
});

// ===============================================
// 🛠️ UTILITY & FILE SERVING ROUTES
// ===============================================

// File serving for uploaded images
app.use("/api/uploads", express.static(path.join(__dirname, "uploads")));

// Quick check-out by card number
app.post(
  "/api/visitors/checkout/card/:cardNumber",
  authenticateToken,
  async (req, res) => {
    try {
      const { cardNumber } = req.params;
      const userRole = req.user.role;

      // Check authorization
      if (userRole !== "reception" && userRole !== "admin") {
        return res
          .status(403)
          .json(ApiResponse.error("Insufficient permissions"));
      }

      // Find active visitor with this card_number
      const activeVisitor = await DatabaseService.query(
        `
            SELECT v.*, pc.id as card_db_id
            FROM visitors v
            JOIN physical_cards pc ON v.card_id = pc.id
            WHERE pc.card_number = ?
        `,
        [cardNumber]
      );

      if (!activeVisitor.length) {
        return res
          .status(404)
          .json(ApiResponse.error("No active visitor found with this card"));
      }

      const visitor = activeVisitor[0];
      const cardDbId = visitor.card_db_id;

      // Update visitor status
      await DatabaseService.query(
        `
            UPDATE visitors 
            SET status = 'returned', 
                check_out_time = NOW(),
                checked_out_by = ?,
                updated_at = NOW()
            WHERE id = ?
        `,
        [req.user.id, visitor.id]
      );

      // Release the card using the numeric ID
      await DatabaseService.query(
        'UPDATE physical_cards SET status = "available" WHERE id = ?',
        [cardDbId]
      );

      res.json(
        ApiResponse.success(
          {
            visitorId: visitor.id,
            checkOutTime: new Date().toISOString(),
          },
          "Visitor checked out successfully"
        )
      );
    } catch (error) {
      console.error("Quick checkout error:", error);
      res.status(500).json(ApiResponse.error("Failed to check out visitor"));
    }
  }
);

// Get visitor info by card number
app.get(
  "/api/visitors/info/card/:cardNumber",
  authenticateToken,
  async (req, res) => {
    try {
      const { cardNumber } = req.params;

      const visitorInfo = await DatabaseService.query(
        `
            SELECT 
                v.*,
                pc.card_type,
                CONCAT_WS(' ', u.first_name, u.second_name, u.surname) as checked_in_by_name,
                TIMESTAMPDIFF(MINUTE, v.check_in_time, NOW()) as duration_minutes
            FROM visitors v
            JOIN physical_cards pc ON v.card_id = pc.id
            LEFT JOIN users u ON v.checked_in_by = u.id
            WHERE pc.card_number = ?
        `,
        [cardNumber]
      );

      if (!visitorInfo.length) {
        return res
          .status(404)
          .json(ApiResponse.error("No active visitor found with this card"));
      }

      res.json(ApiResponse.success(visitorInfo[0]));
    } catch (error) {
      console.error("Get visitor by card error:", error);
      res
        .status(500)
        .json(ApiResponse.error("Failed to retrieve visitor information"));
    }
  }
);

// Debug endpoint to check database status
app.get("/api/debug/database", authenticateToken, async (req, res) => {
  try {
    console.log("🔧 Database debug endpoint");

    // Test basic database connection
    const testQuery = await DatabaseService.query("SELECT 1 as test");

    // Check if visitors table exists
    const tableCheck = await DatabaseService.query(
      'SHOW TABLES LIKE "visitors"'
    );

    // Count records
    const countResult = await DatabaseService.query(
      "SELECT COUNT(*) as count FROM visitors"
    );

    res.json(
      ApiResponse.success({
        database: "Connected",
        tableExists: tableCheck.length > 0,
        recordCount: countResult[0].count,
        serverTime: new Date().toISOString(),
      })
    );
  } catch (error) {
    console.error("❌ Debug endpoint error:", error);
    res.status(500).json(ApiResponse.error("Debug failed: " + error.message));
  }
});

// ===============================================
// 🚨 ERROR HANDLING MIDDLEWARE
// ===============================================

// Handle 404 - Endpoint not found
app.use("*", (req, res) => {
  console.warn(`⚠️ 404 - Endpoint not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json(ApiResponse.error("Endpoint not found"));
});

// Global error handler
app.use((error, req, res, next) => {
  console.error("🚨 Global error handler:", error);

  if (error instanceof multer.MulterError) {
    if (error.code === "LIMIT_FILE_SIZE") {
      return res
        .status(400)
        .json(ApiResponse.error("File too large. Maximum size is 5MB."));
    }
  }

  res.status(500).json(ApiResponse.error("Internal server error"));
});

// ===============================================
// 🔄 BACKGROUND TASKS & CLEANUP
// ===============================================

// Cleanup function for overdue visitors
const cleanupOverdueVisitors = async () => {
  try {
    const result = await DatabaseService.query(`
            UPDATE visitors 
            SET status = 'overdue' 
            WHERE status = 'active' 
            AND expected_return_time < DATE_SUB(NOW(), INTERVAL 30 MINUTE)
        `);

    if (result.affectedRows > 0) {
      console.log(
        `🕒 Updated ${result.affectedRows} visitors to overdue status`
      );
    }
  } catch (error) {
    console.error("❌ Cleanup error:", error);
  }
};

// Card status cleanup
const cleanupCardStatus = async () => {
  try {
    // Release cards from visitors who have checked out but cards still marked as in-use
    const result = await DatabaseService.query(`
            UPDATE physical_cards pc
            LEFT JOIN visitors v ON pc.id = v.card_id AND v.status = 'active'
            SET pc.status = 'available'
            WHERE pc.status = 'in-use' AND v.id IS NULL
        `);

    if (result.affectedRows > 0) {
      console.log(
        `🔄 Released ${result.affectedRows} cards back to available status`
      );
    }
  } catch (error) {
    console.error("❌ Card cleanup error:", error);
  }
};

// Initialize database tables
const initializeDatabase = async () => {
  try {
    console.log("🔄 Initializing database tables...");

    // Create visitors table if it doesn't exist
    await DatabaseService.query(`
            CREATE TABLE IF NOT EXISTS visitors (
                id VARCHAR(50) PRIMARY KEY,
                first_name VARCHAR(100),
                second_name VARCHAR(100),
                surname VARCHAR(100),
                phone VARCHAR(20),
                email VARCHAR(100),
                company VARCHAR(100),
                id_number VARCHAR(50),
                host_name VARCHAR(100),
                host_department VARCHAR(100),
                visit_floor VARCHAR(50),
                visit_section VARCHAR(100),
                visit_purpose TEXT,
                expected_duration_hours INT,
                check_in_time DATETIME DEFAULT CURRENT_TIMESTAMP,
                check_out_time DATETIME,
                expected_return_time DATETIME,
                card_id VARCHAR(50),
                checked_in_by VARCHAR(50),
                checked_out_by VARCHAR(50),
                status ENUM('active', 'returned', 'overdue') DEFAULT 'active',
                photo_path VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
    console.log("✅ Visitors table ensured");

    // Create physical_cards table
    await DatabaseService.query(`
            CREATE TABLE IF NOT EXISTS physical_cards (
                id VARCHAR(50) PRIMARY KEY,
                card_type VARCHAR(50),
                status ENUM('available', 'in-use', 'maintenance', 'lost', 'damaged') DEFAULT 'available',
                notes TEXT,
                rfid_code VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
    console.log("✅ Physical cards table ensured");

    // Create employees table
    await DatabaseService.query(`
            CREATE TABLE IF NOT EXISTS employees (
                id VARCHAR(50) PRIMARY KEY,
                employee_number VARCHAR(50),
                first_name VARCHAR(100),
                second_name VARCHAR(100),
                surname VARCHAR(100),
                position VARCHAR(100),
                department VARCHAR(100),
                employment_type VARCHAR(50),
                badge_issued_date DATE,
                badge_valid_until DATE,
                emergency_contact_name VARCHAR(100),
                emergency_contact_phone VARCHAR(20),
                photo_path VARCHAR(255),
                status ENUM('active', 'inactive') DEFAULT 'active',
                created_by VARCHAR(50),
                updated_by VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
    console.log("✅ Employees table ensured");

    // Create blacklist table
    await DatabaseService.query(`
            CREATE TABLE IF NOT EXISTS blacklist (
                id VARCHAR(50) PRIMARY KEY,
                first_name VARCHAR(100),
                second_name VARCHAR(100),
                surname VARCHAR(100),
                id_number VARCHAR(50),
                phone VARCHAR(20),
                email VARCHAR(100),
                reason TEXT,
                reason_details TEXT,
                notes TEXT,
                incident_date DATE,
                incident_location VARCHAR(255),
                witness_info TEXT,
                photo_path VARCHAR(255),
                status ENUM('active', 'removed') DEFAULT 'active',
                date_added DATE DEFAULT CURDATE(),
                removal_date DATE,
                removal_reason TEXT,
                added_by VARCHAR(50),
                removed_by VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
    console.log("✅ Blacklist table ensured");

    // Create users table
    await DatabaseService.query(`
            CREATE TABLE IF NOT EXISTS users (
                id VARCHAR(50) PRIMARY KEY,
                username VARCHAR(100) UNIQUE,
                password VARCHAR(255),
                role ENUM('admin', 'staff', 'reception'),
                first_name VARCHAR(100),
                second_name VARCHAR(100),
                surname VARCHAR(100),
                email VARCHAR(100),
                phone VARCHAR(20),
                status ENUM('active', 'inactive', 'suspended') DEFAULT 'active',
                two_factor_enabled BOOLEAN DEFAULT FALSE,
                failed_login_attempts INT DEFAULT 0,
                account_locked_until DATETIME,
                last_login DATETIME,
                created_by VARCHAR(50),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )
        `);
    console.log("✅ Users table ensured");

    // Create system_logs table
    await DatabaseService.query(`
            CREATE TABLE IF NOT EXISTS system_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                action VARCHAR(100),
                entity_type VARCHAR(50),
                entity_id VARCHAR(50),
                user_id VARCHAR(50),
                description TEXT,
                details JSON,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
    console.log("✅ System logs table ensured");

    // Insert default admin user if not exists
    const adminCheck = await DatabaseService.query(
      'SELECT id FROM users WHERE username = "admin"'
    );
    if (adminCheck.length === 0) {
      await DatabaseService.query;
      const hashedPassword = await bcrypt.hash("admin123", 10);
      await DatabaseService.query(
        `
            INSERT INTO users (id, username, password, role, first_name, surname, email, status)
            VALUES ('U001', 'admin', ?, 'admin', 'System', 'Administrator', 'admin@ntsa.go.ke', 'active')
        `,
        [hashedPassword]
      );

      console.log("✅ Default admin user created");
    }

    // Insert sample cards if none exist
    const cardsCheck = await DatabaseService.query(
      "SELECT id FROM physical_cards"
    );
    if (cardsCheck.length === 0) {
      await DatabaseService.query(`
                INSERT INTO physical_cards (id, card_type, status) VALUES
                ('NTSA001', 'Visitor', 'available'),
                ('NTSA002', 'Visitor', 'available'),
                ('NTSA003', 'Visitor', 'available'),
                ('NTSA004', 'Contractor', 'available'),
                ('NTSA005', 'Contractor', 'available')
            `);
      console.log("✅ Sample cards created");
    }
  } catch (error) {
    console.error("❌ Database initialization error:", error);
  }
};

// ===============================================
// 🚀 SERVER STARTUP
// ===============================================

// Initialize server
const startServer = async () => {
  try {
    // Test database connection
    const connection = await pool.getConnection();
    console.log("✅ Database connection established");
    connection.release();

    // Initialize database tables
    await initializeDatabase();

    // Create uploads directory if it doesn't exist
    await fs.mkdir(path.join(__dirname, "uploads", "photo"), {
      recursive: true,
    });
    console.log("✅ Upload directories created");

    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 NTSA Management System API running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/api/health`);
      console.log(`🔑 Test endpoint: http://localhost:${PORT}/api/test`);
      console.log(
        `🔧 Debug endpoint: http://localhost:${PORT}/api/debug/database`
      );

      // Run initial cleanup
      cleanupOverdueVisitors();
      cleanupCardStatus();

      // Schedule periodic cleanup tasks
      setInterval(cleanupOverdueVisitors, 15 * 60 * 1000); // Every 15 minutes
      setInterval(cleanupCardStatus, 30 * 60 * 1000); // Every 30 minutes

      console.log("✅ Background tasks scheduled");
    });
  } catch (error) {
    console.error("❌ Failed to start server:", error);
    process.exit(1);
  }
};

// Graceful shutdown
const shutdown = async () => {
  console.log("🛑 Shutting down gracefully...");

  try {
    await pool.end();
    console.log("✅ Database connections closed");
    process.exit(0);
  } catch (error) {
    console.error("❌ Error during shutdown:", error);
    process.exit(1);
  }
};

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

// Handle uncaught exceptions
process.on("uncaughtException", (error) => {
  console.error("🚨 Uncaught Exception:", error);
  process.exit(1);
});

process.on("unhandledRejection", (reason, promise) => {
  console.error("🚨 Unhandled Rejection at:", promise, "reason:", reason);
  process.exit(1);
});

// Start the server
startServer();

module.exports = app;
