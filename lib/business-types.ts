export type BusinessType =
  | "independent_tailor"
  | "tailoring_shop"
  | "fashion_house";

export type BusinessSummary = {
  id: string;
  name: string;
  businessType: BusinessType;
  role: string;
};

export function businessTypeLabel(businessType: BusinessType): string {
  switch (businessType) {
    case "independent_tailor":
      return "Independent tailor";
    case "tailoring_shop":
      return "Tailoring shop";
    case "fashion_house":
      return "Fashion house";
  }
}
