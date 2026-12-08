import { Datagrid, DateField, List, NumberField, TextField } from "react-admin";

export function PriceTickList() {
  return (
    <List sort={{ field: "symbol", order: "ASC" }} exporter={false}>
      <Datagrid bulkActionButtons={false}>
        <TextField source="symbol" />
        <TextField source="company_name" />
        <NumberField source="price" options={{ style: "currency", currency: "USD" }} />
        <NumberField source="previous_close" options={{ style: "currency", currency: "USD" }} />
        <DateField source="updated_at" showTime />
      </Datagrid>
    </List>
  );
}
