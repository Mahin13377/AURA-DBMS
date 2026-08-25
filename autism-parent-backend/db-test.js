const { getConnection } = require("./db");

async function testConnection() {
    let connection;

    try {
        connection = await getConnection();

        const result = await connection.execute(
            "SELECT USER FROM DUAL"
        );

        console.log("Database connected successfully!");
        console.log("Connected User:", result.rows[0][0]);
    } catch (err) {
        console.error("Database connection failed:");
        console.error(err);
        process.exitCode = 1;
    } finally {
        if (connection) {
            try {
                await connection.close();
            } catch (closeErr) {
                console.error("Failed to close database connection:");
                console.error(closeErr);
            }
        }
    }
}

testConnection();
