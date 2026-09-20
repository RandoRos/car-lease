import { StoreProvider } from "./store/store.tsx";
import { Header } from "./components/Header.tsx";
import { ModelPicker } from "./components/ModelPicker.tsx";
import { OptionsPanel } from "./components/OptionsPanel.tsx";
import { LeaseParams } from "./components/LeaseParams.tsx";
import { FinancialSummary } from "./components/FinancialSummary.tsx";
import { Tco } from "./components/Tco.tsx";
import { ComparisonTable } from "./components/ComparisonTable.tsx";
import { MobileBar } from "./components/MobileBar.tsx";

export function App() {
  return (
    <StoreProvider>
      <div className="min-h-screen p-3 sm:p-4 md:p-8 pb-28 lg:pb-8">
        <div className="max-w-7xl mx-auto">
          <Header />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
            <div className="lg:col-span-2 space-y-6">
              <ModelPicker />
              <OptionsPanel />
              <LeaseParams />
            </div>
            <div className="lg:col-span-1">
              <FinancialSummary />
            </div>
          </div>
          <Tco />
          <ComparisonTable />
        </div>
        <MobileBar />
      </div>
    </StoreProvider>
  );
}
