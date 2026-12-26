import { Building2, Car, Crown, HardHat, Package, Sparkles } from "lucide-react";

const ICON_MAP = {
  Building2,
  Car,
  Crown,
  HardHat,
  Sparkles,
  Package,
};

export default function CategoryIcon({ name, className = "w-5 h-5" }) {
  const Icon = ICON_MAP[name] || Package;
  return <Icon className={className} />;
}
