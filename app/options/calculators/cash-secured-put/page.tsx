import ManualCalculatorPage from "@/components/options/ManualCalculatorPage";
import { calculatorPages, optionsMetadata } from "@/lib/options/pages";

const { path, title, description } = calculatorPages.put;
export const metadata = optionsMetadata(path, title, description);

export default function CashSecuredPutPage() {
  return <ManualCalculatorPage strategy="put" />;
}
