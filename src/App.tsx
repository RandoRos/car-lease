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
      <div className="min-h-screen p-3 sm:p-4 md:p-6 pb-28 lg:pb-6">
        <div className="max-w-7xl mx-auto">
          <Header />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
            <div className="lg:col-span-2 space-y-4">
              <ModelPicker />
              <OptionsPanel />
              <LeaseParams />
            </div>
            <div className="lg:col-span-1">
              <FinancialSummary />
            </div>
          </div>
          <div className="mt-4 space-y-4">
            <Tco />
            <ComparisonTable />
          </div>
        </div>
        <MobileBar />
      </div>
    </StoreProvider>
  );
}
