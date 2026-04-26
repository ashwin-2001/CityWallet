import type { Scenario } from "../lib/city-wallet";

type Props = {
  accent: Scenario["accent"];
  large?: boolean;
};

export default function ProductVisual({ accent, large = false }: Props) {
  return (
    <div className={["productVisual", large ? "large" : "", accent].filter(Boolean).join(" ")}>
      <span className="productGlow" />
      <span className="productShadow" />
      <span className="productPlate" />
      <span className="productNapkin" />
      <span className="productCup" />
      <span className="productBite" />
      <span className="productAccent productAccentOne" />
      <span className="productAccent productAccentTwo" />
      <span className="productAccent productAccentThree" />
    </div>
  );
}
