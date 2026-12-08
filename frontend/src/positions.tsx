import { Box, Chip } from "@mui/material";
import {
  Create,
  Datagrid,
  Edit,
  List,
  NumberField,
  NumberInput,
  ReferenceField,
  ReferenceInput,
  SearchInput,
  SelectInput,
  Show,
  SimpleForm,
  SimpleShowLayout,
  TextField,
  TextInput,
  useRecordContext,
} from "react-admin";

const filters = [
  <SearchInput source="q" alwaysOn key="q" />,
  <SelectInput
    source="sector"
    choices={[
      "Technology",
      "Semiconductors",
      "Consumer cyclical",
      "Index fund",
      "Energy",
    ].map((id) => ({ id, name: id }))}
    key="sector"
  />,
];

function Quote({ source = "price" }: { source?: string }) {
  return (
    <ReferenceField source="symbol" reference="price_ticks" label="Market price" link={false}>
      <NumberField source={source} options={{ style: "currency", currency: "USD" }} />
    </ReferenceField>
  );
}

function MarketValue() {
  const position = useRecordContext();
  return (
    <ReferenceField record={position} source="symbol" reference="price_ticks" label="Market value" link={false}>
      <MarketValueField shares={Number(position?.shares ?? 0)} />
    </ReferenceField>
  );
}

function MarketValueField({ shares }: { shares: number }) {
  const quote = useRecordContext();
  return (
    <Box component="span">
      {new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
        shares * Number(quote?.price ?? 0),
      )}
    </Box>
  );
}

export function PositionList() {
  return (
    <List filters={filters} sort={{ field: "position_id", order: "ASC" }}>
      <Datagrid rowClick="edit">
        <TextField source="symbol" />
        <Quote />
        <NumberField source="shares" options={{ maximumFractionDigits: 4 }} />
        <NumberField source="average_cost" options={{ style: "currency", currency: "USD" }} />
        <MarketValue />
        <ChipField />
        <TextField source="notes" />
      </Datagrid>
    </List>
  );
}

function ChipField() {
  const record = useRecordContext();
  return <Chip label={String(record?.sector ?? "")} size="small" variant="outlined" />;
}

const PositionInputs = () => (
  <>
    <ReferenceInput source="symbol" reference="price_ticks">
      <SelectInput optionText="symbol" />
    </ReferenceInput>
    <NumberInput source="shares" min={0} step={0.0001} />
    <NumberInput source="average_cost" min={0.0001} step={0.0001} />
    <TextInput source="sector" />
    <TextInput source="notes" multiline />
  </>
);

export function PositionCreate() {
  return <Create><SimpleForm><PositionInputs /></SimpleForm></Create>;
}

export function PositionEdit() {
  return <Edit><SimpleForm><PositionInputs /></SimpleForm></Edit>;
}

export function PositionShow() {
  return (
    <Show>
      <SimpleShowLayout>
        <TextField source="symbol" />
        <NumberField source="shares" />
        <NumberField source="average_cost" options={{ style: "currency", currency: "USD" }} />
        <TextField source="sector" />
        <TextField source="notes" />
      </SimpleShowLayout>
    </Show>
  );
}
