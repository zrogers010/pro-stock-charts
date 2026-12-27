import PlannerPage from "@/components/options/PlannerPage";
import RollCalculator from "@/components/options/RollCalculator";
import { calculatorPages, optionsMetadata } from "@/lib/options/pages";

const { path, title, description } = calculatorPages.roll;
export const metadata = optionsMetadata(path, title, description);

export default function RollPage() {
  return <PlannerPage tool="roll"><RollCalculator /></PlannerPage>;
}
