export const measurementGarmentTypes = [
  "shirt",
  "trousers",
  "dress",
  "suit",
  "traditional",
  "custom",
] as const;

export type MeasurementGarmentType = (typeof measurementGarmentTypes)[number];
export type MeasurementUnit = "cm" | "in";

export type MeasurementValue = {
  name: string;
  value: string;
};

export const measurementGarmentTypeLabels: Record<MeasurementGarmentType, string> = {
  shirt: "Shirt",
  trousers: "Trousers",
  dress: "Dress",
  suit: "Suit",
  traditional: "Traditional wear",
  custom: "Custom garment",
};

export const measurementFieldSuggestions: Record<
  MeasurementGarmentType,
  readonly string[]
> = {
  shirt: ["Chest", "Neck", "Shoulder", "Sleeve", "Shirt length"],
  trousers: ["Waist", "Hip", "Thigh", "Inseam", "Outseam"],
  dress: ["Bust", "Waist", "Hip", "Shoulder", "Dress length"],
  suit: ["Chest", "Waist", "Shoulder", "Sleeve", "Jacket length"],
  traditional: ["Chest", "Waist", "Hip", "Shoulder", "Garment length"],
  custom: [],
};

export type MeasurementProfileInput = {
  name: string;
  garmentType: MeasurementGarmentType;
  unit: MeasurementUnit;
  measurements: MeasurementValue[];
};

export type MeasurementSharedBusiness = {
  businessId: string;
  businessName: string;
};

export type MeasurementProfileView = MeasurementProfileInput & {
  id: string;
  currentRevision: number;
  updatedAt: string;
  sharedBusinesses: MeasurementSharedBusiness[];
};

export type MeasurementRevisionView = {
  revision: number;
  unit: MeasurementUnit;
  measurements: MeasurementValue[];
  createdAt: string;
};

export type MeasurementProfileDetails = MeasurementProfileView & {
  history: MeasurementRevisionView[];
  hasMoreHistory: boolean;
};

const measurementValuePattern = /^\d{1,4}(?:\.\d{1,4})?$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function parseMeasurementProfileInput(
  value: unknown,
): MeasurementProfileInput | null {
  if (
    !isRecord(value) ||
    Object.keys(value).some(
      (key) =>
        key !== "name" &&
        key !== "garmentType" &&
        key !== "unit" &&
        key !== "measurements",
    ) ||
    typeof value.name !== "string" ||
    !isMeasurementGarmentType(value.garmentType) ||
    (value.unit !== "cm" && value.unit !== "in") ||
    !Array.isArray(value.measurements) ||
    value.measurements.length < 1 ||
    value.measurements.length > 40
  ) {
    return null;
  }

  const name = value.name.trim();
  if (name.length < 1 || name.length > 120) {
    return null;
  }

  const seenNames = new Set<string>();
  const measurements: MeasurementValue[] = [];
  for (const candidate of value.measurements) {
    if (
      !isRecord(candidate) ||
      Object.keys(candidate).some((key) => key !== "name" && key !== "value") ||
      typeof candidate.name !== "string" ||
      typeof candidate.value !== "string"
    ) {
      return null;
    }

    const fieldName = candidate.name.trim();
    const fieldValue = candidate.value.trim();
    const normalizedName = fieldName.toLowerCase();
    if (
      fieldName.length < 1 ||
      fieldName.length > 80 ||
      seenNames.has(normalizedName) ||
      !measurementValuePattern.test(fieldValue) ||
      Number(fieldValue) < 0.01 ||
      Number(fieldValue) > 9999.99
    ) {
      return null;
    }

    seenNames.add(normalizedName);
    measurements.push({ name: fieldName, value: fieldValue });
  }

  return {
    name,
    garmentType: value.garmentType,
    unit: value.unit,
    measurements,
  };
}

export function isMeasurementGarmentType(
  value: unknown,
): value is MeasurementGarmentType {
  return (
    typeof value === "string" &&
    measurementGarmentTypes.includes(value as MeasurementGarmentType)
  );
}

export function isMeasurementUnit(value: unknown): value is MeasurementUnit {
  return value === "cm" || value === "in";
}

export function convertMeasurementValues(
  measurements: MeasurementValue[],
  fromUnit: MeasurementUnit,
  toUnit: MeasurementUnit,
): MeasurementValue[] {
  if (fromUnit === toUnit) {
    return measurements.map((measurement) => ({ ...measurement }));
  }

  const factor = fromUnit === "cm" ? 1 / 2.54 : 2.54;
  return measurements.map((measurement) => {
    if (!measurement.value.trim()) {
      return { ...measurement };
    }
    const value = Number(measurement.value) * factor;
    return {
      name: measurement.name,
      value: Number.isFinite(value)
        ? value.toFixed(4).replace(/\.?0+$/, "")
        : measurement.value,
    };
  });
}
