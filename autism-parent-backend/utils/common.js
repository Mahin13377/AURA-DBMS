//common.js

// shared by everyone
//contains general helper functions that can be used by multiple parts of the backend, such as common validation, formatting, shared database/error helpers, or reusable checks


const { oracledb } = require("../db");

function cleanText(value, maxLength = 1000) {
    const text = value == null ? "" : String(value).trim();
    return text.slice(0, maxLength);
}

function isValidAuraEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());
}

function isValidAuraPhone(value) {
    return /^01\d{9}$/.test(String(value || ""));
}

function isValidAuraNid(value) {
    return /^(\d{10}|\d{13}|\d{17})$/.test(String(value || ""));
}

function isValidAuraGender(value) {
    return ["Male", "Female"].includes(String(value || ""));
}

function isValidAuraSeverity(value) {
    if (!value) return true;
    return [
        "Not Applicable",
        "Level 1 - Mild",
        "Level 2 - Moderate",
        "Level 3 - High support"
    ].includes(String(value));
}

function isValidAuraBloodGroup(value) {
    if (!value) return true;
    return ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].includes(String(value));
}

function normalizeMedicalAssessment(body) {
    const diagnosisType = cleanText(body?.diagnosisType, 100) || null;
    const severityLevel = cleanText(body?.severityLevel, 50) || null;
    const medicalHistory = cleanText(body?.medicalHistory, 500) || null;
    const communicationType = cleanText(body?.communicationType, 100) || null;

    if (!isValidAuraSeverity(severityLevel)) {
        return { error: "Severity level must use one of the available AURA options." };
    }

    return { diagnosisType, severityLevel, medicalHistory, communicationType };
}

function validDateText(value) {
    const text = cleanText(value, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    const [year, month, day] = text.split("-").map(Number);
    const parsed = new Date(Date.UTC(year, month - 1, day));
    return parsed.getUTCFullYear() === year && parsed.getUTCMonth() === month - 1 && parsed.getUTCDate() === day;
}

function isFutureDateText(value) {
    if (!validDateText(value)) return false;
    const [year, month, day] = String(value).split("-").map(Number);
    const input = Date.UTC(year, month - 1, day);
    const now = new Date();
    const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
    return input > today;
}

function sendWriteError(res, err, fallback) {
    console.error(err);
    const dbMessage = String(err?.message || "").toUpperCase();

    if (err && err.errorNum === 1) {
        if (dbMessage.includes("EMAIL")) return res.status(409).json({ error: "An account with this email already exists." });
        if (dbMessage.includes("NID")) return res.status(409).json({ error: "An account with this NID already exists." });
        if (dbMessage.includes("PARENT_EMERGENCY_CONTACT")) return res.status(409).json({ error: "This emergency contact is already saved." });
        return res.status(409).json({ error: "A record with the same unique value already exists." });
    }
    if (err && err.errorNum === 1400) {
        return res.status(400).json({ error: "A required field is missing. Please complete all required fields." });
    }
    if (err && err.errorNum === 12899) {
        return res.status(400).json({ error: "One of the entered values is too long for the database field." });
    }
    if (err && err.errorNum === 2290) {
        return res.status(400).json({ error: "One of the entered values does not satisfy the database rules." });
    }
    if (err && err.errorNum === 2291) {
        return res.status(400).json({ error: "A required related database record does not exist." });
    }
    if (err && err.errorNum === 2292) {
        return res.status(409).json({ error: "This record is still referenced by other data and cannot be changed that way." });
    }
    return res.status(500).json({ error: fallback });
}

async function nextNumericId(connection, tableName, columnName, floor = 1000) {
    const result = await connection.execute(
        `SELECT NVL(MAX(${columnName}), ${floor}) + 1 AS NEXT_ID FROM ${tableName}`,
        [],
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return Number(result.rows[0].NEXT_ID);
}

module.exports = {
    cleanText,
    isValidAuraEmail,
    isValidAuraPhone,
    isValidAuraNid,
    isValidAuraGender,
    isValidAuraSeverity,
    isValidAuraBloodGroup,
    normalizeMedicalAssessment,
    validDateText,
    isFutureDateText,
    sendWriteError,
    nextNumericId
};
