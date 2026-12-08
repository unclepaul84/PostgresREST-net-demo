import pg from "pg";

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function nextPrice(price) {
  const move = 1 + (Math.random() - 0.5) * 0.006;
  return Math.max(0.01, Number(price) * move).toFixed(4);
}

async function tick() {
  const client = await pool.connect();
  try {
    const { rows } = await client.query("SELECT symbol, price FROM price_ticks ORDER BY symbol");
    await client.query("BEGIN");
    for (const row of rows) {
      await client.query(
        "UPDATE price_ticks SET price = $1, updated_at = now() WHERE symbol = $2",
        [nextPrice(row.price), row.symbol],
      );
    }
    await client.query("COMMIT");
    console.log(`Updated ${rows.length} sample prices at ${new Date().toISOString()}`);
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});
    console.error("Price tick failed", error);
  } finally {
    client.release();
  }
}

await tick();
setInterval(tick, 2_000);

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await pool.end();
    process.exit(0);
  });
}
