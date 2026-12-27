import ManualCalculatorPage from "@/components/options/ManualCalculatorPage";
import { calculatorPages, optionsMetadata } from "@/lib/options/pages";

const { path, title, description } = calculatorPages.call;
export const metadata = optionsMetadata(path, title, description);

export default function CoveredCallPage() {
  return <ManualCalculatorPage strategy="call" />;
}
