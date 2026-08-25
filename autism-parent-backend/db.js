const oracledb = require("oracledb");
require("dotenv").config();

const ORACLE_CLIENT_LIB_DIR =
    process.env.ORACLE_CLIENT_LIB_DIR ||
    "E:\\Oracle\\app\\oracle\\product\\11.2.0\\server\\bin";

try {
    oracledb.initOracleClient({
        libDir: ORACLE_CLIENT_LIB_DIR
    });

    console.log(`Oracle Client loaded from: ${ORACLE_CLIENT_LIB_DIR}`);
} catch (err) {
    console.error("Failed to initialize Oracle Client.");
    console.error(err);
    throw err;
}

async function getConnection() {
    return oracledb.getConnection({
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        connectString: process.env.DB_CONNECT_STRING
    });
}

module.exports = {
    oracledb,
    getConnection
};
