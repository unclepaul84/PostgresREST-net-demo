import { Admin, Layout, Resource } from "react-admin";
import { PortfolioDashboard } from "./components/PortfolioDashboard";
import { TickerRefresh } from "./components/TickerRefresh";
import { dataProvider } from "./dataProvider/postgresRestDataProvider";
import { PositionCreate, PositionEdit, PositionList, PositionShow } from "./positions";
import { PriceTickList } from "./priceTicks";

const PortfolioLayout = (props: React.ComponentProps<typeof Layout>) => (
  <Layout {...props}>
    <TickerRefresh />
    {props.children}
  </Layout>
);

export default function App() {
  return (
    <Admin
      dataProvider={dataProvider}
      dashboard={PortfolioDashboard}
      layout={PortfolioLayout}
      title="Stock Portfolio"
    >
      <Resource
        name="positions"
        list={PositionList}
        create={PositionCreate}
        edit={PositionEdit}
        show={PositionShow}
        options={{ label: "Portfolio" }}
      />
      <Resource
        name="price_ticks"
        list={PriceTickList}
        recordRepresentation="symbol"
        options={{ label: "Live prices" }}
      />
    </Admin>
  );
}
