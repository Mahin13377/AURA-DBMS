//publicRoutes.js

// DB test
// organisations
// Find Services/service catalogue


const { getConnection, oracledb } = require("../db");

function registerRoutes(app) {
app.get("/", (req, res) => {
    res.json({
        message: "Autism Unified Resource Access backend is running!"
    });
});

app.get("/api/db-test", async (req, res) => {
    let connection;

    try {
        connection = await getConnection();
        const result = await connection.execute("SELECT USER FROM DUAL");

        res.json({
            connected: true,
            user: result.rows[0][0]
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({
            connected: false,
            error: "Database connection failed"
        });
    } finally {
        if (connection) await connection.close();
    }
});

app.get("/api/organisations", async (req, res) => {
    let connection;

    try {
        connection = await getConnection();

        const result = await connection.execute(
            `SELECT
                ORG_ID,
                NAME,
                OFFICIAL_EMAIL,
                CONTACT,
                OPERATING_HOUR
             FROM ORGANISATION
             ORDER BY ORG_ID`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch organisations" });
    } finally {
        if (connection) await connection.close();
    }
});

// Parent service catalogue. All service and organisation information comes from Oracle.
// If parentId is supplied, services are ranked by same area, then same district.
app.get("/api/services", async (req, res) => {
    const parentId = Number(req.query?.parentId);
    let connection;

    try {
        connection = await getConnection();

        let parentLocation = null;
        if (Number.isFinite(parentId)) {
            const parentLocationResult = await connection.execute(
                `SELECT l.DISTRICT, l.AREA
                   FROM PARENT p
                   LEFT JOIN LOCATION l ON l.LOCATION_ID = p.LOCATION_ID
                  WHERE p.USER_ID = :parentId`,
                { parentId },
                { outFormat: oracledb.OUT_FORMAT_OBJECT }
            );
            parentLocation = parentLocationResult.rows[0] || null;
        }

        const result = await connection.execute(
            `SELECT
                os.ORG_SER_ID,
                os.SERVICE_NAME,
                os.DESCRIPTION,
                os.FEE,
                os.CAPACITY,
                os.DURATION,
                os.AGE_GROUP,
                o.ORG_ID,
                o.NAME AS ORGANISATION_NAME,
                o.OFFICIAL_EMAIL,
                o.CONTACT,
                o.OPERATING_HOUR,
                l.DISTRICT,
                l.AREA,
                SUM(CASE WHEN UPPER(NVL(csr.STATUS, 'PENDING')) IN ('ACTIVE','PENDING') THEN 1 ELSE 0 END) AS ACTIVE_ENROLLMENTS
             FROM ORGANISATION_SERVICE os
             JOIN ORGANISATION o
               ON o.ORG_ID = os.ORG_ID
             LEFT JOIN LOCATION l
               ON l.LOCATION_ID = o.LOC_ID
             LEFT JOIN CHILD_SERVICE_RECORD csr
               ON csr.ORG_SER_ID = os.ORG_SER_ID
             GROUP BY
                os.ORG_SER_ID,
                os.SERVICE_NAME,
                os.DESCRIPTION,
                os.FEE,
                os.CAPACITY,
                os.DURATION,
                os.AGE_GROUP,
                o.ORG_ID,
                o.NAME,
                o.OFFICIAL_EMAIL,
                o.CONTACT,
                o.OPERATING_HOUR,
                l.DISTRICT,
                l.AREA`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const facilityResult = await connection.execute(
            `SELECT ORG_ID, FACILITY_ID, NAME, DESCRIPTION
               FROM ORGANISATION_FACILITY
              ORDER BY ORG_ID, FACILITY_ID`,
            [],
            { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );

        const facilitiesByOrg = new Map();
        for (const facility of facilityResult.rows) {
            const orgId = Number(facility.ORG_ID);
            if (!facilitiesByOrg.has(orgId)) facilitiesByOrg.set(orgId, []);
            facilitiesByOrg.get(orgId).push({
                id: Number(facility.FACILITY_ID),
                name: facility.NAME,
                description: facility.DESCRIPTION
            });
        }

        const normalizeLocation = (value) => String(value || '').trim().toLowerCase();
        const parentDistrict = normalizeLocation(parentLocation?.DISTRICT);
        const parentArea = normalizeLocation(parentLocation?.AREA);

        const services = result.rows.map((row) => {
            const capacity = row.CAPACITY == null ? null : Number(row.CAPACITY);
            const activeEnrollments = Number(row.ACTIVE_ENROLLMENTS || 0);
            const available = capacity == null ? null : Math.max(capacity - activeEnrollments, 0);
            const serviceDistrict = normalizeLocation(row.DISTRICT);
            const serviceArea = normalizeLocation(row.AREA);

            let locationPriority = 4;
            let proximityLabel = null;
            if (parentDistrict) {
                const areaMatches = parentArea && serviceArea && (
                    parentArea === serviceArea ||
                    serviceArea.startsWith(`${parentArea},`) ||
                    parentArea.startsWith(`${serviceArea},`)
                );
                if (areaMatches && parentDistrict === serviceDistrict) {
                    locationPriority = 1;
                    proximityLabel = 'Same area';
                } else if (serviceDistrict && parentDistrict === serviceDistrict) {
                    locationPriority = 2;
                    proximityLabel = 'Same district';
                } else {
                    locationPriority = 3;
                    proximityLabel = 'Other district';
                }
            }

            return {
                id: Number(row.ORG_SER_ID),
                organisationId: Number(row.ORG_ID),
                organisation: row.ORGANISATION_NAME,
                service: row.SERVICE_NAME,
                description: row.DESCRIPTION,
                district: row.DISTRICT,
                area: row.AREA,
                location: row.AREA,
                locationPriority,
                proximityLabel,
                ageGroup: row.AGE_GROUP,
                fee: row.FEE == null ? null : Number(row.FEE),
                duration: row.DURATION == null ? null : Number(row.DURATION),
                capacity,
                activeEnrollments,
                available,
                phone: row.CONTACT,
                email: row.OFFICIAL_EMAIL,
                operatingHour: row.OPERATING_HOUR,
                facilities: facilitiesByOrg.get(Number(row.ORG_ID)) || []
            };
        });

        services.sort((a, b) =>
            a.locationPriority - b.locationPriority ||
            String(a.organisation || '').localeCompare(String(b.organisation || '')) ||
            String(a.service || '').localeCompare(String(b.service || ''))
        );

        res.json(services);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Failed to fetch services." });
    } finally {
        if (connection) await connection.close();
    }
});

// Employee login. Role is detected from the database; the user does not select it.
}

module.exports = registerRoutes;
