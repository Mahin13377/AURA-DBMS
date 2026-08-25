//contains helper functions used mainly by parent routes, such as parent-specific validation or resolving parent/location-related data that is reused by several parent endpoints


const { oracledb } = require("../db");
const { nextNumericId } = require("./common");

function parentText(value, maxLength = 1000) {
    return value == null ? "" : String(value).trim().slice(0, maxLength);
}

function parentNumber(value) {
    return value == null ? null : Number(value);
}

async function resolveLocationId(connection, district, area) {
    const cleanDistrict = parentText(district, 50);
    const cleanArea = parentText(area, 200);
    if (!cleanDistrict || !cleanArea) return null;

    const existing = await connection.execute(
        `SELECT LOCATION_ID
           FROM LOCATION
          WHERE UPPER(TRIM(DISTRICT)) = UPPER(TRIM(:district))
            AND UPPER(TRIM(AREA)) = UPPER(TRIM(:area))
            AND ROWNUM = 1`,
        { district: cleanDistrict, area: cleanArea },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    if (existing.rows.length) return Number(existing.rows[0].LOCATION_ID);

    const locationId = await nextNumericId(connection, "LOCATION", "LOCATION_ID");
    await connection.execute(
        `INSERT INTO LOCATION (LOCATION_ID, DISTRICT, AREA)
         VALUES (:locationId, :district, :area)`,
        { locationId, district: cleanDistrict, area: cleanArea }
    );
    return locationId;
}

async function parentExists(connection, parentId) {
    const result = await connection.execute(
        `SELECT p.USER_ID
           FROM PARENT p
          WHERE p.USER_ID = :parentId`,
        { parentId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows.length > 0;
}

async function childBelongsToParent(connection, parentId, childId) {
    const result = await connection.execute(
        `SELECT CHILD_ID
           FROM CHILD_PROFILE
          WHERE CHILD_ID = :childId
            AND PARENT_ID = :parentId`,
        { childId, parentId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows.length > 0;
}

function mapParent(row) {
    if (!row) return null;
    return {
        userId: parentNumber(row.USER_ID),
        name: row.NAME,
        email: row.EMAIL,
        phone: row.PHONE,
        nid: row.NID,
        gender: row.GENDER,
        relationship: row.RELATIONSHIP_TO_CHILD,
        occupation: row.OCCUPATION,
        status: row.PARENT_STATUS || row.STATUS || 'Active',
        locationId: parentNumber(row.LOCATION_ID),
        district: row.DISTRICT,
        area: row.AREA
    };
}

function mapChild(row) {
    if (!row) return null;
    return {
        childId: parentNumber(row.CHILD_ID),
        parentId: parentNumber(row.PARENT_ID),
        name: row.NAME,
        bloodGroup: row.BLOOD_GROUP,
        dateOfBirth: row.DATE_OF_BIRTH,
        gender: row.GENDER,
        diagnosisType: row.DIAGNOSIS_TYPE,
        communicationType: row.COMMUNICATION_LEVEL,
        severityLevel: row.SEVERITY_LEVEL,
        medicalHistory: row.MEDICAL_HISTORY,
        specialNeed: row.SPECIAL_NEED,
        status: row.STATUS,
        registrationDate: row.REGISTRATION_DATE
    };
}

module.exports = {
    parentText,
    parentNumber,
    resolveLocationId,
    parentExists,
    childBelongsToParent,
    mapParent,
    mapChild
};
