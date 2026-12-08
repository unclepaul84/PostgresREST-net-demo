import { Card, CardContent, CardHeader, Grid, Skeleton, Stack, Typography } from "@mui/material";
import { useGetList, useGetMany } from "react-admin";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export function PortfolioDashboard() {
  const positions = useGetList("positions", {
    pagination: { page: 1, perPage: 1_000 },
    sort: { field: "symbol", order: "ASC" },
    filter: {},
  });
  const symbols = (positions.data ?? []).map((position) => position.symbol as string);
  const quotes = useGetMany("price_ticks", { ids: symbols }, { enabled: symbols.length > 0 });

  if (positions.isPending) {
    return <Skeleton variant="rounded" height={180} />;
  }
  if (positions.error) {
    throw positions.error;
  }

  const quoteBySymbol = new Map((quotes.data ?? []).map((quote) => [quote.id, quote]));
  const marketValue = (positions.data ?? []).reduce(
    (total, position) => total + Number(position.shares) * Number(quoteBySymbol.get(position.symbol)?.price ?? 0),
    0,
  );
  const costBasis = (positions.data ?? []).reduce(
    (total, position) => total + Number(position.shares) * Number(position.average_cost),
    0,
  );
  const gain = marketValue - costBasis;

  return (
    <Grid container spacing={2} sx={{ marginTop: 2 }}>
      <Grid size={{ xs: 12 }}>
        <Card>
          <CardHeader title="Portfolio overview" subheader="Demo quotes update every two seconds." />
          <CardContent>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={5}>
              <Metric label="Market value" value={money.format(marketValue)} loading={quotes.isPending} />
              <Metric label="Cost basis" value={money.format(costBasis)} />
              <Metric
                label="Unrealized gain"
                value={money.format(gain)}
                color={gain >= 0 ? "success.main" : "error.main"}
                loading={quotes.isPending}
              />
              <Metric label="Positions" value={String(positions.total ?? positions.data.length)} />
            </Stack>
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  );
}

function Metric({
  label,
  value,
  color = "text.primary",
  loading = false,
}: {
  label: string;
  value: string;
  color?: string;
  loading?: boolean;
}) {
  return (
    <Stack>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      {loading ? <Skeleton width={110} height={38} /> : (
        <Typography variant="h4" color={color}>{value}</Typography>
      )}
    </Stack>
  );
}
