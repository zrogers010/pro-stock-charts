import CollateralCalculator from "@/components/options/CollateralCalculator";
import PlannerPage from "@/components/options/PlannerPage";
import { calculatorPages, optionsMetadata } from "@/lib/options/pages";

const { path, title, description } = calculatorPages.size;
export const metadata = optionsMetadata(path, title, description);

export default function PositionSizePage() {
  return <PlannerPage tool="size"><CollateralCalculator /></PlannerPage>;
}
