// assets/js/core/api-client.js - FINAL VERSION
// Internal System + National ID API Integration Only

console.log("🔄 Loading Final API Client...");

const apiClient = (function () {
  "use strict";

  // ============================================
  // CONFIGURATION
  // ============================================
  const baseUrl = "http://localhost:3004/api";
  let authToken = localStorage.getItem("token") || "";

  // ============================================
  // HTTP REQUEST HELPER
  // ============================================
  async function request(endpoint, options = {}) {
    const url = `${baseUrl}${endpoint}`;

    const config = {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };

    if (authToken && !config.headers["Authorization"]) {
      config.headers["Authorization"] = `Bearer ${authToken}`;
    }

    if (options.body instanceof FormData) {
      delete config.headers["Content-Type"];
    }

    try {
      console.log(`📤 API ${config.method} ${endpoint}`);

      const response = await fetch(url, config);

      const contentType = response.headers.get("content-type");
      let data;

      if (contentType && contentType.includes("application/json")) {
        data = await response.json();
      } else {
        const text = await response.text();
        data = { success: false, message: text || "Invalid response format" };
      }

      if (!response.ok) {
        throw new Error(
          data.message || `HTTP ${response.status}: ${response.statusText}`
        );
      }

      console.log(`✅ API Response:`, data);
      return data;
    } catch (error) {
      console.error(`❌ API Error [${endpoint}]:`, error.message);
      throw error;
    }
  }

  function generateRequestId() {
    return `NTSA_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // ============================================
  // AUTHENTICATION
  // ============================================
  async function login(username, password, role) {
    try {
      const response = await request("/auth/login", {
        method: "POST",
        body: JSON.stringify({ username, password, role }),
      });

      if (response.success && response.data.token) {
        authToken = response.data.token;
        localStorage.setItem("token", authToken);
        localStorage.setItem("user", JSON.stringify(response.data.user));
        console.log("✅ Login successful");
      }

      return response;
    } catch (error) {
      console.error("❌ Login failed:", error);
      throw error;
    }
  }

  async function logout() {
    try {
      await request("/auth/logout", { method: "POST" });
    } catch (error) {
      console.warn("⚠️ Logout API call failed:", error);
    } finally {
      authToken = "";
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      console.log("✅ Logged out");
    }
  }

  async function validateToken() {
    try {
      const response = await request("/auth/validate");
      return response;
    } catch (error) {
      console.error("❌ Token validation failed:", error);
      return { success: false, data: { valid: false } };
    }
  }

  function getCurrentUserData() {
    try {
      return JSON.parse(localStorage.getItem("user")) || null;
    } catch {
      return null;
    }
  }

  // ============================================
  // NATIONAL ID API
  // ============================================
  const NATIONAL_API_SUPPORTED_TYPES = [
    "National ID",
    "Alien ID",
    "Passport ID",
    "Refugee ID",
    "Diplomatic ID",
  ];

  function isNationalApiSupported(idType) {
    return NATIONAL_API_SUPPORTED_TYPES.includes(idType);
  }

  async function getNationalPersonDetails(idNumber, idType) {
    try {
      if (!isNationalApiSupported(idType)) {
        return {
          success: false,
          message: `ID Type "${idType}" is not supported by National Registration API`,
          error: "UNSUPPORTED_ID_TYPE",
        };
      }

      console.log(
        `🇰🇪 Calling National Registration API for ${idType}: ${idNumber}`
      );

      const response = await request("/national/verify-person", {
        method: "POST",
        body: JSON.stringify({
          id_number: idNumber,
          id_type: idType,
          request_id: generateRequestId(),
          timestamp: new Date().toISOString(),
          purpose: "VISITOR_CHECK_IN",
        }),
      });

      if (response.success && response.data) {
        return {
          success: true,
          data: response.data,
          message: `${idType} verified successfully`,
          request_id: response.request_id,
          id_type: idType,
        };
      }

      return {
        success: false,
        message: response.message || `${idType} verification failed`,
        error: response.error,
        request_id: response.request_id,
      };
    } catch (error) {
      console.error("🌐 National API call failed:", error);
      return {
        success: false,
        message: "National ID verification service temporarily unavailable",
        error: error.message,
      };
    }
  }

  async function validateIdWithNationalApi(idNumber, idType) {
    try {
      if (!isNationalApiSupported(idType)) {
        return {
          success: false,
          message: `ID Type "${idType}" not supported by National API`,
          error: "UNSUPPORTED_ID_TYPE",
        };
      }

      console.log(`🆔 Validating ${idType}: ${idNumber}`);

      return await request("/national/validate-id", {
        method: "POST",
        body: JSON.stringify({
          id_number: idNumber,
          id_type: idType,
          request_id: generateRequestId(),
        }),
      });
    } catch (error) {
      console.error("❌ National ID validation failed:", error);
      return {
        success: false,
        message: "ID validation service unavailable",
        error: error.message,
      };
    }
  }

  function getSupportedIdTypes() {
    return [...NATIONAL_API_SUPPORTED_TYPES];
  }

  // ============================================
  // VISITORS
  // ============================================
  async function getVisitors(status = "checked_in") {
    try {
      const endpoint =
        status && status !== "all" ? `/visitors?status=${status}` : "/visitors";

      const response = await request(endpoint);
      if (response.success && !Array.isArray(response.data)) {
        response.data = [];
      }
      return response;
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function getVisitorById(visitorId) {
    return await request(`/visitors/${visitorId}`);
  }

  async function checkInVisitor(visitorData) {
    try {
      const payload = {
        id_type: visitorData.idType,
        id_number: visitorData.idNumber,
        first_name: visitorData.firstName,
        second_name: visitorData.secondName,
        surname: visitorData.surname,
        phone: visitorData.phone,
        email: visitorData.email || "",
        company: visitorData.company || "",
        directorate: visitorData.directorate,
        department: visitorData.department,
        host_name: visitorData.hostName,
        host_department: visitorData.hostDepartment,
        visit_floor: visitorData.visitFloor,
        visit_section: visitorData.visitSection,
        visit_purpose: visitorData.visitPurpose,
        nature_of_visit: visitorData.natureOfVisit,
        reason_for_visit: visitorData.reasonForVisit,
        expected_duration: visitorData.expectedDuration || 4,
        card_id: visitorData.cardId,
        is_blacklist_override: visitorData.isBlacklistOverride || false,
        override_reason: visitorData.overrideReason || "",
        national_verified: visitorData.nationalVerified || false,
        national_request_id: visitorData.nationalRequestId || "",
      };

      return await request("/visitors/checkin", {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch (error) {
      throw error;
    }
  }

  async function checkOutVisitor(visitorId, userId, cardCondition = "good") {
    return await request(`/visitors/${visitorId}/checkout`, {
      method: "POST",
      body: JSON.stringify({
        checked_out_by: userId,
        card_condition: cardCondition,
      }),
    });
  }

  async function extendVisit(visitorId, additionalHours) {
    return await request(`/visitors/${visitorId}/extend`, {
      method: "POST",
      body: JSON.stringify({ additional_hours: additionalHours }),
    });
  }

  async function getVisitorByCard(cardNumber) {
    return await request(`/visitors/info/card/${cardNumber}`);
  }

  async function quickCheckOutByCard(cardNumber) {
    return await request(`/visitors/checkout/card/${cardNumber}`, {
      method: "POST",
    });
  }

  async function searchVisitors(criteria) {
    try {
      const params = new URLSearchParams();
      Object.keys(criteria).forEach((key) => {
        if (criteria[key]) params.append(key, criteria[key]);
      });

      return await request(`/visitors/search?${params.toString()}`);
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  // ============================================
  // CARDS
  // ============================================
  async function getAvailableCards() {
    try {
      const response = await request("/cards/available");
      if (response.success && !Array.isArray(response.data)) {
        response.data = [];
      }
      return response;
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function getAllCards() {
    try {
      const response = await request("/cards");
      if (response.success && !Array.isArray(response.data)) {
        response.data = [];
      }
      return response;
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function addCard(cardData) {
    return await request("/cards", {
      method: "POST",
      body: JSON.stringify({
        card_id: cardData.cardId,
        card_type: cardData.cardType,
        card_color: cardData.cardColor,
        status: cardData.cardStatus || "available",
        notes: cardData.notes || "",
      }),
    });
  }

  async function updateCardStatus(cardId, status, notes) {
    return await request(`/cards/${cardId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status, notes }),
    });
  }

  async function reserveCard(cardId) {
    return await request(`/cards/${cardId}/reserve`, {
      method: "POST",
    });
  }

  async function releaseCard(cardId) {
    return await request(`/cards/${cardId}/release`, {
      method: "POST",
    });
  }

  async function getCardHistory(cardId) {
    try {
      return await request(`/cards/${cardId}/history`);
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function deleteCard(cardId) {
    return await request(`/cards/${cardId}`, {
      method: "DELETE",
    });
  }

  // ============================================
  // BLACKLIST
  // ============================================
  async function getBlacklist() {
    try {
      const response = await request("/blacklist");
      if (response.success && !Array.isArray(response.data)) {
        response.data = [];
      }
      return response;
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function checkBlacklist(idNumber, phone = "") {
    try {
      const response = await request("/blacklist/check", {
        method: "POST",
        body: JSON.stringify({
          id_number: idNumber,
          phone: phone,
          check_type: "visitor_check_in",
        }),
      });

      if (response.success && !Array.isArray(response.data)) {
        response.data = response.data ? [response.data] : [];
      }

      return response;
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function addToBlacklist(blacklistData) {
    return await request("/blacklist", {
      method: "POST",
      body: JSON.stringify({
        full_name: blacklistData.full_name,
        id_number: blacklistData.id_number,
        phone: blacklistData.phone,
        email: blacklistData.email || "",
        reason: blacklistData.reason,
        notes: blacklistData.notes || "",
        incident_date: blacklistData.incident_date,
        added_by: blacklistData.added_by,
      }),
    });
  }

  async function removeFromBlacklist(blacklistId, removalReason) {
    return await request(`/blacklist/${blacklistId}`, {
      method: "DELETE",
      body: JSON.stringify({
        removal_reason: removalReason,
        removed_by: getCurrentUserData()?.id || "system",
      }),
    });
  }

  async function getBlacklistHistory(idNumber) {
    try {
      return await request(`/blacklist/history/${idNumber}`);
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  // ============================================
  // EMPLOYEES
  // ============================================
  async function getEmployees(filter, search) {
    try {
      let endpoint = "/employees";
      const params = new URLSearchParams();
      if (filter) params.append("filter", filter);
      if (search) params.append("search", search);

      if (params.toString()) {
        endpoint += `?${params.toString()}`;
      }

      const response = await request(endpoint);

      if (response.success && !Array.isArray(response.data)) {
        response.data = [];
      }

      return response;
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function getEmployeeById(employeeId) {
    return await request(`/employees/${employeeId}`);
  }

  async function createOrUpdateEmployee(employeeData) {
    return await request("/employees", {
      method: "POST",
      body: JSON.stringify(employeeData),
    });
  }

  async function getEmployeesByDepartment(department) {
    try {
      return await request(
        `/employees/department/${encodeURIComponent(department)}`
      );
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  // ============================================
  // USERS
  // ============================================
  async function getUsers() {
    try {
      const response = await request("/users");
      if (response.success && !Array.isArray(response.data)) {
        response.data = [];
      }
      return response;
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function createUser(userData) {
    return await request("/users", {
      method: "POST",
      body: JSON.stringify(userData),
    });
  }

  async function updateUserStatus(userId, status) {
    return await request(`/users/${userId}/status`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });
  }

  async function getCurrentUser() {
    return await request("/users/me");
  }

  async function updateUser(userId, userData) {
    return await request(`/users/${userId}`, {
      method: "PUT",
      body: JSON.stringify(userData),
    });
  }

  async function deleteUser(userId) {
    return await request(`/users/${userId}`, {
      method: "DELETE",
    });
  }

  // ============================================
  // REPORTS
  // ============================================
  async function getVisitorReport(startDate, endDate, department, reportType) {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("start_date", startDate);
      if (endDate) params.append("end_date", endDate);
      if (department) params.append("department", department);
      if (reportType) params.append("report_type", reportType);

      return await request(`/reports/visitors?${params.toString()}`);
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function getSecurityReport(startDate, endDate, reportType) {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("start_date", startDate);
      if (endDate) params.append("end_date", endDate);
      if (reportType) params.append("report_type", reportType);

      return await request(`/reports/security?${params.toString()}`);
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function getCardUsageReport(startDate, endDate) {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append("start_date", startDate);
      if (endDate) params.append("end_date", endDate);

      return await request(`/reports/cards?${params.toString()}`);
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  async function exportReport(reportType, format, filters) {
    const params = new URLSearchParams();
    params.append("format", format);

    Object.keys(filters).forEach((key) => {
      if (filters[key]) params.append(key, filters[key]);
    });

    return await request(`/reports/export/${reportType}?${params.toString()}`);
  }

  // ============================================
  // SYSTEM & AUDIT
  // ============================================
  async function getSystemStatus() {
    try {
      return await request("/system/status");
    } catch (error) {
      return {
        success: false,
        data: {
          database: "online",
          national_api: "offline",
          card_system: "online",
          blacklist_service: "online",
        },
      };
    }
  }

  async function logSecurityEvent(eventData) {
    try {
      return await request("/audit/security-events", {
        method: "POST",
        body: JSON.stringify({
          ...eventData,
          timestamp: new Date().toISOString(),
          user_agent: navigator.userAgent,
        }),
      });
    } catch (error) {
      return { success: false };
    }
  }

  async function getAuditLogs(filters = {}) {
    try {
      const params = new URLSearchParams();
      Object.keys(filters).forEach((key) => {
        if (filters[key]) params.append(key, filters[key]);
      });

      return await request(`/audit/logs?${params.toString()}`);
    } catch (error) {
      return { success: false, data: [], message: error.message };
    }
  }

  // ============================================
  // UTILITIES
  // ============================================
  function setToken(token) {
    authToken = token;
    localStorage.setItem("token", token);
  }

  // ============================================
  // EXPORT API
  // ============================================
  return {
    // Auth
    login,
    logout,
    validateToken,
    getCurrentUser,
    getCurrentUserData,
    setToken,

    // National API
    getNationalPersonDetails,
    validateIdWithNationalApi,
    getSupportedIdTypes,

    // Visitors
    getVisitors,
    getVisitorById,
    checkInVisitor,
    checkOutVisitor,
    extendVisit,
    getVisitorByCard,
    quickCheckOutByCard,
    searchVisitors,

    // Cards
    getAvailableCards,
    getAllCards,
    addCard,
    updateCardStatus,
    reserveCard,
    releaseCard,
    getCardHistory,
    deleteCard,

    // Blacklist
    getBlacklist,
    checkBlacklist,
    addToBlacklist,
    removeFromBlacklist,
    getBlacklistHistory,

    // Employees
    getEmployees,
    getEmployeeById,
    createOrUpdateEmployee,
    getEmployeesByDepartment,

    // Users
    getUsers,
    createUser,
    updateUser,
    updateUserStatus,
    deleteUser,

    // Reports
    getVisitorReport,
    getSecurityReport,
    getCardUsageReport,
    exportReport,

    // System & Audit
    getSystemStatus,
    logSecurityEvent,
    getAuditLogs,
  };
})(); // END IIFE
